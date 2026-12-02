import type {
  AvailabilityDay,
  CreateReservationPayload,
  Paginated,
  Reservation,
  ReservationSearchParams,
  RoomStay,
  TapeChartBar,
} from '@/types';
import { makeId, matchesSearch, paginate } from '@/lib/utils';
import { dayIso } from '../mock/context';
import { endpoints } from '../endpoints';
import { request } from '../http';
import { db } from '../mock/db';
import { mock, inRange, sortBy } from './core';

const ACTIVE = ['confirmed', 'checked_in', 'checked_out', 'option'];

function nightsOf(checkIn: string, checkOut: string) {
  return Math.max(1, Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000));
}

export const reservationsApi = {
  list: (params: ReservationSearchParams = {}) =>
    request<Paginated<Reservation>>({ method: 'GET', url: endpoints.reservations.list, params }, () =>
      mock(() => {
        const field = params.dateField ?? 'stay';
        let items = db.reservations.filter((reservation) => {
          if (params.status?.length && !params.status.includes(reservation.status)) return false;
          if (params.source?.length && !params.source.includes(reservation.source)) return false;
          if (params.roomTypeId && reservation.roomStays[0].roomTypeId !== params.roomTypeId) return false;
          if (params.dateFrom || params.dateTo) {
            if (field === 'stay') {
              if (params.dateTo && reservation.checkIn > params.dateTo) return false;
              if (params.dateFrom && reservation.checkOut < params.dateFrom) return false;
            } else {
              const value = field === 'createdAt' ? reservation.createdAt.slice(0, 10) : reservation[field];
              if (!inRange(value, params.dateFrom, params.dateTo)) return false;
            }
          }
          return matchesSearch(
            [
              reservation.code,
              reservation.primaryGuest.fullName,
              reservation.primaryGuest.email,
              reservation.primaryGuest.phone,
              reservation.companyName,
              reservation.roomStays[0].roomNumber,
              reservation.externalRef,
            ],
            params.search,
          );
        });

        items = sortBy(items, (r) => r.checkIn, 'asc');
        return paginate(items, params.page, params.pageSize ?? 20);
      }),
    ),

  detail: (id: string) =>
    request<Reservation>({ method: 'GET', url: endpoints.reservations.detail(id) }, () =>
      mock(() => {
        const reservation = db.reservations.find((r) => r.id === id);
        if (!reservation) throw { status: 404, code: 'reservation_not_found' };
        return reservation;
      }, 180),
    ),

  create: (payload: CreateReservationPayload) =>
    request<Reservation>({ method: 'POST', url: endpoints.reservations.create, data: payload }, () =>
      mock(() => {
        const index = db.reservations.length + 1;
        const id = makeId('res', index);
        const folioId = makeId('folio', index);
        const now = new Date().toISOString();

        const guest =
          db.guests.find((g) => g.id === payload.guest.id) ??
          db.guests.find((g) => g.email.toLowerCase() === payload.guest.email.toLowerCase());

        const guestId = guest?.id ?? makeId('guest', db.guests.length + 1);
        if (!guest) {
          db.guests.push({
            id: guestId,
            firstName: payload.guest.firstName,
            lastName: payload.guest.lastName,
            fullName: `${payload.guest.firstName} ${payload.guest.lastName}`,
            email: payload.guest.email,
            phone: payload.guest.phone,
            nationality: payload.guest.nationality,
            identityType: payload.guest.nationality === 'Turkiye' ? 'tc' : 'passport',
            identityNumber: '',
            country: payload.guest.nationality,
            loyaltyTier: 'none',
            loyaltyPoints: 0,
            preferences: [],
            vip: false,
            blacklisted: false,
            totalStays: 0,
            totalNights: 0,
            totalSpend: 0,
            marketingConsent: false,
            createdAt: now,
            updatedAt: now,
          });
        }

        const stays: RoomStay[] = payload.stays.map((input, stayIndex) => {
          const roomType = db.roomTypes.find((t) => t.id === input.roomTypeId)!;
          const ratePlan = db.ratePlans.find((p) => p.id === input.ratePlanId)!;
          const nights = nightsOf(input.checkIn, input.checkOut);
          const nightlyRates = Array.from({ length: nights }, (_, n) => {
            const date = new Date(Date.parse(input.checkIn) + n * 86_400_000).toISOString().slice(0, 10);
            const calendar = db.rateCalendar.find(
              (row) => row.date === date && row.roomTypeId === roomType.id && row.ratePlanId === ratePlan.id,
            );
            return { date, price: calendar?.price ?? roomType.basePrice };
          });
          const room = input.roomId ? db.rooms.find((r) => r.id === input.roomId) : undefined;

          return {
            id: makeId(`stay-${index}`, stayIndex + 1),
            reservationId: id,
            roomTypeId: roomType.id,
            roomTypeName: roomType.name,
            roomId: room?.id,
            roomNumber: room?.number,
            ratePlanId: ratePlan.id,
            ratePlanName: ratePlan.name,
            boardType: ratePlan.boardType,
            checkIn: input.checkIn,
            checkOut: input.checkOut,
            nights,
            adults: input.adults,
            children: input.children,
            childAges: input.childAges ?? [],
            nightlyRates,
            roomTotal: nightlyRates.reduce((acc, r) => acc + r.price, 0),
            primaryGuestId: guestId,
            primaryGuestName: `${payload.guest.firstName} ${payload.guest.lastName}`,
            additionalGuestIds: [],
            status: 'confirmed',
          } satisfies RoomStay;
        });

        const roomsTotal = stays.reduce((acc, s) => acc + s.roomTotal, 0);
        const taxTotal = Math.round(roomsTotal * 0.12 * 100) / 100;
        const company = payload.companyId ? db.companies.find((c) => c.id === payload.companyId) : undefined;

        const reservation: Reservation = {
          id,
          code: `RSV-2026-${String(index).padStart(5, '0')}`,
          status: 'confirmed',
          source: payload.source,
          companyId: company?.id,
          companyName: company?.name,
          primaryGuestId: guestId,
          primaryGuest: {
            id: guestId,
            fullName: `${payload.guest.firstName} ${payload.guest.lastName}`,
            email: payload.guest.email,
            phone: payload.guest.phone,
            nationality: payload.guest.nationality,
            vip: guest?.vip ?? false,
            loyaltyTier: guest?.loyaltyTier ?? 'none',
          },
          checkIn: stays[0].checkIn,
          checkOut: stays[stays.length - 1].checkOut,
          nights: stays[0].nights,
          adults: stays.reduce((acc, s) => acc + s.adults, 0),
          children: stays.reduce((acc, s) => acc + s.children, 0),
          roomStays: stays,
          roomsTotal,
          extrasTotal: 0,
          taxTotal,
          discountTotal: 0,
          grandTotal: roomsTotal + taxTotal,
          paidTotal: 0,
          balance: roomsTotal + taxTotal,
          currency: 'TRY',
          paymentType: payload.paymentType,
          cancellationPolicyId: db.ratePlans.find((p) => p.id === payload.stays[0].ratePlanId)!.cancellationPolicyId,
          specialRequests: payload.specialRequests,
          folioId,
          isGroup: false,
          createdAt: now,
          updatedAt: now,
        };

        db.reservations.unshift(reservation);
        db.folios.unshift({
          id: folioId,
          code: `FLY-${String(index).padStart(6, '0')}`,
          reservationId: id,
          reservationCode: reservation.code,
          guestId,
          guestName: reservation.primaryGuest.fullName,
          companyId: company?.id,
          status: 'open',
          currency: 'TRY',
          items: [],
          chargesTotal: 0,
          taxTotal: 0,
          paymentsTotal: 0,
          balance: 0,
          cityLedgerAmount: 0,
          createdAt: now,
          updatedAt: now,
        });

        return reservation;
      }, 620),
    ),

  update: (id: string, payload: Partial<Reservation>) =>
    request<Reservation>({ method: 'PATCH', url: endpoints.reservations.update(id), data: payload }, () =>
      mock(() => {
        const reservation = db.reservations.find((r) => r.id === id)!;
        Object.assign(reservation, payload, { updatedAt: new Date().toISOString() });
        return reservation;
      }, 340),
    ),

  cancel: (id: string, reason: string) =>
    request<Reservation>({ method: 'POST', url: endpoints.reservations.cancel(id), data: { reason } }, () =>
      mock(() => {
        const reservation = db.reservations.find((r) => r.id === id)!;
        const policy = db.cancellationPolicies.find((p) => p.id === reservation.cancellationPolicyId);
        const firstNight = reservation.roomStays[0].nightlyRates[0]?.price ?? 0;
        reservation.status = 'cancelled';
        reservation.cancelledAt = new Date().toISOString();
        reservation.cancellationReason = reason;
        reservation.cancellationFee =
          policy?.penaltyType === 'full'
            ? reservation.grandTotal
            : policy?.penaltyType === 'first_night'
              ? firstNight
              : policy?.penaltyType === 'percent'
                ? Math.round(reservation.grandTotal * (policy.penaltyValue / 100))
                : 0;
        reservation.roomStays.forEach((stay) => {
          stay.status = 'cancelled';
        });
        return reservation;
      }, 420),
    ),

  assignRoom: (id: string, stayId: string, roomId: string) =>
    request<Reservation>({ method: 'POST', url: endpoints.reservations.assignRoom(id, stayId), data: { roomId } }, () =>
      mock(() => {
        const reservation = db.reservations.find((r) => r.id === id)!;
        const stay = reservation.roomStays.find((s) => s.id === stayId)!;
        const room = db.rooms.find((r) => r.id === roomId)!;
        stay.roomId = room.id;
        stay.roomNumber = room.number;
        reservation.updatedAt = new Date().toISOString();
        return reservation;
      }, 300),
    ),

  /** Per-room-type daily availability; overbooking checks read from this. */
  availability: (from = dayIso(0), days = 30) =>
    request<AvailabilityDay[]>(
      { method: 'GET', url: endpoints.reservations.availability, params: { from, days } },
      () =>
        mock(() => {
          const rows: AvailabilityDay[] = [];
          const start = Date.parse(from);
          for (let offset = 0; offset < days; offset += 1) {
            const date = new Date(start + offset * 86_400_000).toISOString().slice(0, 10);
            db.roomTypes.forEach((roomType) => {
              const totalRooms = db.rooms.filter((r) => r.roomTypeId === roomType.id).length;
              const outOfOrder = db.rooms.filter(
                (r) => r.roomTypeId === roomType.id && r.status === 'out_of_order',
              ).length;
              const stays = db.reservations.filter(
                (r) =>
                  ACTIVE.includes(r.status) &&
                  r.roomStays[0].roomTypeId === roomType.id &&
                  r.checkIn <= date &&
                  r.checkOut > date,
              );
              const booked = stays.length;
              const revenue = stays.reduce(
                (acc, r) => acc + (r.roomStays[0].nightlyRates.find((n) => n.date === date)?.price ?? 0),
                0,
              );
              const sellable = totalRooms - outOfOrder;
              rows.push({
                date,
                roomTypeId: roomType.id,
                totalRooms,
                outOfOrder,
                booked,
                available: sellable - booked,
                occupancyRate: sellable ? Math.round((booked / sellable) * 1000) / 10 : 0,
                averageRate: booked ? Math.round(revenue / booked) : 0,
              });
            });
          }
          return rows;
        }, 380),
    ),

  tapeChart: (from = dayIso(-2), days = 21) =>
    request<{ bars: TapeChartBar[]; from: string; days: number }>(
      { method: 'GET', url: endpoints.reservations.tapeChart, params: { from, days } },
      () =>
        mock(() => {
          const to = new Date(Date.parse(from) + days * 86_400_000).toISOString().slice(0, 10);
          const bars: TapeChartBar[] = db.reservations
            .filter((r) => ACTIVE.includes(r.status) && r.roomStays[0].roomId && r.checkIn < to && r.checkOut > from)
            .map((reservation) => {
              const stay = reservation.roomStays[0];
              return {
                stayId: stay.id,
                reservationId: reservation.id,
                reservationCode: reservation.code,
                roomId: stay.roomId!,
                guestName: reservation.primaryGuest.fullName,
                checkIn: stay.checkIn,
                checkOut: stay.checkOut,
                status: stay.status,
                balance: reservation.balance,
                vip: reservation.primaryGuest.vip,
                source: reservation.source,
              };
            });
          return { bars, from, days };
        }, 420),
    ),
};
