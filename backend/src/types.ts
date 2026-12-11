export type Role = 'user' | 'admin';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface UserDto {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface EventDto {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export interface EventInput {
  code: unknown;
  name: unknown;
  venue: unknown;
  category: unknown;
  dateTime: unknown;
  price: unknown;
  seatsAvailable?: unknown;
}

export interface SearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: string;
}

export interface BookingDto {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  /** Present when listing a user's bookings. */
  event?: Pick<EventDto, 'id' | 'code' | 'name' | 'venue' | 'category' | 'dateTime'>;
  cancellable?: boolean;
}

export interface AuthUser {
  id: number;
  role: Role;
}
