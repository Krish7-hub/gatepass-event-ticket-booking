import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EventFormModal } from '../components/EventFormModal';
import { Modal, inputClass, primaryBtn, ghostBtn } from '../components/Modal';
import { useToast } from '../components/Toast';
import { api, ApiError } from '../lib/api';
import { hasStarted, money, parts } from '../lib/format';
import type { EventItem } from '../lib/types';

type Dialog = { kind: 'form'; event?: EventItem } | { kind: 'seats'; event: EventItem } | { kind: 'delete'; event: EventItem } | null;

export default function AdminPage() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [seats, setSeats] = useState('50');
  const [error, setError] = useState('');
  const toast = useToast();

  const load = useCallback(async () => {
    try { setEvents(await api.searchEvents({ includePast: true })); } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not load events'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (action: () => Promise<unknown>, success: string) => {
    try { await action(); toast(success); await load(); setDialog(null); }
    catch (e) { toast(e instanceof ApiError ? e.message : 'Action failed', 'error'); setDialog(null); }
  };

  const addSeats = (e: FormEvent, event: EventItem) => {
    e.preventDefault();
    run(() => api.addSeats(event.id, Number(seats)), `Added ${seats} seats to ${event.name}`);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Manage events</h1>
        <button className={primaryBtn} onClick={() => setDialog({ kind: 'form' })}>Add event</button>
      </div>
      {error && <p role="alert" className="mt-6 rounded-lg bg-coral/10 px-4 py-3 font-semibold text-coral">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead className="border-b border-line text-ink-soft">
            <tr><th className="p-3">Event</th><th className="p-3">Date</th><th className="p-3">Price</th><th className="p-3">Seats</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody>
            {events?.map((ev) => (
              <tr key={ev.id} className="border-b border-line/60 last:border-0">
                <td className="p-3"><p className="font-bold">{ev.name}</p><p className="text-xs text-ink-soft">{ev.code} · {ev.venue}</p></td>
                <td className="p-3 whitespace-nowrap">{parts(ev.dateTime).full}{hasStarted(ev.dateTime) && <span className="ml-2 rounded-full bg-ink-soft/15 px-2 py-0.5 text-xs font-semibold">Past</span>}</td>
                <td className="p-3">{money(ev.price)}</td>
                <td className="p-3">{ev.seatsAvailable === 0 ? <span className="font-bold text-coral">Sold out</span> : ev.seatsAvailable}</td>
                <td className="p-3"><div className="flex justify-end gap-2">
                  <button className={ghostBtn} onClick={() => setDialog({ kind: 'form', event: ev })}>Edit</button>
                  <button className={ghostBtn} onClick={() => { setSeats('50'); setDialog({ kind: 'seats', event: ev }); }}>Add seats</button>
                  <button className={`${ghostBtn} text-coral`} onClick={() => setDialog({ kind: 'delete', event: ev })}>Delete</button>
                </div></td>
              </tr>
            ))}
            {events?.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-ink-soft">No events yet. Add the first one.</td></tr>}
          </tbody>
        </table>
      </div>

      {dialog?.kind === 'form' && <EventFormModal event={dialog.event} onClose={() => setDialog(null)} onSaved={load} />}

      {dialog?.kind === 'seats' && (
        <Modal title={`Add seats to ${dialog.event.name}`} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => addSeats(e, dialog.event)}>
            <p className="mb-3 text-sm text-ink-soft">Currently {dialog.event.seatsAvailable} seats available.</p>
            <label className="block text-sm font-semibold">Seats to add
              <input autoFocus className={`${inputClass} mt-1`} type="number" min="1" step="1" required value={seats} onChange={(e) => setSeats(e.target.value)} />
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className={ghostBtn} onClick={() => setDialog(null)}>Cancel</button>
              <button className={primaryBtn}>Add seats</button>
            </div>
          </form>
        </Modal>
      )}

      {dialog?.kind === 'delete' && (
        <Modal title="Delete this event?" onClose={() => setDialog(null)}>
          <p className="text-sm text-ink-soft"><strong>{dialog.event.name}</strong> will be removed for everyone. Events with confirmed upcoming bookings can't be deleted.</p>
          <div className="mt-6 flex justify-end gap-2">
            <button className={ghostBtn} onClick={() => setDialog(null)}>Keep event</button>
            <button onClick={() => run(() => api.deleteEvent(dialog.event.id), 'Event deleted')} className="rounded-lg bg-coral px-4 py-2 text-sm font-bold text-white hover:opacity-90">Delete event</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
