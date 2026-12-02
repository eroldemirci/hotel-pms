import type { CancellationPolicy, Property, RatePlan, Room, RoomType, Season } from '@/types';
import { makeId } from '@/lib/utils';
import { AMENITIES } from './pools';
import { TODAY_ISO, dayIso, nowIso, rng } from './context';

const audit = { createdAt: nowIso(), updatedAt: nowIso() };

export const property: Property = {
  id: 'prop-0001',
  name: 'Kestrel Bay Resort & Spa',
  legalName: 'Kestrel Bay Turizm A.S.',
  starRating: 5,
  address: 'Sahil Caddesi No 142, Konyaalti',
  city: 'Antalya',
  country: 'Turkiye',
  timezone: 'Europe/Istanbul',
  currency: 'TRY',
  taxNumber: '0000000000',
  checkInTime: '14:00',
  checkOutTime: '12:00',
  totalRooms: 120,
  phone: '+90 000 000 00 00',
  email: 'info@kestrelbay.example',
  nightAuditTime: '03:00',
  businessDate: TODAY_ISO,
  ...audit,
};

const ROOM_TYPE_SEED: [string, string, number, number, number, number, RoomType['bedType'], number][] = [
  // code, name, count, base rate, m2, max occupancy, bed type, beds
  ['STD', 'Standart Oda', 42, 2400, 24, 2, 'double', 1],
  ['SUP', 'Superior Oda', 30, 3200, 30, 3, 'queen', 1],
  ['DLX', 'Deluxe Deniz Manzarali', 24, 4100, 36, 3, 'king', 1],
  ['FAM', 'Aile Odasi', 12, 5200, 45, 5, 'twin', 3],
  ['JSU', 'Junior Suit', 8, 6800, 55, 3, 'king', 1],
  ['SUI', 'Deluxe Suit', 4, 9500, 78, 4, 'king', 2],
];

export const roomTypes: RoomType[] = ROOM_TYPE_SEED.map(
  ([code, name, count, price, size, maxOcc, bedType, bedCount], index) => ({
    id: makeId('rt', index + 1),
    code,
    name,
    description: `${name} — ${size} m2, ${maxOcc} kisiye kadar konaklama imkani sunar.`,
    baseOccupancy: Math.min(2, maxOcc),
    maxOccupancy: maxOcc,
    maxAdults: Math.min(maxOcc, 4),
    maxChildren: Math.max(0, maxOcc - 2),
    sizeSqm: size,
    bedType,
    bedCount,
    amenities: rng.picks(AMENITIES, rng.int(6, 10)),
    roomCount: count,
    basePrice: price,
    sortOrder: index,
    isActive: true,
    ...audit,
  }),
);

export const rooms: Room[] = (() => {
  const list: Room[] = [];
  // Lower floors get standard rooms, suites go on top.
  const queue: string[] = [];
  roomTypes.forEach((type) => {
    for (let i = 0; i < type.roomCount; i += 1) queue.push(type.id);
  });

  let cursor = 0;
  for (let floor = 1; floor <= 8; floor += 1) {
    for (let n = 1; n <= 15; n += 1) {
      const typeId = queue[cursor] ?? queue[queue.length - 1];
      cursor += 1;
      const type = roomTypes.find((t) => t.id === typeId)!;
      const outOfOrder = rng.bool(0.025);
      list.push({
        id: makeId('room', list.length + 1),
        number: `${floor}${String(n).padStart(2, '0')}`,
        floor,
        block: floor <= 4 ? 'A Blok' : 'B Blok',
        roomTypeId: type.id,
        roomTypeName: type.name,
        status: outOfOrder ? 'out_of_order' : 'vacant_clean',
        housekeepingStatus: 'clean',
        view: rng.weighted([
          ['sea', floor >= 5 ? 5 : 2],
          ['pool', 3],
          ['garden', 3],
          ['city', 2],
          ['inner', 1],
        ] as const),
        isSmoking: rng.bool(0.12),
        isAccessible: floor <= 2 && rng.bool(0.15),
        connectingRoomIds: [],
        isActive: true,
        outOfOrderUntil: outOfOrder ? dayIso(rng.int(2, 14)) : undefined,
        outOfOrderReason: outOfOrder
          ? rng.pick(['Banyo yenileme', 'Klima arizasi', 'Zemin kaplama', 'Su tesisati'])
          : undefined,
        ...audit,
      });
    }
  }

  for (let i = 0; i < list.length - 1; i += 1) {
    if (list[i].floor === list[i + 1].floor && rng.bool(0.18)) {
      list[i].connectingRoomIds = [list[i + 1].id];
      list[i + 1].connectingRoomIds = [list[i].id];
    }
  }
  return list;
})();

