import type {
  DashboardAlert, ForecastRow, KpiComparison, KpiSnapshot, PaceRow,
  SegmentBreakdown, TimeSeriesPoint,
} from '@/types';
import { dayIso } from '../mock/context';
import { endpoints } from '../endpoints';
import { request } from '../http';
import { db } from '../mock/db';
import { mock } from './core';

const ACTIVE_STATUSES = ['confirmed', 'checked_in', 'checked_out', 'option'];
const round = (value: number) => Math.round(value * 100) / 100;

/** Belirli bir gun icin temel otel gostergelerini rezervasyonlardan hesaplar. */
export function computeKpi(date: string): KpiSnapshot {
  const outOfOrder = db.rooms.filter((room) => room.status === 'out_of_order').length;
  const roomsAvailable = db.rooms.length - outOfOrder;

  let roomsSold = 0;
  let roomRevenue = 0;
  let arrivals = 0;
  let departures = 0;
  let stayovers = 0;
  let guests = 0;
  let noShows = 0;
  let cancellations = 0;
  let nightsSum = 0;
  let staysCount = 0;

  db.reservations.forEach((reservation) => {
    const stay = reservation.roomStays[0];
    if (reservation.status === 'no_show' && reservation.checkIn === date) noShows += 1;
    if (reservation.status === 'cancelled' && reservation.checkIn === date) cancellations += 1;
    if (!ACTIVE_STATUSES.includes(reservation.status)) return;

    if (stay.checkIn === date) arrivals += 1;
    if (stay.checkOut === date) departures += 1;

    if (stay.checkIn <= date && stay.checkOut > date) {
      roomsSold += 1;
      guests += stay.adults + stay.children;
      nightsSum += stay.nights;
      staysCount += 1;
      if (stay.checkIn !== date) stayovers += 1;
      const rate = stay.nightlyRates.find((r) => r.date === date);
      roomRevenue += rate?.price ?? stay.roomTotal / Math.max(1, stay.nights);
    }
  });

  const fbRevenue = db.posOrders
    .filter((order) => order.status === 'closed' && order.openedAt.slice(0, 10) === date)
    .reduce((acc, order) => acc + order.subtotal, 0);
  const otherRevenue = round(roomRevenue * 0.06);

  const totalRevenue = roomRevenue + fbRevenue + otherRevenue;

  return {
    date,
    roomsAvailable,
    roomsSold,
    roomsOutOfOrder: outOfOrder,
    occupancyRate: roomsAvailable ? round((roomsSold / roomsAvailable) * 100) : 0,
    adr: roomsSold ? round(roomRevenue / roomsSold) : 0,
    revpar: roomsAvailable ? round(roomRevenue / roomsAvailable) : 0,
    trevpar: roomsAvailable ? round(totalRevenue / roomsAvailable) : 0,
    roomRevenue: round(roomRevenue),
    fbRevenue: round(fbRevenue),
    otherRevenue,
    totalRevenue: round(totalRevenue),
    arrivals,
    departures,
    stayovers,
    inHouseGuests: guests,
    noShows,
    cancellations,
    averageLengthOfStay: staysCount ? round(nightsSum / staysCount) : 0,
  };
}

function comparison(key: string, current: number, previous: number, format: KpiComparison['format'], higherIsBetter = true): KpiComparison {
  const change = previous === 0 ? 0 : round(((current - previous) / previous) * 100);
  return {
    key,
    value: current,
    previousValue: previous,
    changePercent: change,
    format,
    trend: change > 0.5 ? 'up' : change < -0.5 ? 'down' : 'flat',
    higherIsBetter,
  };
}

