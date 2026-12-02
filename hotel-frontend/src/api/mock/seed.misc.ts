import type {
  AppNotification, AuditLogEntry, ChannelSyncLog, GuestSatisfaction, ReportDefinition, SalesChannel,
} from '@/types';
import { makeId } from '@/lib/utils';
import { at, money, rng } from './context';
import { roomTypes } from './seed.property';
import { users } from './seed.people';

/* -------------------------------------------------------------------------- */
/* Satis kanallari                                                             */
/* -------------------------------------------------------------------------- */

const CHANNEL_SEED: [string, string, SalesChannel['type'], number][] = [
  ['BKG', 'Booking.com', 'ota', 17],
  ['EXP', 'Expedia', 'ota', 16],
  ['AIR', 'Airbnb', 'ota', 14],
  ['HTB', 'Hotelbeds', 'wholesaler', 22],
  ['AGD', 'Agoda', 'ota', 16],
  ['GOG', 'Google Hotel Ads', 'metasearch', 12],
  ['TRV', 'Trivago', 'metasearch', 10],
  ['WEB', 'Otel Web Sitesi', 'direct', 0],
  ['AMA', 'Amadeus GDS', 'gds', 18],
];

export const salesChannels: SalesChannel[] = CHANNEL_SEED.map(([code, name, type, commission], index) => {
  const connected = rng.bool(0.82) || type === 'direct';
  const syncStatus = !connected
    ? 'disabled'
    : rng.weighted([['ok', 74], ['pending', 14], ['error', 12]] as const);
  const mapped = connected ? rng.int(3, roomTypes.length) : 0;

  return {
    id: makeId('ch', index + 1),
    code,
    name,
    type,
    isConnected: connected,
    commissionRate: commission,
    lastSyncAt: connected ? at(0, rng.int(0, 12), rng.int(0, 59)) : undefined,
    syncStatus,
    syncError: syncStatus === 'error'
      ? rng.pick(['Kimlik dogrulama basarisiz', 'Oda tipi eslestirmesi eksik', 'Kanal API zaman asimi'])
      : undefined,
    mappedRoomTypes: mapped,
    totalRoomTypes: roomTypes.length,
    monthlyReservations: connected ? rng.int(12, 320) : 0,
    monthlyRevenue: connected ? money(rng.int(120, 2400) * 1000) : 0,
  } satisfies SalesChannel;
});

export const channelSyncLogs: ChannelSyncLog[] = Array.from({ length: 90 }, (_, index) => {
  const channel = rng.pick(salesChannels.filter((c) => c.isConnected));
  const status = rng.weighted([['success', 80], ['partial', 12], ['failed', 8]] as const);
  const type = rng.pick(['rates', 'availability', 'reservations', 'restrictions'] as const);
  return {
    id: makeId('csl', index + 1),
    channelId: channel.id,
    channelName: channel.name,
    at: at(-rng.int(0, 6), rng.int(0, 23), rng.int(0, 59)),
    direction: type === 'reservations' ? 'pull' : 'push',
    type,
    status,
    affectedDates: rng.int(1, 365),
    message: status === 'success'
      ? 'Gonderim tamamlandi'
      : status === 'partial'
        ? 'Bazi tarihler reddedildi, tekrar denenecek'
        : rng.pick(['Kanal servisi yanit vermedi', 'Gecersiz fiyat formati', 'Yetki hatasi']),
  } satisfies ChannelSyncLog;
});

/* -------------------------------------------------------------------------- */
/* Misafir memnuniyeti                                                         */
/* -------------------------------------------------------------------------- */

