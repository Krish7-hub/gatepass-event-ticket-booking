import { fromCents, type DB } from '../db';
import { conflict, forbidden, notFound, validationError } from '../errors';
import type { BookingDto, BookingStatus } from '../types';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
}

interface BookingWithEventRow extends BookingRow {
  e_code: string;
  e_name: string;
  e_venue: string;
  e_category: string;
  e_date_time: string;
}

const toDto = (r: BookingRow): BookingDto => ({
  id: r.id,
  userId: r.user_id,
  eventId: r.event_id,
  tickets: r.tickets,
  totalPrice: fromCents(r.total_cents),
  status: r.status,
  bookedAt: r.booked_at,
  cancelledAt: r.cancelled_at,
});

const insufficientSeatsMessage = (left: number): string =>
  left === 0
    ? 'Only 0 seats available: this event is sold out.'
    : `Only ${left} seat${left === 1 ? '' : 's'} available. Choose ${left} or fewer tickets.`;

/** Booking and cancellation. All seat changes happen inside a transaction. */
export class BookingService {
  constructor(private readonly db: DB, private readonly now: () => Date = () => new Date()) {}

  book(userId: number, eventId: number, tickets: unknown): BookingDto {
    if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
      throw validationError('tickets must be a whole number of at least 1', 'INVALID_TICKET_COUNT');
    }

    return this.db.transaction((count: number) => {
      const event = this.db
        .prepare('SELECT id, date_time, price_cents, seats_available FROM events WHERE id = ?')
        .get(eventId) as { id: number; date_time: string; price_cents: number; seats_available: number } | undefined;
      if (!event) throw notFound('Event not found', 'EVENT_NOT_FOUND');

      const nowIso = this.now().toISOString();
      if (event.date_time <= nowIso) throw conflict('This event has already started and can no longer be booked', 'EVENT_STARTED');

      // Conditional update: the WHERE clause guarantees seats can never go negative.
      const reserved = this.db
        .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?')
        .run(count, eventId, count);
      if (reserved.changes === 0) {
        throw validationError(insufficientSeatsMessage(event.seats_available), 'INSUFFICIENT_SEATS');
      }

      const result = this.db
        .prepare('INSERT INTO bookings (user_id, event_id, tickets, total_cents, status, booked_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(userId, eventId, count, event.price_cents * count, 'confirmed', nowIso);
      return this.byId(Number(result.lastInsertRowid));
    })(tickets);
  }

  cancel(userId: number, bookingId: number): BookingDto {
    return this.db.transaction(() => {
      const booking = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow | undefined;
      if (!booking) throw notFound('Booking not found', 'BOOKING_NOT_FOUND');
      if (booking.user_id !== userId) throw forbidden('Only the user who made a booking can cancel it', 'NOT_BOOKING_OWNER');
      if (booking.status === 'cancelled') throw conflict('This booking is already cancelled', 'ALREADY_CANCELLED');

      const event = this.db.prepare('SELECT date_time FROM events WHERE id = ?').get(booking.event_id) as { date_time: string };
      const nowIso = this.now().toISOString();
      if (event.date_time <= nowIso) throw conflict('This event has already started, so the booking can no longer be cancelled', 'EVENT_STARTED');

      this.db.prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?").run(nowIso, bookingId);
      this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(booking.tickets, booking.event_id);
      return this.byId(bookingId);
    })();
  }

  /** The user's bookings, newest first, with event details and whether they can still be cancelled. */
  listForUser(userId: number): BookingDto[] {
    const nowIso = this.now().toISOString();
    const rows = this.db
      .prepare(
        `SELECT b.*, e.code AS e_code, e.name AS e_name, e.venue AS e_venue, e.category AS e_category, e.date_time AS e_date_time
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map((r) => ({
      ...toDto(r),
      event: { id: r.event_id, code: r.e_code, name: r.e_name, venue: r.e_venue, category: r.e_category, dateTime: r.e_date_time },
      cancellable: r.status === 'confirmed' && r.e_date_time > nowIso,
    }));
  }

  private byId(id: number): BookingDto {
    return toDto(this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRow);
  }
}
