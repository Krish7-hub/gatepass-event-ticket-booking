import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { openDatabase } from '../src/db';
import { FakeClock, validEvent } from './helpers';

let app: Express;
let clock: FakeClock;

beforeEach(() => {
  clock = new FakeClock();
  ({ app } = createApp({ db: openDatabase(':memory:'), jwtSecret: 'test', bcryptCost: 4, now: clock.now, adminSeed: { name: 'Admin', email: 'admin@example.com', password: 'Admin@1234' } }));
});

const signup = async (email = 'asha@example.com') => {
  const res = await request(app).post('/api/auth/register').send({ name: 'Asha', email, password: 'Password1!' });
  return { token: res.body.token as string, res };
};
const adminToken = async () =>
  (await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'Admin@1234' })).body.token as string;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

describe('auth endpoints', () => {
  it('POST /api/auth/register returns 201 with user and token', async () => {
    const { res } = await signup();
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'asha@example.com', role: 'user' });
    expect(res.body.token).toBeTruthy();
  });

  it('rejects a duplicate registration with 409 and a clear error', async () => {
    await signup();
    const { res } = await signup();
    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'EMAIL_TAKEN' });
  });

  it('cannot self-assign the admin role', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Eve', email: 'eve@example.com', password: 'Password1!', role: 'admin' });
    expect(res.body.user.role).toBe('user');
  });

  it('POST /api/auth/login returns 401 for bad credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'whatever1' });
    expect(res.status).toBe(401);
  });
});

describe('route protection', () => {
  it.each([
    ['get', '/api/events'],
    ['get', '/api/events/search'],
    ['post', '/api/events'],
    ['post', '/api/events/1/book'],
    ['get', '/api/bookings/me'],
    ['post', '/api/bookings/1/cancel'],
  ] as const)('%s %s needs a token', async (method, path) => {
    expect((await request(app)[method](path)).status).toBe(401);
  });

  it('rejects a malformed token', async () => {
    expect((await request(app).get('/api/events').set(auth('nope'))).status).toBe(401);
  });

  it('admin-only endpoints return 403 for normal users', async () => {
    const { token } = await signup();
    expect((await request(app).post('/api/events').set(auth(token)).send(validEvent())).status).toBe(403);
    expect((await request(app).put('/api/events/1').set(auth(token)).send({ name: 'x' })).status).toBe(403);
    expect((await request(app).delete('/api/events/1').set(auth(token))).status).toBe(403);
    expect((await request(app).post('/api/events/1/add-seats').set(auth(token)).send({ seats: 5 })).status).toBe(403);
  });
});

describe('events', () => {
  it('admin creates, lists, searches, updates, adds seats and deletes', async () => {
    const admin = await adminToken();
    const created = await request(app).post('/api/events').set(auth(admin)).send(validEvent());
    expect(created.status).toBe(201);
    const id = created.body.id;

    const list = await request(app).get('/api/events').set(auth(admin));
    expect(list.body).toHaveLength(1);

    // /search must not be swallowed by /:id
    const search = await request(app).get('/api/events/search?q=indie&category=concert&minPrice=100&maxPrice=600').set(auth(admin));
    expect(search.status).toBe(200);
    expect(search.body.map((e: { id: number }) => e.id)).toEqual([id]);

    const updated = await request(app).put(`/api/events/${id}`).set(auth(admin)).send({ name: 'Indie Night 2' });
    expect(updated.body.name).toBe('Indie Night 2');

    const seats = await request(app).post(`/api/events/${id}/add-seats`).set(auth(admin)).send({ seats: 50 });
    expect(seats.body.seatsAvailable).toBe(150);

    expect((await request(app).delete(`/api/events/${id}`).set(auth(admin))).status).toBe(204);
    expect((await request(app).get(`/api/events/${id}`).set(auth(admin))).status).toBe(404);
  });

  it('rejects a duplicate event code with 409', async () => {
    const admin = await adminToken();
    await request(app).post('/api/events').set(auth(admin)).send(validEvent());
    const dup = await request(app).post('/api/events').set(auth(admin)).send(validEvent());
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('returns 400 for invalid input and 400 for a non-numeric id', async () => {
    const admin = await adminToken();
    expect((await request(app).post('/api/events').set(auth(admin)).send({})).status).toBe(400);
    expect((await request(app).put('/api/events/abc').set(auth(admin)).send({})).status).toBe(400);
  });
});

describe('bookings', () => {
  async function eventWithSeats(seats = 5) {
    const admin = await adminToken();
    const { body } = await request(app).post('/api/events').set(auth(admin)).send(validEvent({ seatsAvailable: seats, price: 100 }));
    return body.id as number;
  }

  it('books tickets, shows them in /bookings/me, and cancels them', async () => {
    const id = await eventWithSeats(5);
    const { token } = await signup();

    const booked = await request(app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets: 2 });
    expect(booked.status).toBe(201);
    expect(booked.body).toMatchObject({ tickets: 2, totalPrice: 200, status: 'confirmed' });

    const mine = await request(app).get('/api/bookings/me').set(auth(token));
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0].event.name).toBe('Indie Night');

    const left = await request(app).get(`/api/events/${id}`).set(auth(token));
    expect(left.body.seatsAvailable).toBe(3);

    const cancelled = await request(app).post(`/api/bookings/${booked.body.id}/cancel`).set(auth(token));
    expect(cancelled.body.status).toBe('cancelled');
    expect((await request(app).get(`/api/events/${id}`).set(auth(token))).body.seatsAvailable).toBe(5);

    const again = await request(app).post(`/api/bookings/${booked.body.id}/cancel`).set(auth(token));
    expect(again.status).toBe(409);
  });

  it('rejects invalid ticket counts with 400 and leaves seats alone', async () => {
    const id = await eventWithSeats(3);
    const { token } = await signup();
    for (const tickets of [0, -1, 1.5, '2', 4]) {
      const res = await request(app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toBeTruthy();
    }
    expect((await request(app).get(`/api/events/${id}`).set(auth(token))).body.seatsAvailable).toBe(3);
  });

  it('rejects booking a past event (409)', async () => {
    const id = await eventWithSeats();
    const { token } = await signup();
    clock.current = new Date('2030-03-01T00:00:00Z');
    const res = await request(app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it("forbids cancelling someone else's booking (403)", async () => {
    const id = await eventWithSeats();
    const a = await signup('a@example.com');
    const b = await signup('b@example.com');
    const booking = await request(app).post(`/api/events/${id}/book`).set(auth(a.token)).send({ tickets: 1 });
    const res = await request(app).post(`/api/bookings/${booking.body.id}/cancel`).set(auth(b.token));
    expect(res.status).toBe(403);
  });
});

describe('misc', () => {
  it('returns JSON 404 for unknown routes and 400 for malformed JSON', async () => {
    const { token } = await signup();
    expect((await request(app).get('/api/nope').set(auth(token))).status).toBe(404);
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{oops');
    expect(bad.status).toBe(400);
  });

  it('exposes a health check', async () => {
    expect((await request(app).get('/api/health')).body).toEqual({ status: 'ok' });
  });
});
