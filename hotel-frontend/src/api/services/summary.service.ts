import type {
  AppNotification,
  CompanySummary,
  DevelopmentSummary,
  EmployeeSummary,
  ExpenseSummary,
  FolioSummary,
  GuestSummary,
  InventorySummary,
  InvoiceSummary,
  JournalSummary,
  LeaveSummary,
  MaintenanceSummary,
  NavBadges,
  PaymentSummary,
  PosSummary,
  PropertyHighlights,
  SearchHit,
} from '@/types';
import { lower } from '@/lib/format';
import { dayIso } from '../mock/context';
import { endpoints } from '../endpoints';
import { request } from '../http';
import { db } from '../mock/db';
import { mock } from './core';

const sum = <T>(items: readonly T[], pick: (item: T) => number) => items.reduce((acc, item) => acc + pick(item), 0);
const count = <T>(items: readonly T[], test: (item: T) => boolean) => items.filter(test).length;

const OPEN_WORK_ORDER = ['open', 'assigned', 'in_progress'];
const DONE_WORK_ORDER = ['resolved', 'closed'];
const HIGH_FOLIO_BALANCE = 40_000;
const TOP_PERFORMER_SCORE = 4.2;

export const summaryApi = {
  navBadges: () =>
    request<NavBadges>({ method: 'GET', url: endpoints.summary.navBadges }, () =>
      mock(() => ({
        openWorkOrders: count(db.workOrders, (wo) => OPEN_WORK_ORDER.includes(wo.status)),
        pendingLeaves: count(db.leaveRequests, (leave) => leave.status === 'pending'),
        lowStock: count(db.inventoryItems, (item) => item.quantity < item.minQuantity),
        channelErrors: count(db.salesChannels, (channel) => channel.syncStatus === 'error'),
      })),
    ),

  highlights: () =>
    request<PropertyHighlights>({ method: 'GET', url: endpoints.summary.highlights }, () =>
      mock(() => ({
        rooms: db.rooms.length,
        employees: db.employees.length,
        connectedChannels: count(db.salesChannels, (channel) => channel.isConnected),
      })),
    ),

  expenses: () =>
    request<ExpenseSummary>({ method: 'GET', url: endpoints.summary.expenses }, () =>
      mock(() => {
        const pending = db.expenses.filter((expense) => expense.status === 'pending');
        const byCategory = new Map<string, number>();
        for (const expense of db.expenses) {
          byCategory.set(expense.categoryName, (byCategory.get(expense.categoryName) ?? 0) + expense.amount);
        }
        return {
          total: sum(db.expenses, (expense) => expense.grandTotal),
          paid: sum(
            db.expenses.filter((expense) => expense.status === 'paid'),
            (expense) => expense.grandTotal,
          ),
          pendingCount: pending.length,
          pendingAmount: sum(pending, (expense) => expense.grandTotal),
          byCategory: [...byCategory]
            .map(([name, amount]) => ({ name, amount }))
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 10),
        };
      }),
    ),

  journal: () =>
    request<JournalSummary>({ method: 'GET', url: endpoints.summary.journal }, () =>
      mock(() => {
        const posted = db.journalEntries.filter((entry) => entry.status === 'posted');
        return {
          total: db.journalEntries.length,
          drafts: count(db.journalEntries, (entry) => entry.status === 'draft'),
          unbalanced: count(db.journalEntries, (entry) => !entry.isBalanced),
          postedCount: posted.length,
          postedAmount: sum(posted, (entry) => entry.debitTotal),
        };
      }),
    ),

  folios: () =>
    request<FolioSummary>({ method: 'GET', url: endpoints.summary.folios }, () =>
      mock(() => {
        const open = db.folios.filter((folio) => folio.status === 'open');
        return {
          openCount: open.length,
          openBalance: sum(open, (folio) => folio.balance),
          cityLedger: sum(db.folios, (folio) => folio.cityLedgerAmount),
          highBalanceCount: count(open, (folio) => folio.balance > HIGH_FOLIO_BALANCE),
        };
      }),
    ),

  invoices: () =>
    request<InvoiceSummary>({ method: 'GET', url: endpoints.summary.invoices }, () =>
      mock(() => ({
        issuedCount: db.invoices.length,
        issuedAmount: sum(db.invoices, (invoice) => invoice.grandTotal),
        outstanding: sum(db.invoices, (invoice) => Math.max(0, invoice.balance)),
        overdueCount: count(db.invoices, (invoice) => invoice.status === 'overdue'),
        rejectedCount: count(db.invoices, (invoice) => invoice.eInvoiceStatus === 'rejected'),
      })),
    ),

  payments: (params: { from: string; to: string }) =>
    request<PaymentSummary>({ method: 'GET', url: endpoints.summary.payments, params }, () =>
      mock(() => {
        const inRange = db.payments.filter((payment) => {
          const date = payment.receivedAt.slice(0, 10);
          return date >= params.from && date <= params.to;
        });
        const byMethod: PaymentSummary['byMethod'] = {};
        for (const payment of inRange) byMethod[payment.method] = (byMethod[payment.method] ?? 0) + payment.amount;
        return {
          count: inRange.length,
          total: sum(inRange, (payment) => payment.amount),
          cash: byMethod.cash ?? 0,
          card: (byMethod.credit_card ?? 0) + (byMethod.debit_card ?? 0),
          byMethod,
        };
      }),
    ),

  companies: () =>
    request<CompanySummary>({ method: 'GET', url: endpoints.summary.companies }, () =>
      mock(() => {
        const commissioned = db.companies.filter((company) => company.commissionRate > 0);
        return {
          total: db.companies.length,
          agencies: count(db.companies, (company) => company.type !== 'corporate'),
          avgCommission: sum(commissioned, (company) => company.commissionRate) / Math.max(1, commissioned.length),
          receivables: sum(db.companies, (company) => company.currentBalance),
        };
      }),
    ),

  guests: () =>
    request<GuestSummary>({ method: 'GET', url: endpoints.summary.guests }, () =>
      mock(() => ({
        total: db.guests.length,
        vip: count(db.guests, (guest) => guest.vip),
        blacklisted: count(db.guests, (guest) => guest.blacklisted),
        marketingConsent: count(db.guests, (guest) => guest.marketingConsent),
      })),
    ),

  employees: () =>
    request<EmployeeSummary>({ method: 'GET', url: endpoints.summary.employees }, () =>
      mock(() => ({
        active: count(db.employees, (employee) => employee.status === 'active'),
        onLeave: count(db.employees, (employee) => employee.status === 'on_leave'),
        seasonal: count(db.employees, (employee) => employee.employmentType === 'seasonal'),
        monthlyGross: sum(
          db.employees.filter((employee) => employee.status !== 'terminated'),
          (employee) => employee.grossSalary,
        ),
      })),
    ),

  leaves: () =>
    request<LeaveSummary>({ method: 'GET', url: endpoints.summary.leaves }, () =>
      mock(() => {
        const approved = db.leaveRequests.filter((leave) => leave.status === 'approved');
        return {
          pending: count(db.leaveRequests, (leave) => leave.status === 'pending'),
          approved: approved.length,
          upcoming: count(approved, (leave) => leave.startDate >= dayIso(0)),
          approvedDays: sum(approved, (leave) => leave.days),
        };
      }),
    ),

  development: () =>
    request<DevelopmentSummary>({ method: 'GET', url: endpoints.summary.development }, () =>
      mock(() => ({
        reviewCount: db.performanceReviews.length,
        averageScore:
          sum(db.performanceReviews, (review) => review.overallScore) / Math.max(1, db.performanceReviews.length),
        topPerformers: count(db.performanceReviews, (review) => review.overallScore >= TOP_PERFORMER_SCORE),
        trainingCount: db.trainings.length,
        completedTrainings: count(db.trainings, (training) => training.status === 'completed'),
        expiredTrainings: count(db.trainings, (training) => training.status === 'expired'),
      })),
    ),

  maintenance: () =>
    request<MaintenanceSummary>({ method: 'GET', url: endpoints.summary.maintenance }, () =>
      mock(() => {
        const unresolved = db.workOrders.filter((order) => !DONE_WORK_ORDER.includes(order.status));
        return {
          workOrderCount: db.workOrders.length,
          assetCount: db.maintenanceAssets.length,
          open: count(db.workOrders, (order) => OPEN_WORK_ORDER.includes(order.status)),
          critical: count(unresolved, (order) => order.priority === 'critical'),
          blocking: count(unresolved, (order) => order.blocksRoom),
          assetsDue: count(db.maintenanceAssets, (asset) => asset.status === 'needs_service'),
        };
      }),
    ),

  pos: () =>
    request<PosSummary>({ method: 'GET', url: endpoints.summary.pos }, () =>
      mock(() => {
        const closed = db.posOrders.filter((order) => order.status === 'closed');
        const revenue = sum(closed, (order) => order.subtotal);
        const revenueByOutlet: Record<string, number> = {};
        for (const order of closed)
          revenueByOutlet[order.outletId] = (revenueByOutlet[order.outletId] ?? 0) + order.subtotal;
        return {
          orderCount: db.posOrders.length,
          productCount: db.posProducts.length,
          revenue,
          averageCheck: revenue / Math.max(1, closed.length),
          chargedToRoom: count(closed, (order) => Boolean(order.chargeToFolioId)),
          openChecks: count(db.posOrders, (order) => order.status === 'open'),
          revenueByOutlet,
        };
      }),
    ),

  inventory: () =>
    request<InventorySummary>({ method: 'GET', url: endpoints.summary.inventory }, () =>
      mock(() => {
        const expiryCutoff = dayIso(30);
        const byWarehouse: InventorySummary['byWarehouse'] = {};
        for (const item of db.inventoryItems) {
          const bucket = (byWarehouse[item.warehouseId] ??= { itemCount: 0, value: 0 });
          bucket.itemCount += 1;
          bucket.value += item.totalValue;
        }
        return {
          itemCount: db.inventoryItems.length,
          movementCount: db.stockMovements.length,
          purchaseOrderCount: db.purchaseOrders.length,
          supplierCount: db.suppliers.length,
          lowStock: count(db.inventoryItems, (item) => item.quantity < item.minQuantity),
          totalValue: sum(db.inventoryItems, (item) => item.totalValue),
          openOrders: count(db.purchaseOrders, (order) => ['sent', 'partially_received'].includes(order.status)),
          expiringSoon: count(db.inventoryItems, (item) => Boolean(item.expiryDate && item.expiryDate < expiryCutoff)),
          byWarehouse,
        };
      }),
    ),
};

