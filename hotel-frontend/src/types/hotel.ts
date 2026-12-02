import type { AuditFields, Currency, DateOnly, ID } from './common';

export interface Property extends AuditFields {
  id: ID;
  name: string;
  legalName: string;
  starRating: 1 | 2 | 3 | 4 | 5;
  address: string;
  city: string;
  country: string;
  timezone: string;
  currency: Currency;
  taxNumber: string;
  checkInTime: string;
  checkOutTime: string;
  totalRooms: number;
  phone: string;
  email: string;
  nightAuditTime: string;
  /** Hotel business date. Only night audit moves it forward. */
  businessDate: DateOnly;
}

export const BED_TYPES = ['single', 'double', 'queen', 'king', 'twin', 'sofa'] as const;
export type BedType = (typeof BED_TYPES)[number];

export interface RoomType extends AuditFields {
  id: ID;
  code: string;
  name: string;
  description: string;
  baseOccupancy: number;
  maxOccupancy: number;
  maxAdults: number;
  maxChildren: number;
  sizeSqm: number;
  bedType: BedType;
  bedCount: number;
  amenities: string[];
  roomCount: number;
  basePrice: number;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

export const ROOM_STATUSES = [
  'vacant_clean',
  'vacant_dirty',
  'occupied_clean',
  'occupied_dirty',
  'inspected',
  'out_of_order',
  'out_of_service',
] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export const HOUSEKEEPING_STATUSES = ['clean', 'dirty', 'inspected', 'pickup'] as const;
export type HousekeepingStatus = (typeof HOUSEKEEPING_STATUSES)[number];

export interface Room extends AuditFields {
  id: ID;
  number: string;
  floor: number;
  block: string;
  roomTypeId: ID;
  roomTypeName: string;
  status: RoomStatus;
  housekeepingStatus: HousekeepingStatus;
  currentStayId?: ID;
  currentGuestName?: string;
  departureDate?: DateOnly;
  view: 'sea' | 'garden' | 'city' | 'pool' | 'inner';
  isSmoking: boolean;
  isAccessible: boolean;
  connectingRoomIds: ID[];
  notes?: string;
  lastCleanedAt?: string;
  outOfOrderUntil?: DateOnly;
  outOfOrderReason?: string;
  isActive: boolean;
}

export const BOARD_TYPES = ['RO', 'BB', 'HB', 'FB', 'AI', 'UAI'] as const;
/** RO room only, BB bed & breakfast, HB half board, FB full board, AI all inclusive, UAI ultra all inclusive */
export type BoardType = (typeof BOARD_TYPES)[number];

export interface RatePlan extends AuditFields {
  id: ID;
  code: string;
  name: string;
  description: string;
  boardType: BoardType;
  /** Percent adjustment on the base rate; negative is a discount. */
  adjustmentPercent: number;
  minStay: number;
  maxStay?: number;
  /** Minimum days between booking and arrival. */
  advanceBookingDays: number;
  cancellationPolicyId: ID;
  isRefundable: boolean;
  channels: string[];
  isActive: boolean;
}

export interface CancellationPolicy extends AuditFields {
  id: ID;
  name: string;
  description: string;
  /** Free cancellation up to this many hours before arrival. */
  freeCancellationHours: number;
  penaltyType: 'none' | 'first_night' | 'percent' | 'full';
  penaltyValue: number;
  isActive: boolean;
}

/** One cell of the rate calendar. */
export interface RateCalendarDay {
  date: DateOnly;
  roomTypeId: ID;
  ratePlanId: ID;
  price: number;
  allotment: number;
  booked: number;
  minStay: number;
  closed: boolean;
  closedToArrival: boolean;
  closedToDeparture: boolean;
}

export interface Season extends AuditFields {
  id: ID;
  name: string;
  startDate: DateOnly;
  endDate: DateOnly;
  color: string;
  priceMultiplier: number;
}
