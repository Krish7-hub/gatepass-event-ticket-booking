import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import type { BookingService } from '../services/bookingService';
import type { EventService } from '../services/eventService';
import type { SearchFilters } from '../types';
import { parseId } from './params';

export function eventRoutes(events: EventService, bookings: BookingService): Router {
  const router = Router();

  router.get('/', (_req, res) => res.json(events.list()));

  // Declared before "/:id" so "search" is never treated as an id.
  router.get('/search', (req, res) => {
    const pick = (key: string) => (typeof req.query[key] === 'string' ? (req.query[key] as string) : undefined);
    const filters: SearchFilters = {};
    for (const key of ['q', 'name', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice', 'includePast'] as const) {
      filters[key] = pick(key);
    }
    res.json(events.search(filters));
  });

  router.get('/:id', (req, res) => res.json(events.get(parseId(req.params.id))));

  router.post('/', requireAdmin, (req, res) => res.status(201).json(events.create(req.body ?? {})));
  router.put('/:id', requireAdmin, (req, res) => res.json(events.update(parseId(req.params.id), req.body ?? {})));
  router.delete('/:id', requireAdmin, (req, res) => {
    events.delete(parseId(req.params.id));
    res.status(204).end();
  });
  router.post('/:id/add-seats', requireAdmin, (req, res) => res.json(events.addSeats(parseId(req.params.id), req.body?.seats)));

  router.post('/:id/book', (req, res) => {
    res.status(201).json(bookings.book(req.user!.id, parseId(req.params.id), req.body?.tickets));
  });

  return router;
}
