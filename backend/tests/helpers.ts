import { openDatabase, type DB } from '../src/db';
import { AuthService } from '../src/services/authService';
import { EventService } from '../src/services/eventService';
import { BookingService } from '../src/services/bookingService';

/** A controllable clock so tests never depend on the real time. */
export class FakeClock {
  constructor(public current = new Date('2030-01-01T10:00:00.000Z')) {}
  now = () => new Date(this.current);
  advanceDays(days: number) {
    this.current = new Date(this.current.getTime() + days * 86_400_000);
  }
}

export function makeContext() {
  const db: DB = openDatabase(':memory:');
  const clock = new FakeClock();
  const auth = new AuthService(db, { jwtSecret: 'test-secret', bcryptCost: 4, now: clock.now });
  const events = new EventService(db, clock.now);
  const bookings = new BookingService(db, clock.now);
  return { db, clock, auth, events, bookings };
}

export const validEvent = (overrides: Record<string, unknown> = {}) => ({
  code: 'CON-001',
  name: 'Indie Night',
  venue: 'Phoenix Arena',
  category: 'concert',
  dateTime: '2030-02-01T18:00:00.000Z',
  price: 499.5,
  seatsAvailable: 100,
  ...overrides,
});

export function registerUser(ctx: ReturnType<typeof makeContext>, email = 'asha@example.com') {
  return ctx.auth.register({ name: 'Asha', email, password: 'Password1!' }).user;
}