export const cancellationPolicies: CancellationPolicy[] = [
  {
    id: makeId('pol', 1),
    name: 'Esnek — 24 saat',
    description: 'Girise 24 saat kalana kadar ucretsiz iptal.',
    freeCancellationHours: 24,
    penaltyType: 'first_night',
    penaltyValue: 0,
    isActive: true,
    ...audit,
  },
  {
    id: makeId('pol', 2),
    name: 'Orta — 7 gun',
    description: 'Girise 7 gun kalana kadar ucretsiz, sonrasinda ilk gece ucreti kesilir.',
    freeCancellationHours: 168,
    penaltyType: 'first_night',
    penaltyValue: 0,
    isActive: true,
    ...audit,
  },
  {
    id: makeId('pol', 3),
    name: 'Iade edilemez',
    description: 'Rezervasyon iptal edilemez, tutarin tamami tahsil edilir.',
    freeCancellationHours: 0,
    penaltyType: 'full',
    penaltyValue: 100,
    isActive: true,
    ...audit,
  },
  {
    id: makeId('pol', 4),
    name: 'Kurumsal — 48 saat',
    description: 'Kurumsal anlasmali misafirler icin 48 saat oncesine kadar ucretsiz iptal.',
    freeCancellationHours: 48,
    penaltyType: 'percent',
    penaltyValue: 50,
    isActive: true,
    ...audit,
  },
];

export const ratePlans: RatePlan[] = [
  {
    id: makeId('rp', 1),
    code: 'BAR-BB',
    name: 'Gunluk Fiyat — Kahvaltili',
    description: 'Esnek iptal kosullu, kahvalti dahil standart fiyat.',
    boardType: 'BB',
    adjustmentPercent: 0,
    minStay: 1,
    advanceBookingDays: 0,
    cancellationPolicyId: makeId('pol', 1),
    isRefundable: true,
    channels: ['direct', 'website', 'booking_com', 'expedia'],
    isActive: true,
    ...audit,
  },
  {
    id: makeId('rp', 2),
    code: 'NR-BB',
    name: 'Erken Rezervasyon — Iade Edilemez',
    description: 'Pesin odemeli, iade edilemez. Baz fiyata gore yuzde 18 avantajli.',
    boardType: 'BB',
    adjustmentPercent: -18,
    minStay: 2,
    advanceBookingDays: 21,
    cancellationPolicyId: makeId('pol', 3),
    isRefundable: false,
    channels: ['direct', 'website', 'booking_com'],
    isActive: true,
    ...audit,
  },
  {
    id: makeId('rp', 3),
    code: 'HB-STD',
    name: 'Yarim Pansiyon',
    description: 'Kahvalti ve aksam yemegi dahil.',
    boardType: 'HB',
    adjustmentPercent: 22,
    minStay: 2,
    advanceBookingDays: 0,
    cancellationPolicyId: makeId('pol', 2),
    isRefundable: true,
    channels: ['direct', 'website', 'agency', 'booking_com'],
    isActive: true,
    ...audit,
  },
  {
    id: makeId('rp', 4),
    code: 'AI-ALL',
    name: 'Her Sey Dahil',
    description: 'Tum ogunler ve yerli icecekler dahil.',
    boardType: 'AI',
    adjustmentPercent: 58,
    minStay: 3,
    advanceBookingDays: 0,
    cancellationPolicyId: makeId('pol', 2),
    isRefundable: true,
    channels: ['direct', 'agency', 'tour_operator'],
    isActive: true,
    ...audit,
  },
  {
    id: makeId('rp', 5),
    code: 'CORP',
    name: 'Kurumsal Anlasmali',
    description: 'Sozlesmeli firmalara ozel sabit fiyat, cari hesaba islenir.',
    boardType: 'BB',
    adjustmentPercent: -12,
    minStay: 1,
    advanceBookingDays: 0,
    cancellationPolicyId: makeId('pol', 4),
    isRefundable: true,
    channels: ['corporate', 'direct'],
    isActive: true,
    ...audit,
  },
  {
    id: makeId('rp', 6),
    code: 'WKND',
    name: 'Hafta Sonu Kacamagi',
    description: 'Cuma-Pazar konaklamalarinda gecerli paket fiyat.',
    boardType: 'HB',
    adjustmentPercent: 8,
    minStay: 2,
    maxStay: 3,
    advanceBookingDays: 3,
    cancellationPolicyId: makeId('pol', 1),
    isRefundable: true,
    channels: ['direct', 'website'],
    isActive: true,
    ...audit,
  },
];

export const seasons: Season[] = [
  {
    id: makeId('sea', 1),
    name: 'Dusuk Sezon',
    startDate: dayIso(-240),
    endDate: dayIso(-150),
    color: '#94a3b8',
    priceMultiplier: 0.75,
    ...audit,
  },
  {
    id: makeId('sea', 2),
    name: 'Orta Sezon',
    startDate: dayIso(-149),
    endDate: dayIso(-70),
    color: '#38bdf8',
    priceMultiplier: 1.0,
    ...audit,
  },
  {
    id: makeId('sea', 3),
    name: 'Yuksek Sezon',
    startDate: dayIso(-69),
    endDate: dayIso(20),
    color: '#f59e0b',
    priceMultiplier: 1.45,
    ...audit,
  },
  {
    id: makeId('sea', 4),
    name: 'Sezon Sonu',
    startDate: dayIso(21),
    endDate: dayIso(90),
    color: '#34d399',
    priceMultiplier: 1.05,
    ...audit,
  },
];
