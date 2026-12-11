import { describe, it, expect } from 'vitest';
import { makeContext, validEvent, registerUser } from './helpers';

function setup(seats = 10, price = 250) {
  const ctx = makeContext();
  const user = registerUser(ctx);
  const event = ctx.events.create(validEvent({ seatsAvailable: seats, price }));
  return { ...ctx, user, event };
}

describe('BookingService.book', () => {
  it('creates a confirmed booking, computes the total and reduces seats', () => {
    const { bookings, events, user, event, clock } = setup(10, 250.5);
    const b = bookings.book(user.id, event.id, 3);
    expect(b).toMatchObject({ userId: user.id, eventId: event.id, tickets: 3, totalPrice: 751.5, status: 'confirmed', bookedAt: clock.now().toISOString() });
    expect(events.get(event.id).seatsAvailable).toBe(7);
  });

  it('can book exactly the remaining seats, then the event is sold out', () => {
    const { bookings, user, event } = setup(2);
    bookings.book(user.id, event.id, 2);
    expect(() => bookings.book(user.id, event.id, 1)).toThrow(/only 0 seat/i);
  });

  it.each([0, -1, 1.5, '2', null, undefined, NaN])('rejects ticket count %j and leaves seats unchanged', (tickets) => {
    const { bookings, events, user, event } = setup(10);
    expect(() => bookings.book(user.id, event.id, tickets)).toThrow(/whole number/i);
    expect(events.get(event.id).seatsAvailable).toBe(10);
  });

  it('rejects more tickets than seats available and leaves seats unchanged', () => {
    const { bookings, events, user, event } = setup(5);
    expect(() => bookings.book(user.id, event.id, 6)).toThrow(/only 5 seat/i);
    expect(events.get(event.id).seatsAvailable).toBe(5);
    expect(bookings.listForUser(user.id)).toEqual([]);
  });

  it('rejects booking an event that has already started', () => {
    const { bookings, clock, user, event } = setup();
    clock.current = new Date('2030-02-01T18:00:00.000Z'); // exactly start time
    expect(() => bookings.book(user.id, event.id, 1)).toThrow(/already started/i);
  });

  it('rejects an unknown event', () => {
    const { bookings, user } = setup();
    expect(() => bookings.book(user.id, 999, 1)).toThrow(/not found/i);
  });

  it('keeps the price at the time of booking when the event price changes later', () => {
    const { bookings, events, user, event } = setup(10, 100);
    const b = bookings.book(user.id, event.id, 2);
    events.update(event.id, { price: 999 });
    expect(bookings.listForUser(user.id)[0].totalPrice).toBe(200);
    expect(b.totalPrice).toBe(200);
  });
});

describe('BookingService.cancel', () => {
  it('marks the booking cancelled and returns tickets to the seats', () => {
    const { bookings, events, user, event, clock } = setup(10);
    const b = bookings.book(user.id, event.id, 4);
    const cancelled = bookings.cancel(user.id, b.id);
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.cancelledAt).toBe(clock.now().toISOString());
    expect(events.get(event.id).seatsAvailable).toBe(10);
  });

  it('cannot cancel twice, and seats are not returned twice', () => {
    const { bookings, events, user, event } = setup(10);
    const b = bookings.book(user.id, event.id, 4);
    bookings.cancel(user.id, b.id);
    expect(() => bookings.cancel(user.id, b.id)).toThrow(/already cancelled/i);
    expect(events.get(event.id).seatsAvailable).toBe(10);
  });

  it('only the user who made the booking can cancel it', () => {
    const ctx = setup(10);
    const other = registerUser(ctx, 'other@example.com');
    const b = ctx.bookings.book(ctx.user.id, ctx.event.id, 2);
    expect(() => ctx.bookings.cancel(other.id, b.id)).toThrow(/only the user who made/i);
    expect(ctx.events.get(ctx.event.id).seatsAvailable).toBe(8);
  });

  it('cannot cancel once the event has started', () => {
    const { bookings, events, clock, user, event } = setup(10);
    const b = bookings.book(user.id, event.id, 2);
    clock.current = new Date('2030-02-01T18:00:01.000Z');
    expect(() => bookings.cancel(user.id, b.id)).toThrow(/already started/i);
    expect(events.get(event.id).seatsAvailable).toBe(8);
  });

  it('throws not found for an unknown booking', () => {
    const { bookings, user } = setup();
    expect(() => bookings.cancel(user.id, 404)).toThrow(/not found/i);
  });
});

describe('BookingService.listForUser', () => {
  it('lists only the user\'s bookings, newest first, with event info and cancellable flag', () => {
    const ctx = setup(20);
    const other = registerUser(ctx, 'other@example.com');
    const first = ctx.bookings.book(ctx.user.id, ctx.event.id, 1);
    ctx.clock.advanceDays(1);
    const second = ctx.bookings.book(ctx.user.id, ctx.event.id, 2);
    ctx.bookings.book(other.id, ctx.event.id, 1);
    ctx.bookings.cancel(ctx.user.id, first.id);

    const list = ctx.bookings.listForUser(ctx.user.id);
    expect(list.map((b) => b.id)).toEqual([second.id, first.id]);
    expect(list[0]).toMatchObject({ cancellable: true, event: { name: 'Indie Night', code: 'CON-001' } });
    expect(list[1]).toMatchObject({ status: 'cancelled', cancellable: false });
  });
});
