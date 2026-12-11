import { useState } from 'react';
import { api, ApiError } from '../lib/api';
import { money, parts } from '../lib/format';
import type { EventItem } from '../lib/types';
import { Modal, primaryBtn, ghostBtn } from './Modal';
import { useToast } from './Toast';

/** Lets the user choose a ticket quantity and confirms the booking. */
export function BookModal({ event, onClose, onBooked }: { event: EventItem; onClose: () => void; onBooked: () => void }) {
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const max = event.seatsAvailable;

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await api.book(event.id, tickets);
      toast(`Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for ${event.name}`);
      onBooked();
      onClose();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Booking failed. Please try again.');
      if (e instanceof ApiError && e.status !== 0) onBooked(); // seats may have changed: refresh the list
    } finally {
      setBusy(false);
    }
  };

  const step = (delta: number) => setTickets((t) => Math.min(max, Math.max(1, t + delta)));

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <p className="text-sm text-ink-soft">{event.venue}<br />{parts(event.dateTime).full}</p>

      <div className="my-5 flex items-center justify-between rounded-xl bg-mist p-4">
        <span className="font-semibold" id="qty-label">Tickets</span>
        <div className="flex items-center gap-3" role="group" aria-labelledby="qty-label">
          <button className={ghostBtn} onClick={() => step(-1)} disabled={tickets <= 1} aria-label="Fewer tickets">−</button>
          <output className="w-8 text-center font-display text-2xl font-extrabold" aria-live="polite">{tickets}</output>
          <button className={ghostBtn} onClick={() => step(1)} disabled={tickets >= max} aria-label="More tickets">+</button>
        </div>
      </div>

      <div className="flex items-baseline justify-between">
        <span className="text-sm text-ink-soft">{max} seat{max === 1 ? '' : 's'} left · {money(event.price)} each</span>
        <span className="font-display text-2xl font-extrabold">{money(event.price * tickets)}</span>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg bg-coral/10 px-3 py-2 text-sm font-semibold text-coral">{error}</p>}

      <div className="mt-6 flex justify-end gap-2">
        <button className={ghostBtn} onClick={onClose}>Not now</button>
        <button className={primaryBtn} onClick={confirm} disabled={busy}>
          {busy ? 'Booking…' : `Book ${tickets} ticket${tickets === 1 ? '' : 's'}`}
        </button>
      </div>
    </Modal>
  );
}
