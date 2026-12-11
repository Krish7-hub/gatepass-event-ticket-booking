import { useCallback, useEffect, useState } from 'react';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { inputClass, ghostBtn } from '../components/Modal';
import { api, ApiError, type Filters } from '../lib/api';
import type { EventItem } from '../lib/types';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];
const EMPTY: Filters = { q: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export default function EventsPage() {
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState<EventItem | null>(null);

  const load = useCallback(async (f: Filters) => {
    try {
      setEvents(await api.searchEvents(f));
      setError('');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load events');
    }
  }, []);

  // Debounce so typing in the search box doesn't fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => load(filters), 250);
    return () => clearTimeout(t);
  }, [filters, load]);

  const set = (k: keyof Filters, v: string) => setFilters((f) => ({ ...f, [k]: v }));
  const filtered = Object.values(filters).some(Boolean);

  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">What's on</h1>

      <section aria-label="Search and filters" className="mt-5 space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <input className={`${inputClass} py-3 text-base`} type="search" placeholder="Search by event or venue" aria-label="Search by event or venue"
          value={filters.q} onChange={(e) => set('q', e.target.value)} />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
          {['', ...CATEGORIES].map((c) => (
            <button key={c || 'all'} onClick={() => set('category', c)} aria-pressed={filters.category === c}
              className={`rounded-full border px-3 py-1 text-sm font-semibold capitalize ${filters.category === c ? 'border-signal bg-signal text-white' : 'border-line bg-white'}`}>
              {c || 'All'}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="text-xs font-semibold text-ink-soft">From<input className={`${inputClass} mt-1`} type="date" value={filters.from} onChange={(e) => set('from', e.target.value)} /></label>
          <label className="text-xs font-semibold text-ink-soft">To<input className={`${inputClass} mt-1`} type="date" value={filters.to} onChange={(e) => set('to', e.target.value)} /></label>
          <label className="text-xs font-semibold text-ink-soft">Min price (₹)<input className={`${inputClass} mt-1`} type="number" min="0" value={filters.minPrice} onChange={(e) => set('minPrice', e.target.value)} /></label>
          <label className="text-xs font-semibold text-ink-soft">Max price (₹)<input className={`${inputClass} mt-1`} type="number" min="0" value={filters.maxPrice} onChange={(e) => set('maxPrice', e.target.value)} /></label>
        </div>
      </section>

      {error && <p role="alert" className="mt-6 rounded-lg bg-coral/10 px-4 py-3 font-semibold text-coral">{error}</p>}
      {events === null && !error && <p className="mt-8 text-ink-soft">Loading events…</p>}

      {events && events.length === 0 && (
        <div className="mt-8 rounded-2xl border-2 border-dashed border-line p-10 text-center">
          <p className="font-display text-xl font-extrabold">{filtered ? 'No events match these filters' : 'No upcoming events yet'}</p>
          {filtered && <button className={`${ghostBtn} mt-4`} onClick={() => setFilters(EMPTY)}>Clear filters</button>}
        </div>
      )}

      {events && events.length > 0 && (
        <>
          <p className="mt-6 text-sm font-semibold text-ink-soft">{events.length} upcoming event{events.length === 1 ? '' : 's'}</p>
          <div className="mt-3 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {events.map((e) => <EventCard key={e.id} event={e} onBook={setBooking} />)}
          </div>
        </>
      )}

      {booking && <BookModal event={booking} onClose={() => setBooking(null)} onBooked={() => load(filters)} />}
    </div>
  );
}
