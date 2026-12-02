import type { DateOnly, DateTime, ID } from './common';

/**
 * Otelciligin uc temel gostergesi:
 * - Occupancy: doluluk orani
 * - ADR (Average Daily Rate): satilan oda basina ortalama oda geliri
 * - RevPAR (Revenue Per Available Room): mevcut oda basina oda geliri
 * Ek olarak TRevPAR tum gelirleri, GOPPAR ise brut isletme karini oda basina olcer.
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
  /** Ceviri anahtari: dashboard:kpi.<key> */
  key: string;
  value: number;
  previousValue: number;
  changePercent: number;
  format: 'currency' | 'percent' | 'number' | 'decimal';
  trend: 'up' | 'down' | 'flat';
  /** Bu gosterge icin artis iyi mi kotu mu. Iptal oraninda artis kotudur. */
  higherIsBetter: boolean;
}

export interface TimeSeriesPoint {
  date: DateOnly;
  [metric: string]: number | string;
}

export interface SegmentBreakdown {
  /** bookingSource enum kodu; metin ceviri katmanindan gelir. */
  key: string;
  roomNights: number;
  revenue: number;
  adr: number;
  share: number;
}

/** Pace raporu: gelecek tarihler icin bugune kadar toplanan rezervasyon hizini olcer. */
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
  /** Kanalin net getirisi: komisyon sonrasi oda basina gelir. */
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
  /** Ceviri anahtari: dashboard:alerts.<code>.{title,description,action} */
  code: string;
  /** Baslik icinde kullanilan sayi (ornek: "3 girise oda atanmadi"). */
  count: number;
  /** nav namespace'indeki modul adi anahtari. */
  moduleKey: string;
  createdAt: DateTime;
  actionHref?: string;
}

export interface ReportDefinition {
  /** Ceviri anahtari: reports:catalog.<key>.{name,description} */
  key: string;
  category: 'front_office' | 'revenue' | 'housekeeping' | 'finance' | 'hr' | 'inventory';
  /** Bu raporu gorebilmek icin gereken izin. */
  permission: string;
  parameters: { key: string; type: 'date' | 'date_range' | 'select' | 'text' }[];
  formats: ('pdf' | 'xlsx' | 'csv')[];
}

/* ==========================================================================
   Kanal yonetimi (Channel Manager)
   ========================================================================== */

export interface SalesChannel {
  id: ID;
  code: string;
  name: string;
  type: 'ota' | 'gds' | 'direct' | 'metasearch' | 'wholesaler';
  logoUrl?: string;
  isConnected: boolean;
  commissionRate: number;
  /** Fiyat ve musaitlik gonderiminin son durumu. */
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

/* ==========================================================================
   Bildirimler
   ========================================================================== */

export interface AppNotification {
  id: ID;
  type: 'reservation' | 'housekeeping' | 'maintenance' | 'billing' | 'hr' | 'system';
  title: string;
  body: string;
  createdAt: DateTime;
  read: boolean;
  href?: string;
}
