/**
 * Durum kodlarinin rozet tonu burada, metin karsiliklari ise
 * src/locales/<dil>/enums.json dosyalarinda tutulur.
 *
 * Kullanim:
 *   const L = useLabels();
 *   <Badge tone={L.reservationStatus.tone(row.status)}>{L.reservationStatus.label(row.status)}</Badge>
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'gold';

export interface ToneDict<T extends string> {
  group: string;
  tones: Record<T, Tone>;
  keys: T[];
  tone: (key?: string) => Tone;
}

function dict<T extends string>(group: string, tones: Record<T, Tone>): ToneDict<T> {
  const keys = Object.keys(tones) as T[];
  return {
    group,
    tones,
    keys,
    tone: (key) => (key && key in tones ? tones[key as T] : 'neutral'),
  };
}

export const reservationStatus = dict('reservationStatus', {
  inquiry: 'neutral',
  option: 'warning',
  confirmed: 'info',
  checked_in: 'success',
  checked_out: 'neutral',
  cancelled: 'danger',
  no_show: 'danger',
  waitlist: 'warning',
});

export const bookingSource = dict('bookingSource', {
  direct: 'brand',
  phone: 'neutral',
  walk_in: 'neutral',
  website: 'brand',
  booking_com: 'info',
  expedia: 'info',
  airbnb: 'danger',
  agency: 'gold',
  corporate: 'gold',
  tour_operator: 'gold',
});

export const roomStatus = dict('roomStatus', {
  vacant_clean: 'success',
  vacant_dirty: 'warning',
  occupied_clean: 'info',
  occupied_dirty: 'warning',
  inspected: 'brand',
  out_of_order: 'danger',
  out_of_service: 'neutral',
});

export const housekeepingStatus = dict('housekeepingStatus', {
  clean: 'success',
  dirty: 'warning',
  inspected: 'brand',
  pickup: 'info',
});

export const hkTaskStatus = dict('hkTaskStatus', {
  pending: 'neutral',
  in_progress: 'info',
  done: 'success',
  inspected: 'brand',
  blocked: 'danger',
});

export const hkTaskType = dict('hkTaskType', {
  departure_clean: 'warning',
  stayover_clean: 'info',
  deep_clean: 'brand',
  turndown: 'gold',
  inspection: 'neutral',
  linen_change: 'info',
});

export const workOrderStatus = dict('workOrderStatus', {
  open: 'warning',
  assigned: 'info',
  in_progress: 'info',
  on_hold: 'neutral',
  resolved: 'success',
  closed: 'neutral',
});

export const workOrderCategory = dict('workOrderCategory', {
  electrical: 'warning',
  plumbing: 'info',
  hvac: 'brand',
  furniture: 'gold',
  electronics: 'info',
  it: 'neutral',
  painting: 'neutral',
  other: 'neutral',
});

export const priority = dict('priority', {
  low: 'neutral',
  normal: 'info',
  high: 'warning',
  urgent: 'danger',
  critical: 'danger',
});

export const boardType = dict('boardType', {
  RO: 'neutral',
  BB: 'info',
  HB: 'brand',
  FB: 'gold',
  AI: 'success',
  UAI: 'success',
});

export const paymentMethod = dict('paymentMethod', {
  cash: 'success',
  credit_card: 'info',
  debit_card: 'info',
  bank_transfer: 'brand',
  online: 'brand',
  city_ledger: 'gold',
  voucher: 'gold',
  gift_card: 'gold',
});

export const paymentType = dict('paymentType', {
  prepaid: 'success',
  pay_at_hotel: 'info',
  city_ledger: 'gold',
  deposit: 'brand',
});

export const invoiceStatus = dict('invoiceStatus', {
  draft: 'neutral',
  issued: 'info',
  paid: 'success',
  partially_paid: 'warning',
  overdue: 'danger',
  cancelled: 'neutral',
});

export const folioStatus = dict('folioStatus', {
  open: 'info',
  closed: 'neutral',
  transferred: 'gold',
});

export const employeeStatus = dict('employeeStatus', {
  active: 'success',
  on_leave: 'warning',
  probation: 'info',
  notice_period: 'warning',
  terminated: 'neutral',
});

export const employmentType = dict('employmentType', {
  full_time: 'brand',
  part_time: 'info',
  seasonal: 'gold',
  intern: 'neutral',
  contractor: 'neutral',
});

export const leaveType = dict('leaveType', {
  annual: 'brand',
  sick: 'warning',
  unpaid: 'neutral',
  maternity: 'info',
  paternity: 'info',
  marriage: 'gold',
  bereavement: 'neutral',
  excuse: 'neutral',
});

export const requestStatus = dict('requestStatus', {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  cancelled: 'neutral',
});

export const shiftType = dict('shiftType', {
  morning: 'info',
  evening: 'gold',
  night: 'brand',
  split: 'warning',
  off: 'neutral',
});

export const attendanceStatus = dict('attendanceStatus', {
  present: 'success',
  absent: 'danger',
  late: 'warning',
  leave: 'info',
  holiday: 'gold',
  off: 'neutral',
});

export const loyaltyTier = dict('loyaltyTier', {
  none: 'neutral',
  silver: 'neutral',
  gold: 'gold',
  platinum: 'brand',
});

export const companyType = dict('companyType', {
  corporate: 'brand',
  travel_agency: 'gold',
  tour_operator: 'gold',
  ota: 'info',
});

export const folioCategory = dict('folioCategory', {
  room: 'brand',
  tax: 'neutral',
  city_tax: 'neutral',
  food_beverage: 'gold',
  minibar: 'gold',
  spa: 'info',
  laundry: 'info',
  telephone: 'neutral',
  transfer: 'info',
  extra_bed: 'neutral',
  late_checkout: 'warning',
  discount: 'success',
  payment: 'success',
  refund: 'danger',
  other: 'neutral',
});

export const purchaseOrderStatus = dict('purchaseOrderStatus', {
  draft: 'neutral',
  sent: 'info',
  partially_received: 'warning',
  received: 'success',
  cancelled: 'neutral',
});

export const journalStatus = dict('journalStatus', {
  draft: 'neutral',
  posted: 'success',
  reversed: 'danger',
});

export const accountType = dict('accountType', {
  asset: 'info',
  liability: 'warning',
  equity: 'brand',
  revenue: 'success',
  expense: 'danger',
});

export const expenseStatus = dict('expenseStatus', {
  pending: 'warning',
  approved: 'info',
  paid: 'success',
  rejected: 'danger',
});

export const syncStatus = dict('syncStatus', {
  ok: 'success',
  pending: 'warning',
  error: 'danger',
  disabled: 'neutral',
});

export const posOrderStatus = dict('posOrderStatus', {
  open: 'info',
  closed: 'success',
  voided: 'danger',
});

export const roomView = dict('roomView', {
  sea: 'info',
  garden: 'success',
  city: 'neutral',
  pool: 'brand',
  inner: 'neutral',
});

const DICTS = {
  reservationStatus,
  bookingSource,
  roomStatus,
  housekeepingStatus,
  hkTaskStatus,
  hkTaskType,
  workOrderStatus,
  workOrderCategory,
  priority,
  boardType,
  paymentMethod,
  paymentType,
  invoiceStatus,
  folioStatus,
  employeeStatus,
  employmentType,
  leaveType,
  requestStatus,
  shiftType,
  attendanceStatus,
  loyaltyTier,
  companyType,
  folioCategory,
  purchaseOrderStatus,
  journalStatus,
  accountType,
  expenseStatus,
  syncStatus,
  posOrderStatus,
  roomView,
} as const;

export type DictName = keyof typeof DICTS;

export interface LabelDict<T extends string> {
  /** Koda karsilik gelen cevrilmis metin. Bilinmeyen kod oldugu gibi dondurulur. */
  label: (key?: string) => string;
  tone: (key?: string) => Tone;
  /** Select ve filtre bilesenleri icin hazir secenek listesi. */
  options: { value: T; label: string }[];
  keys: T[];
}

