import cors from 'cors';
import express, { type ErrorRequestHandler, type Express } from 'express';
import type { DB } from './db';
import { AppError } from './errors';
import { authenticate } from './middleware/auth';
import { authRoutes } from './routes/auth';
import { bookingRoutes } from './routes/bookings';
import { eventRoutes } from './routes/events';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';

export interface AppOptions {
  db: DB;
  jwtSecret: string;
  bcryptCost?: number;
  now?: () => Date;
  /** Optionally guarantees an admin account exists on start-up. */
  adminSeed?: { name: string; email: string; password: string };
}

/** Wires services and routes together. Kept free of I/O so tests can build an app in isolation. */
export function createApp(options: AppOptions): { app: Express; auth: AuthService; events: EventService; bookings: BookingService } {
  const now = options.now ?? (() => new Date());
  const auth = new AuthService(options.db, { jwtSecret: options.jwtSecret, bcryptCost: options.bcryptCost, now });
  const events = new EventService(options.db, now);
  const bookings = new BookingService(options.db, now);

  if (options.adminSeed) auth.ensureAdmin(options.adminSeed.name, options.adminSeed.email, options.adminSeed.password);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(auth));
  app.use('/api/events', authenticate(auth), eventRoutes(events, bookings));
  app.use('/api/bookings', authenticate(auth), bookingRoutes(bookings));

  app.use((_req, res) => res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: 'Route not found' } }));
  app.use(errorHandler);
  return { app, auth, events, bookings };
}

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
  } else if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' } });
  } else {
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side' } });
  }
};