export const dashboardApi = {
  kpis: (date = dayIso(0)) =>
    request<{ today: KpiSnapshot; comparisons: KpiComparison[] }>(
      { method: 'GET', url: endpoints.dashboard.kpis, params: { date } },
      () =>
        mock(() => {
          const today = computeKpi(date);
          const lastWeek = computeKpi(dayIso(-7));
          return {
            today,
            comparisons: [
              comparison('occupancy', today.occupancyRate, lastWeek.occupancyRate, 'percent'),
              comparison('adr', today.adr, lastWeek.adr, 'currency'),
              comparison('revpar', today.revpar, lastWeek.revpar, 'currency'),
              comparison('totalRevenue', today.totalRevenue, lastWeek.totalRevenue, 'currency'),
              comparison('averageStay', today.averageLengthOfStay, lastWeek.averageLengthOfStay, 'decimal'),
              comparison('cancellations', today.cancellations, lastWeek.cancellations, 'number', false),
            ],
          };
        }, 300),
    ),

  series: (days = 30) =>
    request<TimeSeriesPoint[]>({ method: 'GET', url: endpoints.dashboard.revenueSeries, params: { days } }, () =>
      mock(() => {
        const points: TimeSeriesPoint[] = [];
        for (let offset = -days + 1; offset <= 0; offset += 1) {
          const kpi = computeKpi(dayIso(offset));
          points.push({
            date: kpi.date,
            odaGeliri: kpi.roomRevenue,
            yiyecekIcecek: kpi.fbRevenue,
            diger: kpi.otherRevenue,
            doluluk: kpi.occupancyRate,
            adr: kpi.adr,
            revpar: kpi.revpar,
          });
        }
        return points;
      }, 340),
    ),

  forecast: (days = 21) =>
    request<ForecastRow[]>({ method: 'GET', url: endpoints.reports.forecast, params: { days } }, () =>
      mock(() => {
        const rows: ForecastRow[] = [];
        for (let offset = 0; offset < days; offset += 1) {
          const date = dayIso(offset);
          const kpi = computeKpi(date);
          // Tahmin, mevcut rezervasyonlara tarihsel pickup oranindaki artis eklenerek olusur.
          const pickupFactor = 1 + Math.min(0.42, offset * 0.012);
          const forecastRooms = Math.min(kpi.roomsAvailable, Math.round(kpi.roomsSold * pickupFactor));
          rows.push({
            date,
            roomsAvailable: kpi.roomsAvailable,
            forecastRoomsSold: forecastRooms,
            forecastOccupancy: round((forecastRooms / kpi.roomsAvailable) * 100),
            forecastAdr: kpi.adr || round(3800 + offset * 12),
            forecastRevenue: round(forecastRooms * (kpi.adr || 3800)),
            confirmedRooms: kpi.roomsSold,
            groupBlockRooms: db.reservations.filter(
              (r) => r.isGroup && r.checkIn <= date && r.checkOut > date && ACTIVE_STATUSES.includes(r.status),
            ).length,
          });
        }
        return rows;
      }, 360),
    ),

  pace: (days = 30) =>
    request<PaceRow[]>({ method: 'GET', url: endpoints.reports.pace, params: { days } }, () =>
      mock(() => {
        const rows: PaceRow[] = [];
        for (let offset = 0; offset < days; offset += 1) {
          const date = dayIso(offset);
          const kpi = computeKpi(date);
          const lastYear = Math.round(kpi.roomsSold * (0.82 + ((offset % 7) * 0.03)));
          rows.push({
            date,
            onTheBooksRooms: kpi.roomsSold,
            onTheBooksRevenue: kpi.roomRevenue,
            lastYearRooms: lastYear,
            lastYearRevenue: round(lastYear * kpi.adr * 0.94),
            forecastRooms: Math.min(kpi.roomsAvailable, Math.round(kpi.roomsSold * 1.18)),
            budgetRooms: Math.round(kpi.roomsAvailable * 0.78),
            pickupLast7Days: Math.max(0, Math.round(kpi.roomsSold * 0.11)),
          });
        }
        return rows;
      }, 360),
    ),

  segments: (from = dayIso(-30), to = dayIso(0)) =>
    request<SegmentBreakdown[]>({ method: 'GET', url: endpoints.reports.segments, params: { from, to } }, () =>
      mock(() => {
        const buckets = new Map<string, { roomNights: number; revenue: number }>();
        db.reservations
          .filter((r) => ACTIVE_STATUSES.includes(r.status) && r.checkIn >= from && r.checkIn <= to)
          .forEach((reservation) => {
            const entry = buckets.get(reservation.source) ?? { roomNights: 0, revenue: 0 };
            entry.roomNights += reservation.nights;
            entry.revenue += reservation.roomsTotal;
            buckets.set(reservation.source, entry);
          });

        const totalRevenue = [...buckets.values()].reduce((acc, b) => acc + b.revenue, 0) || 1;
        return [...buckets.entries()]
          .map(([key, value]) => ({
            key,
            roomNights: value.roomNights,
            revenue: round(value.revenue),
            adr: round(value.revenue / Math.max(1, value.roomNights)),
            share: round((value.revenue / totalRevenue) * 100),
          }))
          .sort((a, b) => b.revenue - a.revenue);
      }, 320),
    ),

  alerts: () =>
    request<DashboardAlert[]>({ method: 'GET', url: endpoints.dashboard.alerts }, () =>
      mock(() => {
        const alerts: DashboardAlert[] = [];
        const now = new Date().toISOString();

        const unassignedArrivals = db.reservations.filter(
          (r) => r.status === 'confirmed' && r.checkIn === dayIso(0) && !r.roomStays[0].roomId,
        ).length;
        if (unassignedArrivals > 0) {
          alerts.push({
            id: 'alert-arrivals',
            severity: 'warning',
            code: 'unassignedArrivals',
            count: unassignedArrivals,
            moduleKey: 'sections.frontDesk',
            createdAt: now,
            actionHref: '/on-buro',
          });
        }

        const dirtyRooms = db.rooms.filter((r) => r.housekeepingStatus === 'dirty').length;
        if (dirtyRooms > 10) {
          alerts.push({
            id: 'alert-hk',
            severity: 'info',
            code: 'dirtyRooms',
            count: dirtyRooms,
            moduleKey: 'sections.housekeeping',
            createdAt: now,
            actionHref: '/kat-hizmetleri',
          });
        }

        const criticalWorkOrders = db.workOrders.filter(
          (wo) => wo.priority === 'critical' && !['resolved', 'closed'].includes(wo.status),
        ).length;
        if (criticalWorkOrders > 0) {
          alerts.push({
            id: 'alert-maintenance',
            severity: 'critical',
            code: 'criticalWorkOrders',
            count: criticalWorkOrders,
            moduleKey: 'sections.maintenance',
            createdAt: now,
            actionHref: '/teknik-servis',
          });
        }

        const highBalance = db.folios.filter((f) => f.status === 'open' && f.balance > 40_000).length;
        if (highBalance > 0) {
          alerts.push({
            id: 'alert-balance',
            severity: 'warning',
            code: 'highBalance',
            count: highBalance,
            moduleKey: 'sections.accounting',
            createdAt: now,
            actionHref: '/muhasebe/folyolar',
          });
        }

        const pendingLeaves = db.leaveRequests.filter((l) => l.status === 'pending').length;
        if (pendingLeaves > 0) {
          alerts.push({
            id: 'alert-leaves',
            severity: 'info',
            code: 'pendingLeaves',
            count: pendingLeaves,
            moduleKey: 'sections.hr',
            createdAt: now,
            actionHref: '/personel/izinler',
          });
        }

        const lowStock = db.inventoryItems.filter((item) => item.quantity < item.minQuantity).length;
        if (lowStock > 0) {
          alerts.push({
            id: 'alert-stock',
            severity: 'warning',
            code: 'lowStock',
            count: lowStock,
            moduleKey: 'sections.inventory',
            createdAt: now,
            actionHref: '/stok',
          });
        }

        const channelErrors = db.salesChannels.filter((c) => c.syncStatus === 'error').length;
        if (channelErrors > 0) {
          alerts.push({
            id: 'alert-channel',
            severity: 'critical',
            code: 'channelErrors',
            count: channelErrors,
            moduleKey: 'sections.channels',
            createdAt: now,
            actionHref: '/kanallar',
          });
        }

        return alerts;
      }, 260),
    ),
};
