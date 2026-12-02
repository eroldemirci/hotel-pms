import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { propertyApi, ratesApi, roomsApi } from './services/catalog.service';
import { hrApi } from './services/hr.service';
import { summaryApi } from './services/summary.service';

// Reference data read by several pages. Defining it once keeps the key and the
// fetcher from drifting apart between call sites.

export const propertyQuery = queryOptions({
  queryKey: ['property'],
  queryFn: propertyApi.current,
});

export const roomsQuery = queryOptions({
  queryKey: ['rooms', 'all'],
  queryFn: () => roomsApi.list(),
});

export const roomTypesQuery = queryOptions({
  queryKey: ['roomTypes'],
  queryFn: roomsApi.types,
  staleTime: 5 * 60_000,
});

export const ratePlansQuery = queryOptions({
  queryKey: ['ratePlans'],
  queryFn: ratesApi.plans,
  staleTime: 5 * 60_000,
});

export const departmentsQuery = queryOptions({
  queryKey: ['departments'],
  queryFn: hrApi.departments,
  staleTime: 5 * 60_000,
});

/**
 * A booking or stay change ripples into availability, room status, folios and
 * the dashboard. Invalidate those roots instead of the whole cache.
 */
const BOOKING_ROOTS = [
  'reservations',
  'reservation',
  'tapeChart',
  'availability',
  'frontdesk',
  'rooms',
  'housekeeping',
  'folio',
  'folios',
  'guest',
  'guestHistory',
  'dashboard',
] as const;

export function invalidateBookingData(client: QueryClient) {
  return Promise.all(BOOKING_ROOTS.map((root) => client.invalidateQueries({ queryKey: [root] })));
}

const PAYMENT_ROOTS = ['folio', 'folios', 'payments', 'reservation', 'dashboard'] as const;

export function invalidatePaymentData(client: QueryClient) {
  return Promise.all(PAYMENT_ROOTS.map((root) => client.invalidateQueries({ queryKey: [root] })));
}

export const navBadgesQuery = queryOptions({
  queryKey: ['navBadges'],
  queryFn: summaryApi.navBadges,
});
