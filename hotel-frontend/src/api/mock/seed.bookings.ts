import { addDays, differenceInCalendarDays } from 'date-fns';
import type {
  BookingSource, CashierShift, Folio, FolioItem, Invoice, Payment,
  Reservation, ReservationStatus, RoomStay,
} from '@/types';
import { makeId } from '@/lib/utils';
import { TODAY, at, day, dayIso, iso, money, nowIso, rng, seasonMultiplier } from './context';
import { ratePlans, rooms, roomTypes } from './seed.property';
import { companies, guests, users } from './seed.people';

const audit = { createdAt: nowIso(), updatedAt: nowIso() };

const VAT_ACCOMMODATION = 10;
const CITY_TAX_RATE = 2;

const SOURCE_WEIGHTS = [
  ['booking_com', 26], ['direct', 16], ['website', 14], ['agency', 11],
  ['tour_operator', 9], ['expedia', 8], ['corporate', 6], ['phone', 5],
  ['walk_in', 3], ['airbnb', 2],
] as const;

const GROUPS = [
  { id: 'grp-0001', name: 'Akdeniz Mimarlar Kongresi' },
  { id: 'grp-0002', name: 'Yilmaz - Kaya Dugunu' },
  { id: 'grp-0003', name: 'Teknopark Satis Toplantisi' },
  { id: 'grp-0004', name: 'Coral Travel Charter Grubu' },
];

const EXTRA_CHARGES: [string, FolioItem['category'], number, number][] = [
  ['Restoran — Aksam yemegi', 'food_beverage', 420, 10],
  ['Lobi Bar — Icecek', 'food_beverage', 260, 10],
  ['Minibar tuketimi', 'minibar', 180, 10],
  ['Spa — Klasik masaj', 'spa', 1450, 20],
  ['Camasirhane hizmeti', 'laundry', 240, 20],
  ['Havaalani transferi', 'transfer', 950, 20],
  ['Ilave yatak', 'extra_bed', 600, 10],
  ['Gec cikis ucreti', 'late_checkout', 800, 10],
  ['Oda servisi', 'food_beverage', 380, 10],
];

function nightlyPrice(basePrice: number, date: Date, adjustmentPercent: number) {
  const raw = basePrice * seasonMultiplier(date) * (1 + adjustmentPercent / 100);
  const jitter = 1 + (rng.next() - 0.5) * 0.08;
  return Math.round((raw * jitter) / 10) * 10;
}

function statusFor(checkInOffset: number, checkOutOffset: number): ReservationStatus {
  // Gecmiste kalan konaklamalar kapanmistir.
  if (checkOutOffset < 0) {
    return rng.weighted([['checked_out', 92], ['no_show', 5], ['cancelled', 3]] as const);
  }
  // Bugun cikis yapacaklarin bir kismi henuz resepsiyona inmemistir.
  if (checkOutOffset === 0) {
    return rng.weighted([['checked_in', 58], ['checked_out', 42]] as const);
  }
  // Bugun giris yapacaklarin bir kismi henuz otele ulasmamistir.
  if (checkInOffset === 0) {
    return rng.weighted([['confirmed', 52], ['checked_in', 48]] as const);
  }
  if (checkInOffset < 0) return 'checked_in';
  if (checkInOffset === 1) return rng.weighted([['confirmed', 94], ['option', 6]] as const);
  return rng.weighted([['confirmed', 83], ['option', 12], ['inquiry', 5]] as const);
}

/* -------------------------------------------------------------------------- */
/* Uretim                                                                      */
/* -------------------------------------------------------------------------- */

const reservations: Reservation[] = [];
const folios: Folio[] = [];
const payments: Payment[] = [];
const invoices: Invoice[] = [];

let reservationCounter = 0;
let folioItemCounter = 0;
let paymentCounter = 0;

const WINDOW_START = -32;
const WINDOW_END = 46;

