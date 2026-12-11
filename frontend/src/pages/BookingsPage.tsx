import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal, ghostBtn } from '../components/Modal';
import { useToast } from '../components/Toast';
import { api, ApiError } from '../lib/api';
import { colorFor, money, parts } from '../lib/format';
import type { Booking } from '../lib/types';

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    try { setBookings(await api.myBookings()); } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not load bookings'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const confirmCancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    try {
      await api.cancelBooking(cancelling.id);
      toast('Booking cancelled. Your tickets were released.');
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Could not cancel the booking', 'error');
    } finally {
      setBusy(false);
      setCancelling(null);
      load();
    }
  };

  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">My bookings</h1>
      {error && <p role="alert" className="mt-6 rounded-lg bg-coral/10 px-4 py-3 font-semibold text-coral">{error}</p>}
      {bookings === null && !error && <p className="mt-8 text-ink-soft">Loading your bookings…</p>}

      {bookings?.length === 0 && (
        <div className="mt-8 rounded-2xl border-2 border-dashed border-line p-10 text-center">
          <p className="font-display text-xl font-extrabold">You haven't booked anything yet</p>
          <Link to="/" className="mt-4 inline-block rounded-lg bg-signal px-4 py-2 text-sm font-bold text-white">Browse events</Link>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {bookings?.map((b) => {
          const p = parts(b.event.dateTime);
          const cancelled = b.status === 'cancelled';
          return (
            <article key={b.id} className="ticket">
              <div className="min-w-0 flex-1 p-4 pr-5">
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${cancelled ? 'bg-coral/10 text-coral' : 'bg-mint/10 text-mint'}`}>
                    {cancelled ? 'Cancelled' : 'Confirmed'}
                  </span>
                  <span className="text-xs text-ink-soft">Ref #{b.id}</span>
                </div>
                <h3 className={`mt-2 font-display text-lg font-extrabold leading-tight ${cancelled ? 'text-ink-soft line-through' : ''}`}>{b.event.name}</h3>
                <p className="mt-1 text-sm text-ink-soft">{b.event.venue}</p>
                <p className="mt-2 text-sm font-medium">{p.full}</p>
                <p className="mt-3 text-sm">
                  <strong>{b.tickets}</strong> ticket{b.tickets === 1 ? '' : 's'} · <strong>{money(b.totalPrice)}</strong>
                </p>
                <p className="text-xs text-ink-soft">Booked {parts(b.bookedAt).full}</p>
              </div>
              <div className={`ticket-stub flex flex-col items-center justify-between p-3 text-center text-white ${cancelled ? 'is-dim' : ''}`} style={{ background: colorFor(b.event.category) }}>
                <div>
                  <p className="font-display text-4xl font-extrabold leading-none">{p.day}</p>
                  <p className="text-sm font-semibold">{p.month}</p>
                </div>
                {b.cancellable && (
                  <button onClick={() => setCancelling(b)} className="w-full rounded-lg bg-white px-2 py-1.5 text-sm font-bold text-coral hover:bg-mist">Cancel</button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {cancelling && (
        <Modal title="Cancel this booking?" onClose={() => setCancelling(null)}>
          <p className="text-sm text-ink-soft">
            {cancelling.tickets} ticket{cancelling.tickets === 1 ? '' : 's'} for <strong>{cancelling.event.name}</strong> will be released. This can't be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button className={ghostBtn} onClick={() => setCancelling(null)}>Keep booking</button>
            <button disabled={busy} onClick={confirmCancel} className="rounded-lg bg-coral px-4 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50">
              {busy ? 'Cancelling…' : 'Cancel booking'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