export const guestSatisfaction: GuestSatisfaction[] = [
  {
    source: 'Booking.com', score: 8.9, maxScore: 10, reviewCount: 1847, change: 0.2,
    categories: [
      { name: 'Temizlik', score: 9.2 }, { name: 'Konfor', score: 9.0 },
      { name: 'Konum', score: 9.4 }, { name: 'Personel', score: 9.1 },
      { name: 'Fiyat/Performans', score: 8.3 }, { name: 'Wi-Fi', score: 8.1 },
    ],
  },
  {
    source: 'Google', score: 4.5, maxScore: 5, reviewCount: 2310, change: 0.1,
    categories: [
      { name: 'Genel', score: 4.5 }, { name: 'Oda', score: 4.4 },
      { name: 'Hizmet', score: 4.6 }, { name: 'Konum', score: 4.8 },
    ],
  },
  {
    source: 'TripAdvisor', score: 4.3, maxScore: 5, reviewCount: 964, change: -0.1,
    categories: [
      { name: 'Temizlik', score: 4.5 }, { name: 'Servis', score: 4.4 },
      { name: 'Deger', score: 4.0 }, { name: 'Uyku kalitesi', score: 4.3 },
    ],
  },
  {
    source: 'Ic Anket', score: 9.1, maxScore: 10, reviewCount: 512, change: 0.4,
    categories: [
      { name: 'Check-in deneyimi', score: 9.3 }, { name: 'Kahvalti', score: 8.8 },
      { name: 'Kat hizmetleri', score: 9.2 }, { name: 'Spa', score: 9.0 },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Rapor tanimlari                                                             */
/* -------------------------------------------------------------------------- */

export const reportDefinitions: ReportDefinition[] = [
  { key: 'daily-flash', category: 'front_office', permission: 'report:view', parameters: [{ key: 'date', type: 'date' }], formats: ['pdf', 'xlsx'] },
  { key: 'arrivals', category: 'front_office', permission: 'reservation:view', parameters: [{ key: 'date', type: 'date' }], formats: ['pdf', 'csv'] },
  { key: 'departures', category: 'front_office', permission: 'reservation:view', parameters: [{ key: 'date', type: 'date' }], formats: ['pdf', 'csv'] },
  { key: 'in-house', category: 'front_office', permission: 'reservation:view', parameters: [], formats: ['pdf', 'csv'] },
  { key: 'manager-flash', category: 'revenue', permission: 'report:view', parameters: [{ key: 'range', type: 'date_range' }], formats: ['pdf', 'xlsx'] },
  { key: 'pace', category: 'revenue', permission: 'report:view', parameters: [{ key: 'range', type: 'date_range' }], formats: ['xlsx'] },
  { key: 'forecast', category: 'revenue', permission: 'report:view', parameters: [{ key: 'days', type: 'select' }], formats: ['pdf', 'xlsx'] },
  { key: 'source-production', category: 'revenue', permission: 'report:view', parameters: [{ key: 'range', type: 'date_range' }], formats: ['xlsx', 'csv'] },
  { key: 'housekeeping-productivity', category: 'housekeeping', permission: 'housekeeping:view', parameters: [{ key: 'range', type: 'date_range' }], formats: ['pdf', 'xlsx'] },
  { key: 'room-status', category: 'housekeeping', permission: 'room:view', parameters: [], formats: ['pdf'] },
  { key: 'trial-balance', category: 'finance', permission: 'accounting:view', parameters: [{ key: 'period', type: 'select' }], formats: ['pdf', 'xlsx'] },
  { key: 'income-statement', category: 'finance', permission: 'accounting:view', parameters: [{ key: 'period', type: 'select' }], formats: ['pdf', 'xlsx'] },
  { key: 'aging', category: 'finance', permission: 'accounting:view', parameters: [{ key: 'date', type: 'date' }], formats: ['xlsx'] },
  { key: 'cashier-audit', category: 'finance', permission: 'billing:view', parameters: [{ key: 'range', type: 'date_range' }], formats: ['pdf', 'csv'] },
  { key: 'payroll-summary', category: 'hr', permission: 'hr:payroll', parameters: [{ key: 'period', type: 'select' }], formats: ['pdf', 'xlsx'] },
  { key: 'attendance', category: 'hr', permission: 'hr:view', parameters: [{ key: 'range', type: 'date_range' }], formats: ['xlsx', 'csv'] },
  { key: 'stock-valuation', category: 'inventory', permission: 'inventory:view', parameters: [{ key: 'warehouse', type: 'select' }], formats: ['xlsx'] },
  { key: 'consumption', category: 'inventory', permission: 'inventory:view', parameters: [{ key: 'range', type: 'date_range' }], formats: ['xlsx', 'csv'] },
];

/* -------------------------------------------------------------------------- */
/* Bildirimler ve denetim kaydi                                                */
/* -------------------------------------------------------------------------- */

const NOTIFICATION_SEED: [AppNotification['type'], string, string, string][] = [
  ['reservation', 'Yeni rezervasyon', 'Booking.com uzerinden 3 gecelik yeni rezervasyon geldi.', '/rezervasyonlar'],
  ['reservation', 'Iptal bildirimi', 'RSV-2026-00412 numarali rezervasyon iptal edildi.', '/rezervasyonlar'],
  ['housekeeping', 'Temizlik tamamlandi', '512 numarali oda kontrol icin hazir.', '/kat-hizmetleri'],
  ['maintenance', 'Kritik ariza', '308 numarali odada klima arizasi bildirildi.', '/teknik-servis'],
  ['billing', 'Yuksek bakiye uyarisi', '214 numarali odanin bakiyesi kredi limitini asti.', '/muhasebe/folyolar'],
  ['hr', 'Izin talebi', 'Kat hizmetlerinden 3 yeni izin talebi onayinizi bekliyor.', '/personel/izinler'],
  ['system', 'Gece denetimi tamamlandi', 'Is gunu basariyla ilerletildi, 84 oda ucreti islendi.', '/on-buro/gece-denetimi'],
  ['billing', 'Kanal komisyon faturasi', 'Expedia komisyon faturasi muhasebeye dustu.', '/muhasebe/giderler'],
];

export const notifications: AppNotification[] = NOTIFICATION_SEED.map(([type, title, body, href], index) => ({
  id: makeId('ntf', index + 1),
  type,
  title,
  body,
  createdAt: at(0, rng.int(0, 20), rng.int(0, 59)),
  read: index > 3,
  href,
}));

const AUDIT_ACTIONS: [string, string, string][] = [
  ['reservation.create', 'Reservation', 'Yeni rezervasyon olusturuldu'],
  ['reservation.cancel', 'Reservation', 'Rezervasyon iptal edildi'],
  ['frontdesk.checkin', 'RoomStay', 'Misafir girisi yapildi'],
  ['frontdesk.checkout', 'RoomStay', 'Misafir cikisi yapildi'],
  ['billing.post', 'Folio', 'Folyoya harcama islendi'],
  ['billing.void', 'FolioItem', 'Folyo kalemi iptal edildi'],
  ['rate.update', 'RateCalendar', 'Fiyat takviminde toplu guncelleme yapildi'],
  ['user.update', 'User', 'Kullanici yetkileri degistirildi'],
  ['accounting.post', 'JournalEntry', 'Yevmiye fisi muhasebelestirildi'],
  ['hr.payroll', 'PayrollRun', 'Bordro hesaplamasi onaylandi'],
  ['room.status', 'Room', 'Oda durumu guncellendi'],
  ['inventory.update', 'InventoryItem', 'Stok sayimi kaydedildi'],
];

export const auditLog: AuditLogEntry[] = Array.from({ length: 160 }, (_, index) => {
  const [action, entity, summary] = rng.pick(AUDIT_ACTIONS);
  const user = rng.pick(users);
  return {
    id: makeId('aud', index + 1),
    at: at(-rng.int(0, 14), rng.int(0, 23), rng.int(0, 59)),
    userId: user.id,
    userName: user.fullName,
    action,
    entity,
    entityId: makeId('ent', rng.int(1, 900)),
    summary,
    ip: `10.0.${rng.int(0, 4)}.${rng.int(2, 250)}`,
  } satisfies AuditLogEntry;
}).sort((a, b) => b.at.localeCompare(a.at));