function buildStay(roomIndex: number, checkInOffset: number, nights: number) {
  const room = rooms[roomIndex];
  const roomType = roomTypes.find((t) => t.id === room.roomTypeId)!;
  const ratePlan = rng.weighted(ratePlans.map((p) => [p, p.code === 'BAR-BB' ? 5 : 2] as const));
  const checkOutOffset = checkInOffset + nights;
  const status = statusFor(checkInOffset, checkOutOffset);
  const source: BookingSource = rng.weighted(SOURCE_WEIGHTS);

  const guest = rng.pick(guests);
  const isCorporate = source === 'corporate' || source === 'agency' || source === 'tour_operator';
  const company = isCorporate ? rng.pick(companies) : undefined;

  reservationCounter += 1;
  const reservationId = makeId('res', reservationCounter);
  const folioId = makeId('folio', reservationCounter);

  const nightlyRates = Array.from({ length: nights }, (_, n) => {
    const date = day(checkInOffset + n);
    return { date: iso(date), price: nightlyPrice(roomType.basePrice, date, ratePlan.adjustmentPercent) };
  });
  const roomTotal = money(nightlyRates.reduce((acc, r) => acc + r.price, 0));

  const adults = rng.weighted([[1, 18], [2, 58], [3, 16], [4, 8]] as const);
  const children = adults >= 2 ? rng.weighted([[0, 72], [1, 18], [2, 10]] as const) : 0;

  const group = rng.bool(0.06) ? rng.pick(GROUPS) : undefined;

  const stay: RoomStay = {
    id: makeId('stay', reservationCounter),
    reservationId,
    roomTypeId: roomType.id,
    roomTypeName: roomType.name,
    roomId: status === 'cancelled' ? undefined : room.id,
    roomNumber: status === 'cancelled' ? undefined : room.number,
    ratePlanId: ratePlan.id,
    ratePlanName: ratePlan.name,
    boardType: ratePlan.boardType,
    checkIn: dayIso(checkInOffset),
    checkOut: dayIso(checkOutOffset),
    nights,
    adults,
    children,
    childAges: Array.from({ length: children }, () => rng.int(2, 12)),
    nightlyRates,
    roomTotal,
    primaryGuestId: guest.id,
    primaryGuestName: guest.fullName,
    additionalGuestIds: [],
    status,
    checkedInAt: ['checked_in', 'checked_out'].includes(status) ? at(checkInOffset, rng.int(14, 21), rng.int(0, 59)) : undefined,
    checkedOutAt: status === 'checked_out' ? at(checkOutOffset, rng.int(7, 12), rng.int(0, 59)) : undefined,
  };

  /* --- Folyo kalemleri --------------------------------------------------- */
  const detailed = checkInOffset <= 3 && checkOutOffset >= -18;
  const items: FolioItem[] = [];
  const elapsedNights = Math.max(0, Math.min(nights, -checkInOffset + (status === 'checked_out' ? nights : 0)));
  const postedNights = status === 'checked_out' ? nights : status === 'checked_in' ? Math.max(1, elapsedNights) : 0;

  const pushItem = (
    date: string,
    category: FolioItem['category'],
    description: string,
    quantity: number,
    unitPrice: number,
    taxRate: number,
    sourceType: FolioItem['sourceType'],
  ) => {
    folioItemCounter += 1;
    const base = money(quantity * unitPrice);
    const taxAmount = money(base * (taxRate / 100));
    items.push({
      id: makeId('fi', folioItemCounter),
      folioId,
      date,
      postedAt: `${date}T03:15:00.000Z`,
      category,
      description,
      quantity,
      unitPrice,
      taxRate,
      taxAmount,
      total: money(base + taxAmount),
      sourceType,
      sourceId: undefined,
      roomNumber: room.number,
      postedBy: sourceType === 'room_charge' ? 'Gece Denetimi' : rng.pick(users).fullName,
      voided: false,
    });
  };

  if (detailed && postedNights > 0) {
    nightlyRates.slice(0, postedNights).forEach((rate) => {
      pushItem(rate.date, 'room', `Oda ucreti — ${roomType.name}`, 1, rate.price, VAT_ACCOMMODATION, 'room_charge');
      pushItem(rate.date, 'city_tax', 'Konaklama vergisi', 1, money(rate.price * (CITY_TAX_RATE / 100)), 0, 'room_charge');
    });
    const extraCount = rng.weighted([[0, 32], [1, 26], [2, 20], [3, 12], [5, 7], [8, 3]] as const);
    for (let i = 0; i < extraCount; i += 1) {
      const [description, category, price, taxRate] = rng.pick(EXTRA_CHARGES);
      const nightIndex = rng.int(0, Math.max(0, postedNights - 1));
      pushItem(
        nightlyRates[nightIndex]?.date ?? dayIso(checkInOffset),
        category,
        description,
        rng.int(1, 3),
        price,
        taxRate,
        rng.bool(0.7) ? 'pos' : 'manual',
      );
    }
  } else if (postedNights > 0) {
    // Ozet kayit: eski rezervasyonlarda kalem kalem doku tutulmaz.
    pushItem(dayIso(checkInOffset), 'room', `Oda ucreti — ${postedNights} gece`, postedNights, nightlyRates[0].price, VAT_ACCOMMODATION, 'room_charge');
  }

  const chargesTotal = money(items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0));
  const taxTotal = money(items.reduce((acc, item) => acc + item.taxAmount, 0));
  const extrasTotal = money(
    items.filter((i) => i.category !== 'room' && i.category !== 'city_tax').reduce((acc, i) => acc + i.quantity * i.unitPrice, 0),
  );

  /* --- Tahsilat ----------------------------------------------------------- */
  const grossDue = money(chargesTotal + taxTotal);
  const paymentType = company
    ? 'city_ledger'
    : rng.weighted([['pay_at_hotel', 46], ['prepaid', 34], ['deposit', 20]] as const);

  let paidTotal = 0;
  if (status === 'checked_out') {
    paidTotal = grossDue;
  } else if (status === 'checked_in') {
    paidTotal = paymentType === 'prepaid' ? grossDue : money(grossDue * rng.float(0, 0.7));
  } else if (status === 'confirmed' && paymentType === 'prepaid') {
    paidTotal = money(roomTotal * 1.12);
  } else if (paymentType === 'deposit') {
    paidTotal = money(roomTotal * 0.3);
  }

  if (paidTotal > 0) {
    paymentCounter += 1;
    const method = company ? 'city_ledger' : rng.weighted([
      ['credit_card', 58], ['cash', 16], ['bank_transfer', 12], ['online', 14],
    ] as const);
    const receivedOffset = status === 'checked_out' ? checkOutOffset : Math.min(0, checkInOffset);
    payments.push({
      id: makeId('pay', paymentCounter),
      code: `THS-${String(paymentCounter).padStart(6, '0')}`,
      folioId,
      reservationId,
      guestName: guest.fullName,
      method,
      amount: paidTotal,
      currency: 'TRY',
      exchangeRate: 1,
      amountInBaseCurrency: paidTotal,
      receivedAt: at(receivedOffset, rng.int(8, 22), rng.int(0, 59)),
      cardLast4: method === 'credit_card' ? String(rng.int(1000, 9999)) : undefined,
      cardBrand: method === 'credit_card' ? rng.pick(['Visa', 'Mastercard', 'Troy', 'Amex']) : undefined,
      installments: method === 'credit_card' ? rng.pick([1, 1, 1, 3, 6, 9]) : undefined,
      transactionRef: `TRX${rng.int(100000, 999999)}`,
      receivedBy: rng.pick(users).fullName,
      status: 'completed',
      ...audit,
    });

    if (paidTotal < grossDue) {
      items.push({
        id: makeId('fi', (folioItemCounter += 1)),
        folioId,
        date: dayIso(Math.min(0, checkInOffset)),
        postedAt: nowIso(),
        category: 'payment',
        description: 'Alinan odeme',
        quantity: 1,
        unitPrice: -paidTotal,
        taxRate: 0,
        taxAmount: 0,
        total: -paidTotal,
        sourceType: 'payment',
        roomNumber: room.number,
        postedBy: rng.pick(users).fullName,
        voided: false,
      });
    }
  }

  const balance = money(grossDue - paidTotal);

  folios.push({
    id: folioId,
    code: `FLY-${String(reservationCounter).padStart(6, '0')}`,
    reservationId,
    reservationCode: `RSV-2026-${String(reservationCounter).padStart(5, '0')}`,
    guestId: guest.id,
    guestName: guest.fullName,
    companyId: company?.id,
    roomNumber: stay.roomNumber,
    status: status === 'checked_out' ? 'closed' : 'open',
    currency: 'TRY',
    items,
    chargesTotal,
    taxTotal,
    paymentsTotal: paidTotal,
    balance,
    cityLedgerAmount: company ? balance : 0,
    closedAt: status === 'checked_out' ? at(checkOutOffset, 11) : undefined,
    ...audit,
  });

  const reservation: Reservation = {
    id: reservationId,
    code: `RSV-2026-${String(reservationCounter).padStart(5, '0')}`,
    status,
    source,
    externalRef: ['booking_com', 'expedia', 'airbnb'].includes(source)
      ? `${source.slice(0, 3).toUpperCase()}-${rng.int(1_000_000, 9_999_999)}`
      : undefined,
    companyId: company?.id,
    companyName: company?.name,
    primaryGuestId: guest.id,
    primaryGuest: {
      id: guest.id,
      fullName: guest.fullName,
      email: guest.email,
      phone: guest.phone,
      nationality: guest.nationality,
      vip: guest.vip,
      loyaltyTier: guest.loyaltyTier,
    },
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
    nights,
    adults,
    children,
    roomStays: [stay],
    roomsTotal: roomTotal,
    extrasTotal,
    taxTotal,
    discountTotal: 0,
    grandTotal: grossDue || money(roomTotal * 1.12),
    paidTotal,
    balance,
    currency: 'TRY',
    paymentType,
    guaranteeCardToken: rng.bool(0.6) ? `tok_${rng.int(100000, 999999)}` : undefined,
    cancellationPolicyId: ratePlan.cancellationPolicyId,
    cancelledAt: status === 'cancelled' ? at(checkInOffset - rng.int(1, 10), 12) : undefined,
    cancellationReason: status === 'cancelled'
      ? rng.pick(['Misafir talebi', 'Plan degisikligi', 'Kanal iptali', 'Odeme alinamadi'])
      : undefined,
    specialRequests: rng.bool(0.28)
      ? rng.pick(['Ust kat tercih edilir', 'Bal ayi suslemesi', 'Erken giris talebi', 'Bebek yatagi', 'Sessiz oda', 'Yan yana oda'])
      : undefined,
    internalNotes: rng.bool(0.12) ? rng.pick(['VIP karsilama yapilacak', 'Acenta voucher bekleniyor', 'Kart provizyonu alinmali']) : undefined,
    arrivalTime: rng.bool(0.4) ? `${rng.int(13, 23)}:00` : undefined,
    folioId,
    isGroup: Boolean(group),
    groupId: group?.id,
    groupName: group?.name,
    createdAt: at(checkInOffset - rng.int(1, 120), rng.int(8, 22)),
    updatedAt: nowIso(),
  };

  reservations.push(reservation);
  return { checkOutOffset, status, stay, room };
}

