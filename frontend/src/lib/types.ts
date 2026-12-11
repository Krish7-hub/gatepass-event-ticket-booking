export interface User { id: number; name: string; email: string; role: 'user' | 'admin' }
export interface EventItem {
  id: number; code: string; name: string; venue: string; category: string;
  dateTime: string; price: number; seatsAvailable: number;
}
export interface Booking {
  id: number; eventId: number; tickets: number; totalPrice: number;
  status: 'confirmed' | 'cancelled'; bookedAt: string; cancelledAt: string | null;
  cancellable: boolean;
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'dateTime'>;
}
export interface EventFormValues {
  code: string; name: string; venue: string; category: string; dateTime: string; price: number; seatsAvailable?: number;
}
