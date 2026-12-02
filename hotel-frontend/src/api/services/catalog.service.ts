import type {
  CancellationPolicy,
  Company,
  Guest,
  Paginated,
  Property,
  RateCalendarDay,
  RatePlan,
  Reservation,
  Room,
  RoomType,
  Season,
} from '@/types';
import { matchesSearch, paginate } from '@/lib/utils';
import { dayIso } from '../mock/context';
import { endpoints } from '../endpoints';
import { request } from '../http';
import { db } from '../mock/db';
import { mock, sortBy } from './core';

export const propertyApi = {
  current: () =>
    request<Property>({ method: 'GET', url: endpoints.property.current }, () => mock(() => db.property, 120)),
  update: (payload: Partial<Property>) =>
    request<Property>({ method: 'PATCH', url: endpoints.property.update(db.property.id), data: payload }, () =>
      mock(() => {
        Object.assign(db.property, payload, { updatedAt: new Date().toISOString() });
        return db.property;
      }, 380),
    ),
};

export const roomsApi = {
  list: (params: { search?: string; floor?: number; status?: string; roomTypeId?: string } = {}) =>
    request<Room[]>({ method: 'GET', url: endpoints.rooms.list, params }, () =>
      mock(() =>
        db.rooms.filter((room) => {
          if (params.floor && room.floor !== params.floor) return false;
          if (params.status && room.status !== params.status) return false;
          if (params.roomTypeId && room.roomTypeId !== params.roomTypeId) return false;
          return matchesSearch([room.number, room.roomTypeName, room.currentGuestName], params.search);
        }),
      ),
    ),

  detail: (id: string) =>
    request<Room>({ method: 'GET', url: endpoints.rooms.detail(id) }, () =>
      mock(() => db.rooms.find((r) => r.id === id)!, 160),
    ),

  update: (id: string, payload: Partial<Room>) =>
    request<Room>({ method: 'PATCH', url: endpoints.rooms.update(id), data: payload }, () =>
      mock(() => {
        const room = db.rooms.find((r) => r.id === id)!;
        Object.assign(room, payload, { updatedAt: new Date().toISOString() });
        return room;
      }, 300),
    ),

  types: () => request<RoomType[]>({ method: 'GET', url: endpoints.rooms.types }, () => mock(() => db.roomTypes, 140)),

  updateType: (id: string, payload: Partial<RoomType>) =>
    request<RoomType>({ method: 'PATCH', url: endpoints.rooms.typeDetail(id), data: payload }, () =>
      mock(() => {
        const type = db.roomTypes.find((t) => t.id === id)!;
        Object.assign(type, payload, { updatedAt: new Date().toISOString() });
        return type;
      }, 300),
    ),
};

