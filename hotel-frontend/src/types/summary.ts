import type { DateOnly, ID } from './common';
import type { PaymentMethod } from './billing';

// Aggregates behind the stat cards on each list page. They're computed
// server-side so a page doesn't need the whole collection to show a total.

export interface NavBadges {
  openWorkOrders: number;
  pendingLeaves: number;
  lowStock: number;
  channelErrors: number;
}

export interface PropertyHighlights {
  rooms: number;
  employees: number;
  connectedChannels: number;
}

export interface ExpenseSummary {
  total: number;
  paid: number;
  pendingCount: number;
  pendingAmount: number;
  byCategory: { name: string; amount: number }[];
}

export interface JournalSummary {
  total: number;
  drafts: number;
  unbalanced: number;
  postedCount: number;
  postedAmount: number;
}

export interface FolioSummary {
  openCount: number;
  openBalance: number;
  cityLedger: number;
  highBalanceCount: number;
}

export interface InvoiceSummary {
  issuedCount: number;
  issuedAmount: number;
  outstanding: number;
  overdueCount: number;
  rejectedCount: number;
}

export interface PaymentSummary {
  count: number;
  total: number;
  cash: number;
  card: number;
  byMethod: Partial<Record<PaymentMethod, number>>;
}

export interface CompanySummary {
  total: number;
  agencies: number;
  avgCommission: number;
  receivables: number;
}

export interface GuestSummary {
  total: number;
  vip: number;
  blacklisted: number;
  marketingConsent: number;
}

export interface EmployeeSummary {
  active: number;
  onLeave: number;
  seasonal: number;
  monthlyGross: number;
}

export interface LeaveSummary {
  pending: number;
  approved: number;
  upcoming: number;
  approvedDays: number;
}

export interface DevelopmentSummary {
  reviewCount: number;
  averageScore: number;
  topPerformers: number;
  trainingCount: number;
  completedTrainings: number;
  expiredTrainings: number;
}

export interface MaintenanceSummary {
  workOrderCount: number;
  assetCount: number;
  open: number;
  critical: number;
  blocking: number;
  assetsDue: number;
}

export interface PosSummary {
  orderCount: number;
  productCount: number;
  revenue: number;
  averageCheck: number;
  chargedToRoom: number;
  openChecks: number;
  revenueByOutlet: Record<ID, number>;
}

export interface InventorySummary {
  itemCount: number;
  movementCount: number;
  purchaseOrderCount: number;
  supplierCount: number;
  lowStock: number;
  totalValue: number;
  openOrders: number;
  expiringSoon: number;
  byWarehouse: Record<ID, { itemCount: number; value: number }>;
}

export type SearchHitType = 'reservation' | 'guest' | 'room' | 'employee';

export interface SearchHit {
  type: SearchHitType;
  id: ID;
  title: string;
  /** Raw data for the second line; the UI formats it per type. */
  meta: { checkIn?: DateOnly; checkOut?: DateOnly; email?: string; roomType?: string; position?: string };
}