const SEARCH_LIMIT = 5;

export const searchApi = {
  global: (term: string) =>
    request<SearchHit[]>({ method: 'GET', url: endpoints.search, params: { q: term } }, () =>
      mock(() => {
        const query = lower(term.trim());
        if (query.length < 2) return [];
        const matches = (text: string) => lower(text).includes(query);

        const reservations: SearchHit[] = db.reservations
          .filter((r) => matches(`${r.code} ${r.primaryGuest.fullName} ${r.roomStays[0]?.roomNumber ?? ''}`))
          .slice(0, SEARCH_LIMIT)
          .map((r) => ({
            type: 'reservation',
            id: r.id,
            title: `${r.code} · ${r.primaryGuest.fullName}`,
            meta: { checkIn: r.checkIn, checkOut: r.checkOut },
          }));
        const guests: SearchHit[] = db.guests
          .filter((g) => matches(`${g.fullName} ${g.email} ${g.phone}`))
          .slice(0, SEARCH_LIMIT)
          .map((g) => ({ type: 'guest', id: g.id, title: g.fullName, meta: { email: g.email } }));
        const rooms: SearchHit[] = db.rooms
          .filter((r) => matches(`${r.number} ${r.roomTypeName} ${r.currentGuestName ?? ''}`))
          .slice(0, SEARCH_LIMIT)
          .map((r) => ({ type: 'room', id: r.id, title: r.number, meta: { roomType: r.roomTypeName } }));
        const employees: SearchHit[] = db.employees
          .filter((e) => matches(`${e.fullName} ${e.code} ${e.positionTitle}`))
          .slice(0, SEARCH_LIMIT - 1)
          .map((e) => ({ type: 'employee', id: e.id, title: e.fullName, meta: { position: e.positionTitle } }));

        return [...reservations, ...guests, ...rooms, ...employees];
      }, 120),
    ),
};

export const notificationsApi = {
  list: () =>
    request<AppNotification[]>({ method: 'GET', url: endpoints.notifications.list }, () =>
      mock(() => db.notifications),
    ),
};
