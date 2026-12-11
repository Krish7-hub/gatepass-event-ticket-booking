import { Router } from 'express';
import type { BookingService } from '../services/bookingService';
import { parseId } from './params';

export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();
  router.get('/me', (req, res) => res.json(bookings.listForUser(req.user!.id)));
  router.post('/:id/cancel', (req, res) => res.json(bookings.cancel(req.user!.id, parseId(req.params.id))));
  return router;
}