/* Odalarin zaman cizelgesi doldurularak cakismasiz rezervasyon uretilir. */
rooms.forEach((room, roomIndex) => {
  if (room.status === 'out_of_order') return;
  let cursor = WINDOW_START;
  while (cursor < WINDOW_END) {
    const gap = rng.weighted([[0, 44], [1, 24], [2, 14], [3, 9], [4, 5], [7, 4]] as const);
    const start = cursor + gap;
    if (start >= WINDOW_END) break;
    const nights = rng.weighted([[1, 14], [2, 22], [3, 21], [4, 15], [5, 11], [7, 12], [10, 5]] as const);
    buildStay(roomIndex, start, nights);
    cursor = start + nights;
  }
});

/* Oda atanmamis, iptal olmus veya bekleme listesindeki ek rezervasyonlar. */
for (let i = 0; i < 90; i += 1) {
  const roomIndex = rng.int(0, rooms.length - 1);
  const start = rng.int(2, WINDOW_END);
  const nights = rng.int(1, 6);
  const result = buildStay(roomIndex, start, nights);
  const reservation = reservations[reservations.length - 1];
  const overrideStatus = rng.weighted([['cancelled', 45], ['waitlist', 20], ['option', 20], ['inquiry', 15]] as const);
  reservation.status = overrideStatus;
  result.stay.status = overrideStatus;
  if (overrideStatus !== 'option') {
    result.stay.roomId = undefined;
    result.stay.roomNumber = undefined;
  }
  if (overrideStatus === 'cancelled') {
    reservation.cancelledAt = at(start - rng.int(1, 12), 12);
    reservation.cancellationReason = rng.pick(['Misafir talebi', 'Cift kayit', 'Odeme alinamadi', 'Kanal iptali']);
    reservation.cancellationFee = rng.bool(0.35) ? money(reservation.roomsTotal * 0.25) : 0;
  }
}

