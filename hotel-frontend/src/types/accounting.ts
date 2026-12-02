import type { AuditFields, Currency, DateOnly, DateTime, ID } from './common';

export const ACCOUNT_TYPES = ['asset', 'liability', 'equity', 'revenue', 'expense'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

/** Tek duzen hesap planina uyumlu hesap kaydi. */
export interface Account extends AuditFields {
  id: ID;
  code: string;
  name: string;
  type: AccountType;
  parentId?: ID;
  level: number;
  /** Bu hesaba dogrudan fis kesilebilir mi, yoksa sadece gruplama amacli mi. */
  isPostable: boolean;
  currency: Currency;
  debitTotal: number;
  creditTotal: number;
  balance: number;
  isActive: boolean;
}

export interface JournalLine {
  id: ID;
  accountId: ID;
  accountCode: string;
  accountName: string;
  description: string;
  debit: number;
  credit: number;
  costCenterId?: ID;
  costCenterName?: string;
}

export interface JournalEntry extends AuditFields {
  id: ID;
  /** Yevmiye fis numarasi. */
  number: string;
  date: DateOnly;
  period: string;
  description: string;
  /** Fisin kaynagi: gece denetimi, tahsilat, satin alma veya elle girilmis. */
  sourceType: 'night_audit' | 'payment' | 'invoice' | 'purchase' | 'payroll' | 'manual' | 'expense';
  sourceId?: ID;
  lines: JournalLine[];
  debitTotal: number;
  creditTotal: number;
  /** Dengede olmayan fis muhasebelesemez. */
  isBalanced: boolean;
  status: 'draft' | 'posted' | 'reversed';
  postedAt?: DateTime;
  postedByName?: string;
  reversedByEntryId?: ID;
}

export interface CostCenter extends AuditFields {
  id: ID;
  code: string;
  name: string;
  departmentId?: ID;
  managerName?: string;
  budgetAmount: number;
  actualAmount: number;
  isActive: boolean;
}

export interface Expense extends AuditFields {
  id: ID;
  code: string;
  date: DateOnly;
  supplierId?: ID;
  supplierName?: string;
  categoryName: string;
  accountId: ID;
  costCenterId?: ID;
  costCenterName?: string;
  description: string;
  amount: number;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  currency: Currency;
  paymentMethod: string;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  invoiceNumber?: string;
  dueDate?: DateOnly;
  paidAt?: DateOnly;
  approvedByName?: string;
  attachmentUrl?: string;
}

export interface BankAccount extends AuditFields {
  id: ID;
  name: string;
  bankName: string;
  iban: string;
  currency: Currency;
  balance: number;
  accountId: ID;
  isActive: boolean;
}

/** Muhasebe donemi. Kapali donemde geriye donuk fis kesilemez. */
export interface AccountingPeriod {
  id: ID;
  year: number;
  month: number;
  label: string;
  status: 'open' | 'locked' | 'closed';
  closedAt?: DateTime;
  closedByName?: string;
  revenueTotal: number;
  expenseTotal: number;
  profit: number;
}

export interface TrialBalanceRow {
  accountId: ID;
  accountCode: string;
  accountName: string;
  type: AccountType;
  openingBalance: number;
  debit: number;
  credit: number;
  closingBalance: number;
}

/** Gelir tablosu satiri, departman kirilimli. */
export interface IncomeStatementRow {
  section: 'revenue' | 'cost_of_sales' | 'operating_expense' | 'other';
  /** Sabit departmanlar icin ceviri anahtari (accounting:departments.<key>). */
  departmentKey?: string;
  departmentName: string;
  /** Sabit satirlar icin ceviri anahtari (accounting:incomeLines.<key>). Dinamik kategorilerde bos kalir. */
  labelKey?: string;
  label: string;
  currentPeriod: number;
  previousPeriod: number;
  budget: number;
  variance: number;
  variancePercent: number;
}

export interface AgingBucketRow {
  partyId: ID;
  partyName: string;
  partyType: 'company' | 'guest' | 'supplier';
  current: number;
  days30: number;
  days60: number;
  days90: number;
  days90plus: number;
  total: number;
}
