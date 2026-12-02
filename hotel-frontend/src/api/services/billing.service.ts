import type { CashierShift, Folio, FolioItem, Invoice, Paginated, Payment, PaymentMethod } from '@/types';
import { makeId, matchesSearch, paginate } from '@/lib/utils';
import { endpoints } from '../endpoints';
import { request } from '../http';
import { db } from '../mock/db';
import { mock, inRange, sortBy } from './core';

const round = (value: number) => Math.round(value * 100) / 100;

function recalcFolio(folio: Folio) {
  const active = folio.items.filter((item) => !item.voided);
  folio.chargesTotal = round(
    active
      .filter((i) => i.category !== 'payment' && i.category !== 'refund')
      .reduce((acc, i) => acc + i.quantity * i.unitPrice, 0),
  );
  folio.taxTotal = round(active.reduce((acc, i) => acc + i.taxAmount, 0));
  folio.paymentsTotal = round(
    Math.abs(active.filter((i) => i.category === 'payment').reduce((acc, i) => acc + i.quantity * i.unitPrice, 0)),
  );
  folio.balance = round(folio.chargesTotal + folio.taxTotal - folio.paymentsTotal);
  folio.updatedAt = new Date().toISOString();
}

export const billingApi = {
  folios: (
    params: { search?: string; status?: string; onlyWithBalance?: boolean; page?: number; pageSize?: number } = {},
  ) =>
    request<Paginated<Folio>>({ method: 'GET', url: endpoints.billing.folios, params }, () =>
      mock(() => {
        const filtered = db.folios.filter((folio) => {
          if (params.status && folio.status !== params.status) return false;
          if (params.onlyWithBalance && folio.balance <= 0) return false;
          return matchesSearch([folio.code, folio.guestName, folio.roomNumber, folio.reservationCode], params.search);
        });
        return paginate(sortBy(filtered, 'balance', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),

  folio: (id: string) =>
    request<Folio>({ method: 'GET', url: endpoints.billing.folioDetail(id) }, () =>
      mock(() => {
        const folio = db.folios.find((f) => f.id === id);
        if (!folio) throw { status: 404, code: 'folio_not_found' };
        return folio;
      }, 200),
    ),

  postCharge: (
    folioId: string,
    payload: {
      category: FolioItem['category'];
      description: string;
      quantity: number;
      unitPrice: number;
      taxRate: number;
    },
  ) =>
    request<Folio>({ method: 'POST', url: endpoints.billing.postCharge(folioId), data: payload }, () =>
      mock(() => {
        const folio = db.folios.find((f) => f.id === folioId)!;
        const now = new Date().toISOString();
        const base = round(payload.quantity * payload.unitPrice);
        const taxAmount = round(base * (payload.taxRate / 100));
        folio.items.push({
          id: makeId('fi', Date.now()),
          folioId,
          date: now.slice(0, 10),
          postedAt: now,
          category: payload.category,
          description: payload.description,
          quantity: payload.quantity,
          unitPrice: payload.unitPrice,
          taxRate: payload.taxRate,
          taxAmount,
          total: round(base + taxAmount),
          sourceType: 'manual',
          roomNumber: folio.roomNumber,
          postedBy: db.demoUser.fullName,
          voided: false,
        });
        recalcFolio(folio);
        return folio;
      }, 380),
    ),

  voidItem: (folioId: string, itemId: string, reason: string) =>
    request<Folio>({ method: 'POST', url: endpoints.billing.voidItem(folioId, itemId), data: { reason } }, () =>
      mock(() => {
        const folio = db.folios.find((f) => f.id === folioId)!;
        const item = folio.items.find((i) => i.id === itemId)!;
        item.voided = true;
        item.voidReason = reason;
        recalcFolio(folio);
        return folio;
      }, 320),
    ),

  addPayment: (folioId: string, payload: { method: PaymentMethod; amount: number; note?: string }) =>
    request<Folio>({ method: 'POST', url: endpoints.billing.payments, data: { folioId, ...payload } }, () =>
      mock(() => {
        const folio = db.folios.find((f) => f.id === folioId)!;
        const now = new Date().toISOString();
        db.payments.unshift({
          id: makeId('pay', db.payments.length + 1),
          code: `THS-${String(db.payments.length + 1).padStart(6, '0')}`,
          folioId,
          reservationId: folio.reservationId,
          guestName: folio.guestName,
          method: payload.method,
          amount: payload.amount,
          currency: 'TRY',
          exchangeRate: 1,
          amountInBaseCurrency: payload.amount,
          receivedAt: now,
          receivedBy: db.demoUser.fullName,
          status: 'completed',
          note: payload.note,
          createdAt: now,
          updatedAt: now,
        });
        folio.items.push({
          id: makeId('fi', Date.now()),
          folioId,
          date: now.slice(0, 10),
          postedAt: now,
          category: 'payment',
          description: 'Alinan odeme',
          quantity: 1,
          unitPrice: -payload.amount,
          taxRate: 0,
          taxAmount: 0,
          total: -payload.amount,
          sourceType: 'payment',
          roomNumber: folio.roomNumber,
          postedBy: db.demoUser.fullName,
          voided: false,
        });
        recalcFolio(folio);
        const reservation = db.reservations.find((r) => r.id === folio.reservationId);
        if (reservation) {
          reservation.paidTotal = folio.paymentsTotal;
          reservation.balance = folio.balance;
        }
        return folio;
      }, 480),
    ),

  payments: (
    params: { search?: string; method?: string; from?: string; to?: string; page?: number; pageSize?: number } = {},
  ) =>
    request<Paginated<Payment>>({ method: 'GET', url: endpoints.billing.payments, params }, () =>
      mock(() => {
        const filtered = db.payments.filter((payment) => {
          if (params.method && payment.method !== params.method) return false;
          if (!inRange(payment.receivedAt.slice(0, 10), params.from, params.to)) return false;
          return matchesSearch(
            [payment.code, payment.guestName, payment.transactionRef, payment.receivedBy],
            params.search,
          );
        });
        return paginate(sortBy(filtered, 'receivedAt', 'desc'), params.page, params.pageSize ?? 25);
      }),
    ),

  invoices: (params: { search?: string; status?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<Invoice>>({ method: 'GET', url: endpoints.billing.invoices, params }, () =>
      mock(() => {
        const filtered = db.invoices.filter((invoice) => {
          if (params.status && invoice.status !== params.status) return false;
          return matchesSearch(
            [invoice.number, invoice.billTo.name, invoice.reservationCode, invoice.billTo.taxNumber],
            params.search,
          );
        });
        return paginate(sortBy(filtered, 'issueDate', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),

  invoice: (id: string) =>
    request<Invoice>({ method: 'GET', url: endpoints.billing.invoiceDetail(id) }, () =>
      mock(() => db.invoices.find((i) => i.id === id)!, 200),
    ),

  issueInvoice: (id: string) =>
    request<Invoice>({ method: 'POST', url: endpoints.billing.issueInvoice(id) }, () =>
      mock(() => {
        const invoice = db.invoices.find((i) => i.id === id)!;
        invoice.status = 'issued';
        invoice.eInvoiceStatus = 'sent';
        invoice.updatedAt = new Date().toISOString();
        return invoice;
      }, 700),
    ),

  cashierShifts: () =>
    request<CashierShift[]>({ method: 'GET', url: endpoints.billing.cashierShifts }, () =>
      mock(() => sortBy(db.cashierShifts, 'openedAt', 'desc'), 200),
    ),

  closeShift: (id: string, countedCash: number) =>
    request<CashierShift>({ method: 'POST', url: endpoints.billing.closeShift(id), data: { countedCash } }, () =>
      mock(() => {
        const shift = db.cashierShifts.find((s) => s.id === id)!;
        shift.countedCash = countedCash;
        shift.variance = round(countedCash - shift.expectedCash);
        shift.closedAt = new Date().toISOString();
        shift.status = 'closed';
        return shift;
      }, 520),
    ),
};
