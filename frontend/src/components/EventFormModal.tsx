import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import { toLocalInput } from '../lib/format';
import type { EventItem } from '../lib/types';
import { Modal, inputClass, primaryBtn, ghostBtn } from './Modal';
import { useToast } from './Toast';

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block text-sm font-semibold">
    {label}
    <div className="mt-1 font-normal">{children}</div>
  </label>
);

/** Create (no `event`) or edit (with `event`) form for admins. Seats are set on create; later changes use "Add seats". */
export function EventFormModal({ event, onClose, onSaved }: { event?: EventItem; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState({
    code: event?.code ?? '', name: event?.name ?? '', venue: event?.venue ?? '', category: event?.category ?? 'concert',
    dateTime: event ? toLocalInput(event.dateTime) : '', price: String(event?.price ?? ''), seats: '100',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const body = {
      code: v.code, name: v.name, venue: v.venue, category: v.category,
      dateTime: v.dateTime ? new Date(v.dateTime).toISOString() : '',
      price: Number(v.price),
    };
    try {
      if (event) await api.updateEvent(event.id, body);
      else await api.createEvent({ ...body, seatsAvailable: Number(v.seats) });
      toast(event ? 'Event updated' : 'Event created');
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the event');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={event ? 'Edit event' : 'Add event'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Event code"><input className={inputClass} required value={v.code} onChange={set('code')} placeholder="CON-001" /></Field>
          <Field label="Category">
            <input className={inputClass} required list="categories" value={v.category} onChange={set('category')} />
            <datalist id="categories"><option value="concert" /><option value="conference" /><option value="sports" /><option value="theatre" /></datalist>
          </Field>
        </div>
        <Field label="Name"><input className={inputClass} required value={v.name} onChange={set('name')} /></Field>
        <Field label="Venue"><input className={inputClass} required value={v.venue} onChange={set('venue')} /></Field>
        <Field label="Date and time"><input className={inputClass} type="datetime-local" required value={v.dateTime} onChange={set('dateTime')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ticket price (₹)"><input className={inputClass} type="number" min="0" step="0.01" required value={v.price} onChange={set('price')} /></Field>
          {!event && <Field label="Seats"><input className={inputClass} type="number" min="0" step="1" required value={v.seats} onChange={set('seats')} /></Field>}
        </div>
        {error && <p role="alert" className="rounded-lg bg-coral/10 px-3 py-2 text-sm font-semibold text-coral">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={ghostBtn} onClick={onClose}>Cancel</button>
          <button className={primaryBtn} disabled={busy}>{busy ? 'Saving…' : event ? 'Save changes' : 'Add event'}</button>
        </div>
      </form>
    </Modal>
  );
}
