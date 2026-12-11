import type { Booking, EventFormValues, EventItem, User } from './types';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

const STORAGE_KEY = 'gatepass.session';
export const session = {
  load(): { token: string; user: User } | null {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'); } catch { return null; }
  },
  save(value: { token: string; user: User }) { localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); },
  clear() { localStorage.removeItem(STORAGE_KEY); },
};

/** Called when the server says our token is no longer valid. */
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = session.load()?.token;
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => { throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your connection and try again.'); });

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = data?.error ?? {};
    if (res.status === 401 && token && err.code === 'INVALID_TOKEN') onUnauthorized();
    throw new ApiError(res.status, err.code ?? 'ERROR', err.message ?? 'Something went wrong');
  }
  return data as T;
}

export interface Filters { q?: string; category?: string; from?: string; to?: string; minPrice?: string; maxPrice?: string; includePast?: boolean }

export const api = {
  register: (b: { name: string; email: string; password: string }) => request<{ user: User; token: string }>('/auth/register', 'POST', b),
  login: (b: { email: string; password: string }) => request<{ user: User; token: string }>('/auth/login', 'POST', b),
  searchEvents: (f: Filters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) p.set(k, String(v)); });
    return request<EventItem[]>(`/events/search?${p}`);
  },
  createEvent: (b: EventFormValues) => request<EventItem>('/events', 'POST', b),
  updateEvent: (id: number, b: Partial<EventFormValues>) => request<EventItem>(`/events/${id}`, 'PUT', b),
  deleteEvent: (id: number) => request<void>(`/events/${id}`, 'DELETE'),
  addSeats: (id: number, seats: number) => request<EventItem>(`/events/${id}/add-seats`, 'POST', { seats }),
  book: (id: number, tickets: number) => request<Booking>(`/events/${id}/book`, 'POST', { tickets }),
  myBookings: () => request<Booking[]>('/bookings/me'),
  cancelBooking: (id: number) => request<Booking>(`/bookings/${id}/cancel`, 'POST'),
};
