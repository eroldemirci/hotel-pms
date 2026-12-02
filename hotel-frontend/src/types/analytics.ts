import type { DateOnly, DateTime, ID } from './common';

/**
 * Occupancy, ADR (room revenue / rooms sold) and RevPAR (room revenue / rooms
 * available). TRevPAR uses total revenue, GOPPAR gross operating profit.
 */
export interface KpiSnapshot {
  date: DateOnly;
  roomsAvailable: number;
  roomsSold: number;
  roomsOutOfOrder: number;
  occupancyRate: number;
  adr: number;
  revpar: number;
  trevpar: number;
  roomRevenue: number;
  fbRevenue: number;
  otherRevenue: number;
  totalRevenue: number;
  arrivals: number;
  departures: number;
  stayovers: number;
  inHouseGuests: number;
  noShows: number;
  cancellations: number;
  averageLengthOfStay: number;
}

export interface KpiComparison {
  /** dashboard:kpi.<key> */
  key: string;
  value: number;
  previousValue: number;
  changePercent: number;
  format: 'currency' | 'percent' | 'number' | 'decimal';
  trend: 'up' | 'down' | 'flat';
  higherIsBetter: boolean;
}

export interface TimeSeriesPoint {
  date: DateOnly;
  [metric: string]: number | string;
}

export interface SegmentBreakdown {
  key: string;
  roomNights: number;
  revenue: number;
  adr: number;
  share: number;
}

/** Booking pace: on-the-books for future dates vs. the same point last year. */
export interface PaceRow {
  date: DateOnly;
  onTheBooksRooms: number;
  onTheBooksRevenue: number;
  lastYearRooms: number;
  lastYearRevenue: number;
  forecastRooms: number;
  budgetRooms: number;
  pickupLast7Days: number;
}

export interface ForecastRow {
  date: DateOnly;
  roomsAvailable: number;
  forecastRoomsSold: number;
  forecastOccupancy: number;
  forecastAdr: number;
  forecastRevenue: number;
  confirmedRooms: number;
  groupBlockRooms: number;
}

export interface ChannelPerformance {
  channel: string;
  reservations: number;
  roomNights: number;
  grossRevenue: number;
  commission: number;
  netRevenue: number;
  adr: number;
  cancellationRate: number;
  /** Net ADR after commission. */
  netAdr: number;
}

export interface GuestSatisfaction {
  source: string;
  score: number;
  maxScore: number;
  reviewCount: number;
  change: number;
  categories: { name: string; score: number }[];
}

export interface DashboardAlert {
  id: ID;
  severity: 'info' | 'warning' | 'critical';
  /** dashboard:alerts.<code>.{title,description,action} */
  code: string;
  /** Interpolated into the title, e.g. "3 arrivals without a room". */
  count: number;
  moduleKey: string;
  createdAt: DateTime;
  actionHref?: string;
}

export interface ReportDefinition {
  /** reports:catalog.<key>.{name,description} */
  key: string;
  category: 'front_office' | 'revenue' | 'housekeeping' | 'finance' | 'hr' | 'inventory';
  permission: string;
  parameters: { key: string; type: 'date' | 'date_range' | 'select' | 'text' }[];
  formats: ('pdf' | 'xlsx' | 'csv')[];
}

export interface SalesChannel {
  id: ID;
  code: string;
  name: string;
  type: 'ota' | 'gds' | 'direct' | 'metasearch' | 'wholesaler';
  logoUrl?: string;
  isConnected: boolean;
  commissionRate: number;
  lastSyncAt?: DateTime;
  syncStatus: 'ok' | 'pending' | 'error' | 'disabled';
  syncError?: string;
  mappedRoomTypes: number;
  totalRoomTypes: number;
  monthlyReservations: number;
  monthlyRevenue: number;
}

export interface ChannelSyncLog {
  id: ID;
  channelId: ID;
  channelName: string;
  at: DateTime;
  direction: 'push' | 'pull';
  type: 'rates' | 'availability' | 'reservations' | 'restrictions';
  status: 'success' | 'partial' | 'failed';
  affectedDates: number;
  message: string;
}

export interface AppNotification {
  id: ID;
  type: 'reservation' | 'housekeeping' | 'maintenance' | 'billing' | 'hr' | 'system';
  title: string;
  body: string;
  createdAt: DateTime;
  read: boolean;
  href?: string;
}