/*
 * Ayni odada bugun hem cikis hem giris varsa ikisi birden konaklamada olamaz.
 * Bu durumda giris yapacak rezervasyon resepsiyonda bekliyor kabul edilir.
 */
const checkedInByRoom = new Map<string, Reservation[]>();
reservations
  .filter((reservation) => reservation.status === 'checked_in' && reservation.roomStays[0].roomId)
  .forEach((reservation) => {
    const roomId = reservation.roomStays[0].roomId!;
    checkedInByRoom.set(roomId, [...(checkedInByRoom.get(roomId) ?? []), reservation]);
  });

checkedInByRoom.forEach((list) => {
  if (list.length < 2) return;
  const sorted = [...list].sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  sorted.slice(1).forEach((reservation) => {
    reservation.status = 'confirmed';
    reservation.roomStays[0].status = 'confirmed';
    reservation.roomStays[0].checkedInAt = undefined;
  });
});

/* Odalarin guncel durumu rezervasyonlardan turetilir. */
const inHouseByRoom = new Map<string, Reservation>();
reservations.forEach((reservation) => {
  const stay = reservation.roomStays[0];
  if (reservation.status === 'checked_in' && stay.roomId) inHouseByRoom.set(stay.roomId, reservation);
});

rooms.forEach((room) => {
  if (room.status === 'out_of_order') return;
  const occupant = inHouseByRoom.get(room.id);
  if (occupant) {
    const dirty = rng.bool(0.42);
    room.status = dirty ? 'occupied_dirty' : 'occupied_clean';
    room.housekeepingStatus = dirty ? 'dirty' : 'clean';
    room.currentStayId = occupant.roomStays[0].id;
    room.currentGuestName = occupant.primaryGuest.fullName;
    room.departureDate = occupant.checkOut;
  } else {
    const state = rng.weighted([
      ['vacant_clean', 55], ['vacant_dirty', 28], ['inspected', 14], ['out_of_service', 3],
    ] as const);
    room.status = state;
    room.housekeepingStatus = state === 'vacant_dirty' ? 'dirty' : state === 'inspected' ? 'inspected' : 'clean';
    room.lastCleanedAt = at(-rng.int(0, 3), rng.int(9, 16));
  }
});

