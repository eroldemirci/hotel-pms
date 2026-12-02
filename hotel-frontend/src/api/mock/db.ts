import type { RateCalendarDay } from '@/types';
import { day, dayIso, rng, seasonMultiplier } from './context';
import * as propertySeed from './seed.property';
import * as peopleSeed from './seed.people';
import * as bookingsSeed from './seed.bookings';
import * as operationsSeed from './seed.operations';
import * as financeSeed from './seed.finance';
import * as hrSeed from './seed.hr';
import * as miscSeed from './seed.misc';

/**
 * Fiyat ve musaitlik takvimi. Bugunden itibaren 120 gun icin,
 * her oda tipi ve her fiyat plani kombinasyonu uretilir.
 */
function buildRateCalendar(): RateCalendarDay[] {
  const list: RateCalendarDay[] = [];
  for (let offset = -7; offset <= 120; offset += 1) {
    const date = day(offset);
    const dateIso = dayIso(offset);
    propertySeed.roomTypes.forEach((roomType) => {
      const booked = bookingsSeed.reservations.filter(
        (reservation) =>
          reservation.roomStays[0].roomTypeId === roomType.id &&
          !['cancelled', 'no_show', 'waitlist', 'inquiry'].includes(reservation.status) &&
          reservation.checkIn <= dateIso &&
          reservation.checkOut > dateIso,
      ).length;

      propertySeed.ratePlans.forEach((ratePlan) => {
        const base = roomType.basePrice * seasonMultiplier(date) * (1 + ratePlan.adjustmentPercent / 100);
        list.push({
          date: dateIso,
          roomTypeId: roomType.id,
          ratePlanId: ratePlan.id,
          price: Math.round(base / 10) * 10,
          allotment: roomType.roomCount,
          booked,
          minStay: ratePlan.minStay,
          closed: offset > 0 && rng.bool(0.02),
          closedToArrival: offset > 0 && rng.bool(0.03),
          closedToDeparture: offset > 0 && rng.bool(0.02),
        });
      });
    });
  }
  return list;
}

export const db = {
  property: propertySeed.property,
  roomTypes: propertySeed.roomTypes,
  rooms: propertySeed.rooms,
  ratePlans: propertySeed.ratePlans,
  cancellationPolicies: propertySeed.cancellationPolicies,
  seasons: propertySeed.seasons,

  roles: peopleSeed.roles,
  users: peopleSeed.users,
  demoUser: peopleSeed.demoUser,
  departments: peopleSeed.departments,
  positions: peopleSeed.positions,
  employees: peopleSeed.employees,
  shiftTemplates: peopleSeed.shiftTemplates,
  companies: peopleSeed.companies,
  guests: peopleSeed.guests,

  reservations: bookingsSeed.reservations,
  folios: bookingsSeed.folios,
  payments: bookingsSeed.payments,
  invoices: bookingsSeed.invoices,
  cashierShifts: bookingsSeed.cashierShifts,

  housekeepingTasks: operationsSeed.housekeepingTasks,
  lostAndFound: operationsSeed.lostAndFound,
  workOrders: operationsSeed.workOrders,
  maintenanceAssets: operationsSeed.maintenanceAssets,
  posOutlets: operationsSeed.posOutlets,
  posProducts: operationsSeed.posProducts,
  posOrders: operationsSeed.posOrders,
  warehouses: operationsSeed.warehouses,
  suppliers: operationsSeed.suppliers,
  inventoryItems: operationsSeed.inventoryItems,
  stockMovements: operationsSeed.stockMovements,
  purchaseOrders: operationsSeed.purchaseOrders,

  accounts: financeSeed.accounts,
  costCenters: financeSeed.costCenters,
  bankAccounts: financeSeed.bankAccounts,
  expenses: financeSeed.expenses,
  journalEntries: financeSeed.journalEntries,
  accountingPeriods: financeSeed.accountingPeriods,

  shiftAssignments: hrSeed.shiftAssignments,
  attendance: hrSeed.attendance,
  leaveRequests: hrSeed.leaveRequests,
  payrollRuns: hrSeed.payrollRuns,
  payslips: hrSeed.payslips,
  performanceReviews: hrSeed.performanceReviews,
  trainings: hrSeed.trainings,

  salesChannels: miscSeed.salesChannels,
  channelSyncLogs: miscSeed.channelSyncLogs,
  guestSatisfaction: miscSeed.guestSatisfaction,
  reportDefinitions: miscSeed.reportDefinitions,
  notifications: miscSeed.notifications,
  auditLog: miscSeed.auditLog,

  rateCalendar: buildRateCalendar(),
};

export type MockDb = typeof db;