export const ratesApi = {
  plans: () => request<RatePlan[]>({ method: 'GET', url: endpoints.rates.plans }, () => mock(() => db.ratePlans, 140)),

  updatePlan: (id: string, payload: Partial<RatePlan>) =>
    request<RatePlan>({ method: 'PATCH', url: endpoints.rates.planDetail(id), data: payload }, () =>
      mock(() => {
        const plan = db.ratePlans.find((p) => p.id === id)!;
        Object.assign(plan, payload, { updatedAt: new Date().toISOString() });
        return plan;
      }, 300),
    ),

  policies: () =>
    request<CancellationPolicy[]>({ method: 'GET', url: endpoints.rates.policies }, () =>
      mock(() => db.cancellationPolicies, 140),
    ),

  seasons: () => request<Season[]>({ method: 'GET', url: endpoints.rates.seasons }, () => mock(() => db.seasons, 140)),

  calendar: (params: { from?: string; days?: number; ratePlanId?: string } = {}) =>
    request<RateCalendarDay[]>({ method: 'GET', url: endpoints.rates.calendar, params }, () =>
      mock(() => {
        const from = params.from ?? dayIso(0);
        const days = params.days ?? 30;
        const to = new Date(Date.parse(from) + days * 86_400_000).toISOString().slice(0, 10);
        return db.rateCalendar.filter(
          (row) => row.date >= from && row.date < to && (!params.ratePlanId || row.ratePlanId === params.ratePlanId),
        );
      }, 320),
    ),

  bulkUpdate: (payload: {
    ratePlanId: string;
    roomTypeIds: string[];
    from: string;
    to: string;
    price?: number;
    adjustPercent?: number;
    minStay?: number;
    closed?: boolean;
    closedToArrival?: boolean;
  }) =>
    request<{ updated: number }>({ method: 'POST', url: endpoints.rates.bulkUpdate, data: payload }, () =>
      mock(() => {
        let updated = 0;
        db.rateCalendar.forEach((row) => {
          if (row.ratePlanId !== payload.ratePlanId) return;
          if (!payload.roomTypeIds.includes(row.roomTypeId)) return;
          if (row.date < payload.from || row.date > payload.to) return;
          if (payload.price !== undefined) row.price = payload.price;
          if (payload.adjustPercent !== undefined)
            row.price = Math.round((row.price * (1 + payload.adjustPercent / 100)) / 10) * 10;
          if (payload.minStay !== undefined) row.minStay = payload.minStay;
          if (payload.closed !== undefined) row.closed = payload.closed;
          if (payload.closedToArrival !== undefined) row.closedToArrival = payload.closedToArrival;
          updated += 1;
        });
        return { updated };
      }, 620),
    ),
};

export const guestsApi = {
  list: (params: { search?: string; page?: number; pageSize?: number; vip?: boolean; tier?: string } = {}) =>
    request<Paginated<Guest>>({ method: 'GET', url: endpoints.guests.list, params }, () =>
      mock(() => {
        const filtered = db.guests.filter((guest) => {
          if (params.vip && !guest.vip) return false;
          if (params.tier && guest.loyaltyTier !== params.tier) return false;
          return matchesSearch([guest.fullName, guest.email, guest.phone, guest.nationality], params.search);
        });
        return paginate(sortBy(filtered, 'totalSpend', 'desc'), params.page, params.pageSize ?? 20);
      }),
    ),

  detail: (id: string) =>
    request<Guest>({ method: 'GET', url: endpoints.guests.detail(id) }, () =>
      mock(() => db.guests.find((g) => g.id === id)!, 160),
    ),

  update: (id: string, payload: Partial<Guest>) =>
    request<Guest>({ method: 'PATCH', url: endpoints.guests.update(id), data: payload }, () =>
      mock(() => {
        const guest = db.guests.find((g) => g.id === id)!;
        Object.assign(guest, payload, { updatedAt: new Date().toISOString() });
        if (payload.firstName || payload.lastName) guest.fullName = `${guest.firstName} ${guest.lastName}`;
        return guest;
      }, 320),
    ),

  history: (id: string) =>
    request<Reservation[]>({ method: 'GET', url: endpoints.guests.history(id) }, () =>
      mock(
        () =>
          sortBy(
            db.reservations.filter((r) => r.primaryGuestId === id),
            'checkIn',
            'desc',
          ),
        260,
      ),
    ),

  companies: (params: { search?: string; page?: number; pageSize?: number; type?: string } = {}) =>
    request<Paginated<Company>>({ method: 'GET', url: endpoints.guests.companies, params }, () =>
      mock(() => {
        const filtered = db.companies.filter((company) => {
          if (params.type && company.type !== params.type) return false;
          return matchesSearch([company.name, company.contactName, company.email, company.taxNumber], params.search);
        });
        return paginate(filtered, params.page, params.pageSize ?? 20);
      }),
    ),

  updateCompany: (id: string, payload: Partial<Company>) =>
    request<Company>({ method: 'PATCH', url: endpoints.guests.companyDetail(id), data: payload }, () =>
      mock(() => {
        const company = db.companies.find((c) => c.id === id)!;
        Object.assign(company, payload, { updatedAt: new Date().toISOString() });
        return company;
      }, 300),
    ),
};