/* -------------------------------------------------------------------------- */
/* Faturalar                                                                   */
/* -------------------------------------------------------------------------- */

const closedFolios = folios.filter((f) => f.status === 'closed' && f.chargesTotal > 0);
closedFolios.slice(0, 180).forEach((folio, index) => {
  const reservation = reservations.find((r) => r.id === folio.reservationId)!;
  const company = folio.companyId ? companies.find((c) => c.id === folio.companyId) : undefined;
  const issueOffset = -differenceInCalendarDays(TODAY, addDays(TODAY, 0)) - rng.int(1, 30);
  const subtotal = folio.chargesTotal;
  const status = rng.weighted([
    ['paid', 62], ['issued', 14], ['partially_paid', 10], ['overdue', 10], ['draft', 4],
  ] as const);
  const paidAmount = status === 'paid' ? money(subtotal + folio.taxTotal)
    : status === 'partially_paid' ? money((subtotal + folio.taxTotal) * rng.float(0.2, 0.75))
      : 0;

  invoices.push({
    id: makeId('inv', index + 1),
    number: `MK2026${String(index + 1).padStart(6, '0')}`,
    type: company ? 'e_invoice' : 'e_archive',
    folioIds: [folio.id],
    reservationCode: folio.reservationCode,
    billTo: {
      name: company?.name ?? folio.guestName,
      taxOffice: company?.taxOffice,
      taxNumber: company?.taxNumber,
      address: company?.address ?? 'Antalya, Turkiye',
      email: company?.email ?? `${folio.guestName.toLowerCase().replace(/\s/g, '.')}@example.com`,
    },
    issueDate: dayIso(issueOffset),
    dueDate: dayIso(issueOffset + (company?.paymentTermDays ?? 0)),
    lines: [
      {
        description: `Konaklama hizmeti — ${reservation.nights} gece`,
        quantity: reservation.nights,
        unitPrice: money(reservation.roomsTotal / Math.max(1, reservation.nights)),
        taxRate: VAT_ACCOMMODATION,
        taxAmount: money(reservation.roomsTotal * 0.1),
        total: money(reservation.roomsTotal * 1.1),
      },
      ...(reservation.extrasTotal > 0
        ? [{
          description: 'Ekstra hizmetler',
          quantity: 1,
          unitPrice: reservation.extrasTotal,
          taxRate: 20,
          taxAmount: money(reservation.extrasTotal * 0.2),
          total: money(reservation.extrasTotal * 1.2),
        }]
        : []),
    ],
    subtotal,
    taxTotal: folio.taxTotal,
    grandTotal: money(subtotal + folio.taxTotal),
    paidAmount,
    balance: money(subtotal + folio.taxTotal - paidAmount),
    currency: 'TRY',
    status,
    eInvoiceUuid: status === 'draft' ? undefined : `${rng.int(10000000, 99999999)}-aaaa-bbbb-cccc-${rng.int(100000000000, 999999999999)}`,
    eInvoiceStatus: status === 'draft' ? 'not_sent' : rng.weighted([['accepted', 88], ['sent', 9], ['rejected', 3]] as const),
    ...audit,
  });
});

/* -------------------------------------------------------------------------- */
/* Kasa vardiyalari                                                            */
/* -------------------------------------------------------------------------- */

export const cashierShifts: CashierShift[] = Array.from({ length: 14 }, (_, index) => {
  const offset = -index;
  const isOpen = index === 0;
  const cash = money(rng.int(18, 62) * 1000);
  const card = money(rng.int(90, 260) * 1000);
  const transfer = money(rng.int(10, 80) * 1000);
  const counted = isOpen ? undefined : money(cash + rng.int(-350, 250));
  return {
    id: makeId('shift', index + 1),
    userId: users[2].id,
    userName: index % 2 === 0 ? users[2].fullName : users[3].fullName,
    openedAt: at(offset, 8),
    closedAt: isOpen ? undefined : at(offset, 23, 45),
    openingFloat: 5000,
    expectedCash: cash,
    countedCash: counted,
    variance: counted === undefined ? undefined : money(counted - cash),
    totalsByMethod: { cash, credit_card: card, bank_transfer: transfer, online: money(rng.int(20, 90) * 1000) },
    status: isOpen ? 'open' : 'closed',
    ...audit,
  } satisfies CashierShift;
});

export { reservations, folios, payments, invoices };
