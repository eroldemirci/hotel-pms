import type { AuditFields, DateOnly, DateTime, ID } from './common';
import type { BoardType } from './hotel';

export const RESERVATION_STATUSES = [
  'inquiry',
  'option',
  'confirmed',
  'checked_in',
  'checked_out',
  'cancelled',
  'no_show',
  'waitlist',
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const BOOKING_SOURCES = [
  'direct',
  'phone',
  'walk_in',
  'website',
  'booking_com',
  'expedia',
  'airbnb',
  'agency',
  'corporate',
  'tour_operator',
] as const;
export type BookingSource = (typeof BOOKING_SOURCES)[number];

export const PAYMENT_TYPES = ['prepaid', 'pay_at_hotel', 'city_ledger', 'deposit'] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];

/** One room within a reservation. Group bookings have several. */
export interface RoomStay {
  id: ID;
  reservationId: ID;
  roomTypeId: ID;
  roomTypeName: string;
  /** Usually unassigned until check-in. */
  roomId?: ID;
  roomNumber?: string;
  ratePlanId: ID;
  ratePlanName: string;
  boardType: BoardType;
  checkIn: DateOnly;
  checkOut: DateOnly;
  nights: number;
  adults: number;
  children: number;
  childAges: number[];
  /** Nightly breakdown, so a mid-stay rate change stays traceable. */
  nightlyRates: { date: DateOnly; price: number }[];
  roomTotal: number;
  primaryGuestId: ID;
  primaryGuestName: string;
  additionalGuestIds: ID[];
  status: ReservationStatus;
  checkedInAt?: DateTime;
  checkedOutAt?: DateTime;
  notes?: string;
}

export interface Reservation extends AuditFields {
  id: ID;
  /** Human-facing number, e.g. RSV-2026-00123 */
  code: string;
  status: ReservationStatus;
  source: BookingSource;
  /** Booking reference on the OTA's side. */
  externalRef?: string;
  companyId?: ID;
  companyName?: string;
  primaryGuestId: ID;
  primaryGuest: {
    id: ID;
    fullName: string;
    email: string;
    phone: string;
    nationality: string;
    vip: boolean;
    loyaltyTier: string;
  };
  checkIn: DateOnly;
  checkOut: DateOnly;
  nights: number;
  adults: number;
  children: number;
  roomStays: RoomStay[];
  roomsTotal: number;
  extrasTotal: number;
  taxTotal: number;
  discountTotal: number;
  grandTotal: number;
  paidTotal: number;
  balance: number;
  currency: string;
  paymentType: PaymentType;
  /** Tokenized guarantee card. The PAN is never stored. */
  guaranteeCardToken?: string;
  cancellationPolicyId: ID;
  cancellationFee?: number;
  cancelledAt?: DateTime;
  cancellationReason?: string;
  specialRequests?: string;
  internalNotes?: string;
  arrivalTime?: string;
  folioId: ID;
  isGroup: boolean;
  groupId?: ID;
  groupName?: string;
}

/** One bar on the tape chart. */
export interface TapeChartBar {
  stayId: ID;
  reservationId: ID;
  reservationCode: string;
  roomId: ID;
  guestName: string;
  checkIn: DateOnly;
  checkOut: DateOnly;
  status: ReservationStatus;
  balance: number;
  vip: boolean;
  source: BookingSource;
}

export interface AvailabilityDay {
  date: DateOnly;
  roomTypeId: ID;
  totalRooms: number;
  outOfOrder: number;
  booked: number;
  available: number;
  occupancyRate: number;
  averageRate: number;
}

export interface ReservationSearchParams {
  status?: ReservationStatus[];
  source?: BookingSource[];
  dateField?: 'checkIn' | 'checkOut' | 'createdAt' | 'stay';
  dateFrom?: DateOnly;
  dateTo?: DateOnly;
  roomTypeId?: ID;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateReservationPayload {
  guest: {
    id?: ID;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    nationality: string;
  };
  companyId?: ID;
  source: BookingSource;
  paymentType: PaymentType;
  specialRequests?: string;
  stays: {
    roomTypeId: ID;
    ratePlanId: ID;
    checkIn: DateOnly;
    checkOut: DateOnly;
    adults: number;
    children: number;
    childAges?: number[];
    roomId?: ID;
  }[];
}
