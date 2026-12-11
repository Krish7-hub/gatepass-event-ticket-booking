import { fromCents, toCents, type DB } from '../db';
import { conflict, notFound, validationError } from '../errors';
import type { EventDto, EventInput, SearchFilters } from '../types';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  price_cents: number;
  seats_available: number;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const toDto = (r: EventRow): EventDto => ({
  id: r.id,
  code: r.code,
  name: r.name,
  venue: r.venue,
  category: r.category,
  dateTime: r.date_time,
  price: fromCents(r.price_cents),
  seatsAvailable: r.seats_available,
});

/* ---------- field validators: each returns a normalised value or throws ---------- */

const text = (field: string, v: unknown): string => {
  if (typeof v !== 'string' || !v.trim()) throw validationError(`${field} is required and must be a non-empty string`);
  return v.trim();
};

const isoDate = (field: string, v: unknown): string => {
  const d = typeof v === 'string' ? new Date(v) : null;
  if (!d || Number.isNaN(d.getTime())) throw validationError(`${field} must be a valid date and time`);
  return d.toISOString();
};

const money = (field: string, v: unknown): number => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) throw validationError(`${field} must be a number of 0 or more`);
  return toCents(v);
};

const count = (field: string, v: unknown, min: number): number => {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min) {
    throw validationError(`${field} must be a whole number of at least ${min}`);
  }
  return v;
};

/** Event catalogue: CRUD, search and seat management. */
export class EventService {
  constructor(private readonly db: DB, private readonly now: () => Date = () => new Date()) {}

  create(input: EventInput): EventDto {
    const data = {
      code: text('code', input.code),
      name: text('name', input.name),
      venue: text('venue', input.venue),
      category: text('category', input.category).toLowerCase(),
      dateTime: isoDate('dateTime', input.dateTime),
      priceCents: money('price', input.price),
      seats: count('seatsAvailable', input.seatsAvailable ?? 0, 0),
    };
    this.assertCodeFree(data.code);

    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, date_time, price_cents, seats_available, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(data.code, data.name, data.venue, data.category, data.dateTime, data.priceCents, data.seats, this.now().toISOString());
    return this.get(Number(result.lastInsertRowid));
  }

  get(id: number): EventDto {
    return toDto(this.row(id));
  }

  /** Upcoming events, soonest first. */
  list(): EventDto[] {
    return this.search({});
  }

  search(filters: SearchFilters): EventDto[] {
    const where: string[] = [];
    const params: unknown[] = [];

    if (filters.includePast !== 'true') {
      where.push('date_time > ?');
      params.push(this.now().toISOString());
    }
    const like = (column: string, term: string) => {
      where.push(`${column} LIKE ? ESCAPE '\\'`);
      params.push(`%${term.replace(/[\\%_]/g, '\\$&')}%`);
    };
    if (filters.name) like('name', filters.name);
    if (filters.venue) like('venue', filters.venue);
    if (filters.q) {
      const term = `%${filters.q.replace(/[\\%_]/g, '\\$&')}%`;
      where.push(`(name LIKE ? ESCAPE '\\' OR venue LIKE ? ESCAPE '\\')`);
      params.push(term, term);
    }
    if (filters.category) {
      where.push('category = ? COLLATE NOCASE');
      params.push(filters.category.trim());
    }
    if (filters.from) {
      where.push('date_time >= ?');
      params.push(this.boundary('from', filters.from, 'T00:00:00.000Z'));
    }
    if (filters.to) {
      where.push('date_time <= ?');
      params.push(this.boundary('to', filters.to, 'T23:59:59.999Z'));
    }
    if (filters.minPrice) {
      where.push('price_cents >= ?');
      params.push(toCents(this.number('minPrice', filters.minPrice)));
    }
    if (filters.maxPrice) {
      where.push('price_cents <= ?');
      params.push(toCents(this.number('maxPrice', filters.maxPrice)));
    }

    const sql = `SELECT * FROM events ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY date_time ASC, id ASC`;
    return (this.db.prepare(sql).all(...params) as EventRow[]).map(toDto);
  }

  /** Partial update of event details. Seats are changed only via {@link addSeats} and bookings. */
  update(id: number, input: Partial<EventInput>): EventDto {
    const current = this.row(id);
    const code = input.code !== undefined ? text('code', input.code) : current.code;
    if (code.toLowerCase() !== current.code.toLowerCase()) this.assertCodeFree(code);

    const next = {
      code,
      name: input.name !== undefined ? text('name', input.name) : current.name,
      venue: input.venue !== undefined ? text('venue', input.venue) : current.venue,
      category: input.category !== undefined ? text('category', input.category).toLowerCase() : current.category,
      dateTime: input.dateTime !== undefined ? isoDate('dateTime', input.dateTime) : current.date_time,
      priceCents: input.price !== undefined ? money('price', input.price) : current.price_cents,
    };
    this.db
      .prepare('UPDATE events SET code=?, name=?, venue=?, category=?, date_time=?, price_cents=? WHERE id=?')
      .run(next.code, next.name, next.venue, next.category, next.dateTime, next.priceCents, id);
    return this.get(id);
  }

  delete(id: number): void {
    const event = this.row(id);
    const upcoming = event.date_time > this.now().toISOString();
    const confirmed = this.db
      .prepare("SELECT COUNT(*) AS n FROM bookings WHERE event_id = ? AND status = 'confirmed'")
      .get(id) as { n: number };
    if (upcoming && confirmed.n > 0) {
      throw conflict('This event has confirmed bookings. Cancel them before deleting the event.', 'EVENT_HAS_BOOKINGS');
    }
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }

  addSeats(id: number, seats: unknown): EventDto {
    const amount = count('seats', seats, 1);
    this.row(id);
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(amount, id);
    return this.get(id);
  }

  /* ---------- helpers ---------- */

  private row(id: number): EventRow {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    if (!row) throw notFound('Event not found', 'EVENT_NOT_FOUND');
    return row;
  }

  private assertCodeFree(code: string): void {
    const clash = this.db.prepare('SELECT 1 FROM events WHERE code = ? COLLATE NOCASE').get(code);
    if (clash) throw conflict(`An event code "${code}" already exists. Event codes must be unique.`, 'EVENT_CODE_TAKEN');
  }

  private boundary(field: string, value: string, endOfDay: string): string {
    return isoDate(field, DATE_ONLY.test(value) ? `${value}${endOfDay}` : value);
  }

  private number(field: string, value: string): number {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) throw validationError(`${field} must be a number of 0 or more`);
    return n;
  }
}
