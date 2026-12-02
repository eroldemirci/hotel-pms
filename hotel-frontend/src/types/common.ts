/** UUID v4 on the backend. */
export type ID = string;

/** YYYY-MM-DD, no time component. */
export type DateOnly = string;

/** ISO-8601 timestamp, UTC. */
export type DateTime = string;

export const CURRENCIES = ['TRY', 'EUR', 'USD', 'GBP'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Decimal amount, DECIMAL(12,2) on the backend. Not stored in minor units. */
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
