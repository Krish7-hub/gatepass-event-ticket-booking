import { describe, it, expect } from 'vitest';
import { makeContext, validEvent, registerUser } from './helpers';

describe('EventService.create', () => {
  it('stores an event and returns it with price in currency units', () => {
    const { events } = makeContext();
    const e = events.create(validEvent());
    expect(e).toMatchObject({ id: 1, code: 'CON-001', name: 'Indie Night', category: 'concert', price: 499.5, seatsAvailable: 100 });
  });

  it('rejects a duplicate event code (case-insensitive) with a clear error', () => {
    const { events } = makeContext();
    events.create(validEvent());
    expect(() => events.create(validEvent({ code: 'con-001', name: 'Other' }))).toThrow(/event code .* already exists/i);
  });

  it.each([
    ['code', ''],
    ['name', '   '],
    ['venue', undefined],
    ['category', 5],
    ['dateTime', 'not-a-date'],
    ['price', -1],
    ['price', '10'],
    ['seatsAvailable', -5],
    ['seatsAvailable', 2.5],
  ])('rejects invalid %s = %j', (field, value) => {
    const { events } = makeContext();
    expect(() => events.create(validEvent({ [field]: value }))).toThrow(new RegExp(field, 'i'));
  });
});

describe('EventService.list & search', () => {
  function seed() {
    const ctx = makeContext();
    ctx.events.create(validEvent({ code: 'A', name: 'Rock Fest', venue: 'Phoenix Arena', category: 'concert', dateTime: '2030-03-01T18:00:00Z', price: 1000 }));
    ctx.events.create(validEvent({ code: 'B', name: 'DevConf', venue: 'Tech Park', category: 'conference', dateTime: '2030-02-01T09:00:00Z', price: 200 }));
    ctx.events.create(validEvent({ code: 'C', name: 'Derby Day', venue: 'City Stadium', category: 'sports', dateTime: '2030-04-01T15:00:00Z', price: 50 }));
    ctx.events.create(validEvent({ code: 'OLD', name: 'Past Show', dateTime: '2029-12-01T18:00:00Z' }));
    return ctx;
  }

  it('lists only upcoming events ordered by date', () => {
    const { events } = seed();
    expect(events.list().map((e) => e.code)).toEqual(['B', 'A', 'C']);
  });

  it('searches by name or venue text', () => {
    const { events } = seed();
    expect(events.search({ name: 'rock' }).map((e) => e.code)).toEqual(['A']);
    expect(events.search({ venue: 'park' }).map((e) => e.code)).toEqual(['B']);
    expect(events.search({ q: 'stadium' }).map((e) => e.code)).toEqual(['C']);
  });

  it('treats LIKE wildcards in search text literally', () => {
    const { events } = seed();
    expect(events.search({ name: '%' })).toEqual([]);
  });

  it('filters by category', () => {
    const { events } = seed();
    expect(events.search({ category: 'Sports' }).map((e) => e.code)).toEqual(['C']);
  });

  it('filters by inclusive date range (date-only "to" covers the whole day)', () => {
    const { events } = seed();
    expect(events.search({ from: '2030-03-01', to: '2030-03-01' }).map((e) => e.code)).toEqual(['A']);
    expect(events.search({ from: '2030-02-15', to: '2030-04-30' }).map((e) => e.code)).toEqual(['A', 'C']);
  });

  it('filters by price range', () => {
    const { events } = seed();
    expect(events.search({ minPrice: '100', maxPrice: '500' }).map((e) => e.code)).toEqual(['B']);
    expect(events.search({ maxPrice: '50' }).map((e) => e.code)).toEqual(['C']);
  });

  it('can include past events on request', () => {
    const { events } = seed();
    expect(events.search({ includePast: 'true' }).map((e) => e.code)).toContain('OLD');
  });

  it('rejects malformed filters', () => {
    const { events } = seed();
    expect(() => events.search({ minPrice: 'abc' })).toThrow(/minPrice/);
    expect(() => events.search({ from: 'yesterday-ish' })).toThrow(/from/);
  });
});

describe('EventService.update / delete / addSeats', () => {
  it('updates details but keeps seats untouched', () => {
    const { events } = makeContext();
    const e = events.create(validEvent());
    const updated = events.update(e.id, { name: 'Renamed', price: 600 });
    expect(updated).toMatchObject({ name: 'Renamed', price: 600, seatsAvailable: 100, code: 'CON-001' });
  });

  it('allows an event to keep its own code but rejects another event\'s code', () => {
    const { events } = makeContext();
    const a = events.create(validEvent({ code: 'A' }));
    events.create(validEvent({ code: 'B' }));
    expect(events.update(a.id, { code: 'a' }).code).toBe('a');
    expect(() => events.update(a.id, { code: 'B' })).toThrow(/already exists/i);
  });

  it('throws not found for unknown events', () => {
    const { events } = makeContext();
    expect(() => events.update(99, { name: 'x' })).toThrow(/not found/i);
    expect(() => events.delete(99)).toThrow(/not found/i);
    expect(() => events.addSeats(99, 5)).toThrow(/not found/i);
  });

  it('deletes an event', () => {
    const { events } = makeContext();
    const e = events.create(validEvent());
    events.delete(e.id);
    expect(events.list()).toEqual([]);
  });

  it('refuses to delete an upcoming event that has confirmed bookings', () => {
    const ctx = makeContext();
    const user = registerUser(ctx);
    const e = ctx.events.create(validEvent());
    ctx.bookings.book(user.id, e.id, 1);
    expect(() => ctx.events.delete(e.id)).toThrow(/confirmed bookings/i);
  });

  it('adds seats to an event', () => {
    const { events } = makeContext();
    const e = events.create(validEvent({ seatsAvailable: 10 }));
    expect(events.addSeats(e.id, 50).seatsAvailable).toBe(60);
  });

  it.each([0, -3, 1.5, '5', null])('rejects invalid seat count %j', (seats) => {
    const { events } = makeContext();
    const e = events.create(validEvent());
    expect(() => events.addSeats(e.id, seats)).toThrow(/seats/i);
  });
});