type Labels = {
  [K in DictName]: (typeof DICTS)[K] extends ToneDict<infer T> ? LabelDict<T> : never;
};

type Translate = (key: string, options?: Record<string, unknown>) => string;

function bind<T extends string>(source: ToneDict<T>, t: Translate): LabelDict<T> {
  const label = (key?: string) => (key ? t(`${source.group}.${key}`, { defaultValue: key }) : '-');
  return {
    label,
    tone: source.tone,
    get options() {
      return source.keys.map((value) => ({ value, label: label(value) }));
    },
    keys: source.keys,
  };
}

function bindAll(t: Translate): Labels {
  const result: Record<string, unknown> = {};
  for (const [name, source] of Object.entries(DICTS)) {
    result[name] = bind(source as ToneDict<string>, t);
  }
  return result as Labels;
}

/** React bilesenlerinde kullanilir; dil degisiminde otomatik yeniden hesaplanir. */
export function useLabels(): Labels {
  const { t, i18n: instance } = useTranslation('enums');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => bindAll((key, options) => t(key, options) as string), [t, instance.language]);
}

/** React disinda (servis katmani, yardimci fonksiyonlar) kullanilir. */
export const labels: Labels = bindAll((key, options) => i18n.t(key, { ns: 'enums', ...options }) as string);
