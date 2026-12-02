import type { NightAuditRun, Reservation, Room, RoomStatus } from '@/types';
import { dayIso } from '../mock/context';
import { endpoints } from '../endpoints';
import { request } from '../http';
import { db } from '../mock/db';
import { mock, sortBy } from './core';

export const frontDeskApi = {
  arrivals: (date = dayIso(0)) =>
    request<Reservation[]>({ method: 'GET', url: endpoints.frontDesk.arrivals, params: { date } }, () =>
      mock(() =>
        sortBy(
          db.reservations.filter((r) => r.checkIn === date && ['confirmed', 'option', 'checked_in'].includes(r.status)),
          (r) => `${r.status === 'checked_in' ? '1' : '0'}${r.primaryGuest.fullName}`,
        ),
      ),
    ),

  departures: (date = dayIso(0)) =>
    request<Reservation[]>({ method: 'GET', url: endpoints.frontDesk.departures, params: { date } }, () =>
      mock(() =>
        sortBy(
          db.reservations.filter((r) => r.checkOut === date && ['checked_in', 'checked_out'].includes(r.status)),
          (r) => `${r.status === 'checked_out' ? '1' : '0'}${r.roomStays[0].roomNumber ?? ''}`,
        ),
      ),
    ),

  inHouse: () =>
    request<Reservation[]>({ method: 'GET', url: endpoints.frontDesk.inHouse }, () =>
      mock(() =>
        sortBy(
          db.reservations.filter((r) => r.status === 'checked_in'),
          (r) => r.roomStays[0].roomNumber ?? '',
        ),
      ),
    ),

  checkIn: (stayId: string, payload: { roomId: string; note?: string }) =>
    request<Reservation>({ method: 'POST', url: endpoints.frontDesk.checkIn(stayId), data: payload }, () =>
      mock(() => {
        const reservation = db.reservations.find((r) => r.roomStays.some((s) => s.id === stayId))!;
        const stay = reservation.roomStays.find((s) => s.id === stayId)!;
        const room = db.rooms.find((r) => r.id === payload.roomId)!;

        if (room.status === 'out_of_order') {
          throw { status: 409, code: 'room_out_of_order' };
        }
        if (room.currentStayId) {
          throw { status: 409, code: 'room_occupied' };
        }

        stay.roomId = room.id;
        stay.roomNumber = room.number;
        stay.status = 'checked_in';
        stay.checkedInAt = new Date().toISOString();
        reservation.status = 'checked_in';
        reservation.updatedAt = stay.checkedInAt;

        room.status = 'occupied_clean';
        room.currentStayId = stay.id;
        room.currentGuestName = reservation.primaryGuest.fullName;
        room.departureDate = stay.checkOut;

        const folio = db.folios.find((f) => f.id === reservation.folioId);
        if (folio) folio.roomNumber = room.number;

        return reservation;
      }, 520),
    ),

  checkOut: (stayId: string, payload: { settleBalance: boolean } = { settleBalance: true }) =>
    request<Reservation>({ method: 'POST', url: endpoints.frontDesk.checkOut(stayId), data: payload }, () =>
      mock(() => {
        const reservation = db.reservations.find((r) => r.roomStays.some((s) => s.id === stayId))!;
        const stay = reservation.roomStays.find((s) => s.id === stayId)!;
        const folio = db.folios.find((f) => f.id === reservation.folioId);

        if (folio && folio.balance > 0 && !payload.settleBalance) {
          throw {
            status: 409,
            code: 'open_balance',
          };
        }

        stay.status = 'checked_out';
        stay.checkedOutAt = new Date().toISOString();
        reservation.status = 'checked_out';
        reservation.updatedAt = stay.checkedOutAt;

        if (folio) {
          folio.paymentsTotal = folio.chargesTotal + folio.taxTotal;
          folio.balance = 0;
          folio.status = 'closed';
          folio.closedAt = stay.checkedOutAt;
        }
        reservation.paidTotal = reservation.grandTotal;
        reservation.balance = 0;

        const room = db.rooms.find((r) => r.id === stay.roomId);
        if (room) {
          room.status = 'vacant_dirty';
          room.housekeepingStatus = 'dirty';
          room.currentStayId = undefined;
          room.currentGuestName = undefined;
          room.departureDate = undefined;
        }

        return reservation;
      }, 560),
    ),

  roomMove: (stayId: string, payload: { roomId: string; reason: string }) =>
    request<Reservation>({ method: 'POST', url: endpoints.frontDesk.roomMove(stayId), data: payload }, () =>
      mock(() => {
        const reservation = db.reservations.find((r) => r.roomStays.some((s) => s.id === stayId))!;
        const stay = reservation.roomStays.find((s) => s.id === stayId)!;
        const target = db.rooms.find((r) => r.id === payload.roomId)!;
        const previous = db.rooms.find((r) => r.id === stay.roomId);

        if (target.currentStayId) {
          throw { status: 409, code: 'target_room_occupied' };
        }

        if (previous) {
          previous.status = 'vacant_dirty';
          previous.housekeepingStatus = 'dirty';
          previous.currentStayId = undefined;
          previous.currentGuestName = undefined;
          previous.departureDate = undefined;
        }

        stay.roomId = target.id;
        stay.roomNumber = target.number;
        target.status = 'occupied_clean';
        target.currentStayId = stay.id;
        target.currentGuestName = reservation.primaryGuest.fullName;
        target.departureDate = stay.checkOut;

        return reservation;
      }, 460),
    ),

  setRoomStatus: (roomId: string, status: RoomStatus) =>
    request<Room>({ method: 'POST', url: endpoints.rooms.setStatus(roomId), data: { status } }, () =>
      mock(() => {
        const room = db.rooms.find((r) => r.id === roomId)!;
        room.status = status;
        room.housekeepingStatus = status.endsWith('dirty') ? 'dirty' : status === 'inspected' ? 'inspected' : 'clean';
        room.updatedAt = new Date().toISOString();
        return room;
      }, 240),
    ),

  nightAuditPreview: () =>
    request<NightAuditRun>({ method: 'GET', url: endpoints.frontDesk.nightAudit }, () =>
      mock(() => {
        const today = dayIso(0);
        const inHouse = db.reservations.filter((r) => r.status === 'checked_in');
        const pendingArrivals = db.reservations.filter((r) => r.checkIn === today && r.status === 'confirmed');
        const pendingDepartures = db.reservations.filter((r) => r.checkOut === today && r.status === 'checked_in');
        const openFolios = db.folios.filter((f) => f.status === 'open' && f.balance > 0);

        return {
          id: 'na-preview',
          businessDate: today,
          startedAt: new Date().toISOString(),
          status: 'pending',
          steps: [
            {
              key: 'pending_arrivals',
              status: pendingArrivals.length ? 'warning' : 'pending',
              messageKey: pendingArrivals.length ? 'willMarkNoShow' : 'noPendingArrivals',
              count: pendingArrivals.length,
            },
            {
              key: 'pending_departures',
              status: pendingDepartures.length ? 'warning' : 'pending',
              messageKey: pendingDepartures.length ? 'pendingDepartures' : 'allDeparturesDone',
              count: pendingDepartures.length,
            },
            { key: 'post_room_charges', status: 'pending', messageKey: 'willPostCharges', count: inHouse.length },
            { key: 'post_city_tax', status: 'pending' },
            {
              key: 'close_pos',
              status: 'pending',
              messageKey: 'openChecks',
              count: db.posOrders.filter((o) => o.status === 'open').length,
            },
            { key: 'cashier_close', status: 'pending' },
            {
              key: 'open_balances',
              status: openFolios.length ? 'warning' : 'pending',
              messageKey: 'foliosWithBalance',
              count: openFolios.length,
            },
            { key: 'journal_post', status: 'pending' },
            { key: 'roll_business_date', status: 'pending' },
          ],
          postedRoomCharges: inHouse.length,
          postedAmount: inHouse.reduce((acc, r) => acc + (r.roomStays[0].nightlyRates[0]?.price ?? 0), 0),
          noShowsMarked: pendingArrivals.length,
          runBy: db.demoUser.fullName,
        } satisfies NightAuditRun;
      }, 380),
    ),

  runNightAudit: () =>
    request<NightAuditRun>({ method: 'POST', url: endpoints.frontDesk.nightAuditRun }, () =>
      mock(() => {
        const today = dayIso(0);
        const inHouse = db.reservations.filter((r) => r.status === 'checked_in');
        const noShows = db.reservations.filter((r) => r.checkIn === today && r.status === 'confirmed');
        noShows.forEach((reservation) => {
          reservation.status = 'no_show';
          reservation.roomStays.forEach((stay) => {
            stay.status = 'no_show';
          });
        });

        return {
          id: `na-${Date.now()}`,
          businessDate: today,
          startedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          status: 'completed',
          steps: [
            { key: 'pending_arrivals', status: 'done', messageKey: 'markedNoShow', count: noShows.length },
            { key: 'post_room_charges', status: 'done', messageKey: 'postedCharges', count: inHouse.length },
            { key: 'post_city_tax', status: 'done' },
            { key: 'close_pos', status: 'done' },
            { key: 'cashier_close', status: 'done' },
            { key: 'open_balances', status: 'done' },
            { key: 'journal_post', status: 'done' },
            { key: 'roll_business_date', status: 'done' },
          ],
          postedRoomCharges: inHouse.length,
          postedAmount: inHouse.reduce((acc, r) => acc + (r.roomStays[0].nightlyRates[0]?.price ?? 0), 0),
          noShowsMarked: noShows.length,
          runBy: db.demoUser.fullName,
        } satisfies NightAuditRun;
      }, 1400),
    ),
};
