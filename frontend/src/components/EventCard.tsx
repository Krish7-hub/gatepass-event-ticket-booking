import { colorFor, hasStarted, money, parts } from '../lib/format';
import type { EventItem } from '../lib/types';

export function EventCard({ event, onBook }: { event: EventItem; onBook: (e: EventItem) => void }) {
  const started = hasStarted(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const unavailable = started || soldOut;
  const p = parts(event.dateTime);
  const low = !unavailable && event.seatsAvailable <= 10;

  return (
    <article className="ticket min-h-44">
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4 pr-5">
        <div>
          <p className="text-sm font-semibold capitalize" style={{ color: colorFor(event.category) }}>{event.category}</p>
          <h3 className="mt-1 font-display text-lg font-extrabold leading-tight">{event.name}</h3>
          <p className="mt-1 text-sm text-ink-soft">{event.venue}</p>
        </div>
        <p className="text-sm font-medium">
          {p.weekday}, {p.time}
          {low && <span className="ml-2 rounded-full bg-marigold px-2 py-0.5 text-xs font-bold text-ink">Only {event.seatsAvailable} left</span>}
        </p>
      </div>

      <div className={`ticket-stub flex flex-col items-center justify-between gap-2 p-3 text-center text-white ${unavailable ? 'is-dim' : ''}`}
        style={{ background: colorFor(event.category) }}>
        <div>
          <p className="font-display text-4xl font-extrabold leading-none">{p.day}</p>
          <p className="text-sm font-semibold">{p.month}</p>
        </div>
        <div className="w-full">
          <p className="mb-2 text-sm font-bold">{money(event.price)}</p>
          <button disabled={unavailable} onClick={() => onBook(event)}
            className="w-full rounded-lg bg-white px-2 py-1.5 text-sm font-bold text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:bg-white/40 disabled:text-white"
            aria-label={`Book tickets for ${event.name}`}>
            {started ? 'Started' : soldOut ? 'Sold out' : 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}
