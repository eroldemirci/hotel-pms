import type {
  Account,
  AccountingPeriod,
  AgingBucketRow,
  BankAccount,
  CostCenter,
  Expense,
  IncomeStatementRow,
  JournalEntry,
  Paginated,
  TrialBalanceRow,
} from '@/types';
import { matchesSearch, paginate } from '@/lib/utils';
import { endpoints } from '../endpoints';
import { request } from '../http';
import { db } from '../mock/db';
import { mock, inRange, sortBy } from './core';

const round = (value: number) => Math.round(value * 100) / 100;

export const accountingApi = {
  accounts: () =>
    request<Account[]>({ method: 'GET', url: endpoints.accounting.accounts }, () => mock(() => db.accounts, 180)),

  costCenters: () =>
    request<CostCenter[]>({ method: 'GET', url: endpoints.accounting.costCenters }, () =>
      mock(() => db.costCenters, 160),
    ),

  bankAccounts: () =>
    request<BankAccount[]>({ method: 'GET', url: endpoints.accounting.bankAccounts }, () =>
      mock(() => db.bankAccounts, 160),
    ),

  periods: () =>
    request<AccountingPeriod[]>({ method: 'GET', url: endpoints.accounting.periods }, () =>
      mock(() => db.accountingPeriods, 160),
    ),

  journalEntries: (
    params: { search?: string; status?: string; from?: string; to?: string; page?: number; pageSize?: number } = {},
  ) =>
    request<Paginated<JournalEntry>>({ method: 'GET', url: endpoints.accounting.journalEntries, params }, () =>
      mock(() => {
        const filtered = db.journalEntries.filter((entry) => {
          if (params.status && entry.status !== params.status) return false;
          if (!inRange(entry.date, params.from, params.to)) return false;
          return matchesSearch([entry.number, entry.description, entry.sourceType], params.search);
        });
        return paginate(sortBy(filtered, 'date', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),

  postEntry: (id: string) =>
    request<JournalEntry>({ method: 'POST', url: endpoints.accounting.postEntry(id) }, () =>
      mock(() => {
        const entry = db.journalEntries.find((e) => e.id === id)!;
        if (!entry.isBalanced) {
          throw { status: 422, code: 'entry_not_balanced' };
        }
        entry.status = 'posted';
        entry.postedAt = new Date().toISOString();
        entry.postedByName = db.demoUser.fullName;
        return entry;
      }, 420),
    ),

  expenses: (
    params: { search?: string; status?: string; from?: string; to?: string; page?: number; pageSize?: number } = {},
  ) =>
    request<Paginated<Expense>>({ method: 'GET', url: endpoints.accounting.expenses, params }, () =>
      mock(() => {
        const filtered = db.expenses.filter((expense) => {
          if (params.status && expense.status !== params.status) return false;
          if (!inRange(expense.date, params.from, params.to)) return false;
          return matchesSearch(
            [expense.code, expense.description, expense.supplierName, expense.categoryName],
            params.search,
          );
        });
        return paginate(sortBy(filtered, 'date', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),

  updateExpense: (id: string, payload: Partial<Expense>) =>
    request<Expense>({ method: 'PATCH', url: endpoints.accounting.expenseDetail(id), data: payload }, () =>
      mock(() => {
        const expense = db.expenses.find((e) => e.id === id)!;
        Object.assign(expense, payload, { updatedAt: new Date().toISOString() });
        return expense;
      }, 320),
    ),

  trialBalance: () =>
    request<TrialBalanceRow[]>({ method: 'GET', url: endpoints.accounting.trialBalance }, () =>
      mock(() =>
        db.accounts
          .filter((account) => account.isPostable)
          .map((account) => ({
            accountId: account.id,
            accountCode: account.code,
            accountName: account.name,
            type: account.type,
            openingBalance: round(account.balance * 0.35),
            debit: account.debitTotal,
            credit: account.creditTotal,
            closingBalance: account.balance,
          })),
      ),
    ),

  incomeStatement: () =>
    request<IncomeStatementRow[]>({ method: 'GET', url: endpoints.accounting.incomeStatement }, () =>
      mock(() => {
        const rows: IncomeStatementRow[] = [];
        const push = (
          section: IncomeStatementRow['section'],
          departmentKey: string,
          labelKey: string,
          current: number,
          previous: number,
          budget: number,
          rawLabel?: string,
        ) => {
          rows.push({
            section,
            departmentKey,
            departmentName: departmentKey,
            labelKey: rawLabel ? undefined : labelKey,
            label: rawLabel ?? labelKey,
            currentPeriod: round(current),
            previousPeriod: round(previous),
            budget: round(budget),
            variance: round(current - budget),
            variancePercent: budget ? round(((current - budget) / budget) * 100) : 0,
          });
        };

        const roomRevenue = db.reservations
          .filter((r) => ['checked_out', 'checked_in'].includes(r.status))
          .reduce((acc, r) => acc + r.roomsTotal, 0);
        const fbRevenue = db.posOrders
          .filter((o) => o.status === 'closed' && ['Akdeniz Restoran', 'Lobi Bar'].includes(o.outletName))
          .reduce((acc, o) => acc + o.subtotal, 0);
        const spaRevenue = db.posOrders
          .filter((o) => o.status === 'closed' && o.outletName === 'Mavi Spa')
          .reduce((acc, o) => acc + o.subtotal, 0);
        const minibarRevenue = db.posOrders
          .filter((o) => o.status === 'closed' && o.outletName === 'Minibar')
          .reduce((acc, o) => acc + o.subtotal, 0);

        push('revenue', 'frontOffice', 'roomRevenue', roomRevenue, roomRevenue * 0.88, roomRevenue * 0.94);
        push('revenue', 'foodBeverage', 'restaurantBarRevenue', fbRevenue, fbRevenue * 0.92, fbRevenue * 1.05);
        push('revenue', 'spaWellness', 'spaRevenue', spaRevenue, spaRevenue * 0.85, spaRevenue * 1.1);
        push('revenue', 'frontOffice', 'minibarRevenue', minibarRevenue, minibarRevenue * 0.95, minibarRevenue);

        push('cost_of_sales', 'foodBeverage', 'foodCost', fbRevenue * 0.31, fbRevenue * 0.33, fbRevenue * 0.3);
        push('cost_of_sales', 'foodBeverage', 'beverageCost', fbRevenue * 0.14, fbRevenue * 0.15, fbRevenue * 0.13);
        push('cost_of_sales', 'spaWellness', 'spaSupplyCost', spaRevenue * 0.18, spaRevenue * 0.2, spaRevenue * 0.17);

        const payroll = db.payrollRuns[db.payrollRuns.length - 2];
        push(
          'operating_expense',
          'allDepartments',
          'payrollCost',
          payroll.employerCostTotal,
          payroll.employerCostTotal * 0.96,
          payroll.employerCostTotal * 0.98,
        );

        const byCategory = new Map<string, number>();
        db.expenses.forEach((expense) => {
          byCategory.set(expense.categoryName, (byCategory.get(expense.categoryName) ?? 0) + expense.amount);
        });
        [...byCategory.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .forEach(([category, amount]) => {
            push('operating_expense', 'administration', '', amount, amount * 0.94, amount * 1.02, category);
          });

        const commission = db.salesChannels.reduce((acc, c) => acc + (c.monthlyRevenue * c.commissionRate) / 100, 0);
        push(
          'operating_expense',
          'salesMarketing',
          'channelCommissions',
          commission,
          commission * 0.9,
          commission * 0.95,
        );

        return rows;
      }, 420),
    ),

  aging: () =>
    request<AgingBucketRow[]>({ method: 'GET', url: endpoints.accounting.aging }, () =>
      mock(() => {
        const today = Date.now();
        const rows = new Map<string, AgingBucketRow>();

        db.invoices
          .filter((invoice) => invoice.balance > 0)
          .forEach((invoice) => {
            const key = invoice.billTo.name;
            const entry = rows.get(key) ?? {
              partyId: invoice.id,
              partyName: key,
              partyType: invoice.billTo.taxNumber ? 'company' : 'guest',
              current: 0,
              days30: 0,
              days60: 0,
              days90: 0,
              days90plus: 0,
              total: 0,
            };
            const overdueDays = Math.floor((today - Date.parse(invoice.dueDate)) / 86_400_000);
            if (overdueDays <= 0) entry.current += invoice.balance;
            else if (overdueDays <= 30) entry.days30 += invoice.balance;
            else if (overdueDays <= 60) entry.days60 += invoice.balance;
            else if (overdueDays <= 90) entry.days90 += invoice.balance;
            else entry.days90plus += invoice.balance;
            entry.total += invoice.balance;
            rows.set(key, entry);
          });

        db.suppliers
          .filter((supplier) => supplier.currentBalance > 0)
          .forEach((supplier) => {
            rows.set(`sup-${supplier.id}`, {
              partyId: supplier.id,
              partyName: supplier.name,
              partyType: 'supplier',
              current: supplier.currentBalance * 0.5,
              days30: supplier.currentBalance * 0.28,
              days60: supplier.currentBalance * 0.14,
              days90: supplier.currentBalance * 0.06,
              days90plus: supplier.currentBalance * 0.02,
              total: supplier.currentBalance,
            });
          });

        return [...rows.values()]
          .map((row) => ({
            ...row,
            current: round(row.current),
            days30: round(row.days30),
            days60: round(row.days60),
            days90: round(row.days90),
            days90plus: round(row.days90plus),
            total: round(row.total),
          }))
          .sort((a, b) => b.total - a.total);
      }, 400),
    ),
};
