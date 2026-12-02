import type { AuditFields, Currency, DateOnly, DateTime, ID } from './common';

export const FOLIO_ITEM_CATEGORIES = [
  'room', 'tax', 'city_tax', 'food_beverage', 'minibar', 'spa', 'laundry',
  'telephone', 'transfer', 'extra_bed', 'late_checkout', 'discount', 'payment', 'refund', 'other',
] as const;
export type FolioItemCategory = (typeof FOLIO_ITEM_CATEGORIES)[number];

export interface FolioItem {
  id: ID;
  folioId: ID;
  date: DateOnly;
  postedAt: DateTime;
  category: FolioItemCategory;
  description: string;
  quantity: number;
  unitPrice: number;
  /** KDV orani yuzde olarak. Konaklama 10, yiyecek icecek 10, bazi hizmetler 20. */
  taxRate: number;
  taxAmount: number;
  total: number;
  /** Harcamanin kaynagi: POS fisi, oda ucreti veya manuel girdi. */
  sourceType: 'room_charge' | 'pos' | 'manual' | 'payment' | 'adjustment';
  sourceId?: ID;
  roomNumber?: string;
  postedBy: string;
  voided: boolean;
  voidReason?: string;
}

export const FOLIO_STATUSES = ['open', 'closed', 'transferred'] as const;
export type FolioStatus = (typeof FOLIO_STATUSES)[number];

export interface Folio extends AuditFields {
  id: ID;
  code: string;
  reservationId?: ID;
  reservationCode?: string;
  guestId?: ID;
  guestName: string;
  companyId?: ID;
  roomNumber?: string;
  status: FolioStatus;
  currency: Currency;
  items: FolioItem[];
  chargesTotal: number;
  taxTotal: number;
  paymentsTotal: number;
  balance: number;
  /** Acenteye veya firmaya devredilen, sonradan tahsil edilecek tutar. */
  cityLedgerAmount: number;
  closedAt?: DateTime;
}

export const PAYMENT_METHODS = [
  'cash', 'credit_card', 'debit_card', 'bank_transfer',
  'online', 'city_ledger', 'voucher', 'gift_card',
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface Payment extends AuditFields {
  id: ID;
  code: string;
  folioId?: ID;
  reservationId?: ID;
  invoiceId?: ID;
  guestName: string;
  method: PaymentMethod;
  amount: number;
  currency: Currency;
  /** Doviz odemelerinde kullanilan kur. */
  exchangeRate: number;
  amountInBaseCurrency: number;
  receivedAt: DateTime;
  cardLast4?: string;
  cardBrand?: string;
  installments?: number;
  transactionRef?: string;
  cashierShiftId?: ID;
  receivedBy: string;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  refundedAmount?: number;
  note?: string;
}

export const INVOICE_STATUSES = ['draft', 'issued', 'paid', 'partially_paid', 'overdue', 'cancelled'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export interface Invoice extends AuditFields {
  id: ID;
  /** Resmi fatura numarasi, e-Fatura veya e-Arsiv entegrasyonuyla eslesir. */
  number: string;
  type: 'e_invoice' | 'e_archive' | 'proforma';
  folioIds: ID[];
  reservationCode?: string;
  billTo: {
    name: string;
    taxOffice?: string;
    taxNumber?: string;
    address: string;
    email: string;
  };
  issueDate: DateOnly;
  dueDate: DateOnly;
  lines: {
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
    taxAmount: number;
    total: number;
  }[];
  subtotal: number;
  taxTotal: number;
  grandTotal: number;
  paidAmount: number;
  balance: number;
  currency: Currency;
  status: InvoiceStatus;
  /** Gelir Idaresine gonderim durumu. */
  eInvoiceUuid?: string;
  eInvoiceStatus?: 'not_sent' | 'sent' | 'accepted' | 'rejected';
  note?: string;
}

export interface CashierShift extends AuditFields {
  id: ID;
  userId: ID;
  userName: string;
  openedAt: DateTime;
  closedAt?: DateTime;
  openingFloat: number;
  expectedCash: number;
  countedCash?: number;
  /** Sayim farki: kasa acigi veya fazlasi. */
  variance?: number;
  totalsByMethod: Record<string, number>;
  status: 'open' | 'closed';
  note?: string;
}

/** Gece denetimi gunu kapatir, oda ucretlerini isler ve is gununu ilerletir. */
export interface NightAuditRun {
  id: ID;
  businessDate: DateOnly;
  startedAt: DateTime;
  completedAt?: DateTime;
  status: 'pending' | 'running' | 'completed' | 'failed';
  steps: {
    /** Ceviri anahtari: frontdesk:nightAudit.steps.<key> */
    key: string;
    status: 'pending' | 'running' | 'done' | 'warning' | 'failed';
    /** Ceviri anahtari: frontdesk:nightAudit.messages.<messageKey> */
    messageKey?: string;
    /** Mesaj icinde kullanilan sayi. */
    count?: number;
  }[];
  postedRoomCharges: number;
  postedAmount: number;
  noShowsMarked: number;
  runBy: string;
}
