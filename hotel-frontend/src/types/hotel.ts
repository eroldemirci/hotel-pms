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
  checkInTime: string;  // "14:00"
  checkOutTime: string; // "12:00"
  totalRooms: number;
  phone: string;
  email: string;
  /** Gece sonu (night audit) calistirilma saati. */
  nightAuditTime: string;
  /** Sistemin uzerinde calistigi otel gunu — night audit ile ilerler. */
  businessDate: DateOnly;
}

export const BED_TYPES = ['single', 'double', 'queen', 'king', 'twin', 'sofa'] as const;
export type BedType = (typeof BED_TYPES)[number];

export interface RoomType extends AuditFields {
  id: ID;
  code: string;          // STD, DLX, SUP, SUIT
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
  /** Bu tipteki toplam oda sayisi — envanter hesabinin temeli. */
  roomCount: number;
  basePrice: number;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

export const ROOM_STATUSES = ['vacant_clean', 'vacant_dirty', 'occupied_clean', 'occupied_dirty', 'inspected', 'out_of_order', 'out_of_service'] as const;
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
  /** Su an odada konaklayan rezervasyon (varsa). */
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
/** RO: Sadece oda · BB: Kahvalti · HB: Yarim pansiyon · FB: Tam pansiyon · AI: Her sey dahil · UAI: Ultra her sey dahil */
export type BoardType = (typeof BOARD_TYPES)[number];

export interface RatePlan extends AuditFields {
  id: ID;
  code: string;
  name: string;
  description: string;
  boardType: BoardType;
  /** Yuzde olarak baz fiyata uygulanan fark. Negatif deger indirim demek. */
  adjustmentPercent: number;
  minStay: number;
  maxStay?: number;
  /** Rezervasyon ile giris arasinda olmasi gereken minimum gun. */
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
  /** Girisden kac saat once ucretsiz iptal edilebilir. */
  freeCancellationHours: number;
  /** Sure gectikten sonra kesilecek ceza. */
  penaltyType: 'none' | 'first_night' | 'percent' | 'full';
  penaltyValue: number;
  isActive: boolean;
}

/** Tarih bazli fiyat ve envanter kaydi — takvim ekranini besleyen temel birim. */
export interface RateCalendarDay {
  date: DateOnly;
  roomTypeId: ID;
  ratePlanId: ID;
  price: number;
  /** Satisa acik oda sayisi. */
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
