/** Tum kayitlarda kullanilan teknik kimlik. Backend tarafinda UUID v4 bekleniyor. */
export type ID = string;

/** ISO-8601 tarih (YYYY-MM-DD) — saat bilgisi tasimaz. */
export type DateOnly = string;

/** ISO-8601 tarih-saat (UTC). */
export type DateTime = string;

/** Para birimi kodlari (ISO 4217). */
export const CURRENCIES = ['TRY', 'EUR', 'USD', 'GBP'] as const;
export type Currency = (typeof CURRENCIES)[number];

/**
 * Parasal deger. Kurus/cent cinsinden tam sayi TUTULMAZ; frontend'de okunabilirlik
 * icin ondalik sayi kullanilir, backend'de DECIMAL(12,2) karsiligi vardir.
 */
export interface Money {
  amount: number;
  currency: Currency;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  [key: string]: unknown;
}

export interface AuditFields {
  createdAt: DateTime;
  updatedAt: DateTime;
  createdBy?: ID;
  updatedBy?: ID;
}

export interface SelectOption<T = string> {
  value: T;
  label: string;
}

export interface ApiError {
  status: number;
  code: string;
  message: string;
  details?: Record<string, string[]>;
}
