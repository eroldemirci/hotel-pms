import { differenceInCalendarDays, format, formatDistanceToNow, parseISO } from 'date-fns';
import i18n from '@/i18n';
import { getLanguage } from '@/i18n/languages';

/** Aktif dile ait date-fns locale nesnesi. */
function dateLocale() {
  return getLanguage(i18n.resolvedLanguage ?? i18n.language).dateLocale;
}

/** Aktif dile ait Intl etiketi (tr-TR, en-US, ru-RU). */
export function intlLocale() {
  return getLanguage(i18n.resolvedLanguage ?? i18n.language).intlLocale;
}

export function toDate(value: string | Date) {
  return typeof value === 'string' ? parseISO(value) : value;
}

export function formatDate(value?: string | Date, pattern = 'dd MMM yyyy') {
  if (!value) return '-';
  return format(toDate(value), pattern, { locale: dateLocale() });
}

export function formatDateTime(value?: string | Date) {
  if (!value) return '-';
  return format(toDate(value), 'dd MMM yyyy HH:mm', { locale: dateLocale() });
}

export function formatTime(value?: string | Date) {
  if (!value) return '-';
  return format(toDate(value), 'HH:mm', { locale: dateLocale() });
}

export function formatRelative(value?: string | Date) {
  if (!value) return '-';
  return formatDistanceToNow(toDate(value), { addSuffix: true, locale: dateLocale() });
}

export function formatDayMonth(value: string | Date) {
  return format(toDate(value), 'd MMM', { locale: dateLocale() });
}

export function formatWeekday(value: string | Date) {
  return format(toDate(value), 'EEEEEE', { locale: dateLocale() });
}

export function formatMonthYear(value: string | Date) {
  return format(toDate(value), 'LLLL yyyy', { locale: dateLocale() });
}

export function nightsBetween(checkIn: string, checkOut: string) {
  return Math.max(0, differenceInCalendarDays(toDate(checkOut), toDate(checkIn)));
}

/** Formatter nesneleri dil + para birimi kombinasyonu basina onbelleklenir. */
const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: number, currency = 'TRY', compact = false) {
  const locale = intlLocale();
  const key = `${locale}-${currency}-${compact}`;
  if (!currencyFormatters.has(key)) {
    currencyFormatters.set(
      key,
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        notation: compact ? 'compact' : 'standard',
        maximumFractionDigits: compact ? 1 : 2,
        minimumFractionDigits: compact ? 0 : 2,
      }),
    );
  }
  return currencyFormatters.get(key)!.format(amount);
}

export function formatNumber(value: number, fractionDigits = 0) {
  return new Intl.NumberFormat(intlLocale(), {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatPercent(value: number, fractionDigits = 1) {
  return `${formatNumber(value, fractionDigits)}%`;
}

export function formatCompact(value: number) {
  return new Intl.NumberFormat(intlLocale(), { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/** Kimlik ve kart numaralarini KVKK uyumlu sekilde maskeler. */
export function maskIdentity(value: string, visible = 4) {
  if (!value) return '-';
  if (value.length <= visible) return value;
  return `${'*'.repeat(value.length - visible)}${value.slice(-visible)}`;
}

export function formatIban(iban: string) {
  return iban.replace(/(.{4})/g, '$1 ').trim();
}

/** Sureyi aktif dildeki kisa birimlerle yazar: 90 -> "1 sa 30 dk". */
export function formatDuration(minutes: number) {
  const hourUnit = i18n.t('units.hourShort', { ns: 'common' });
  const minuteUnit = i18n.t('units.minuteShort', { ns: 'common' });
  if (minutes < 60) return `${minutes} ${minuteUnit}`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} ${hourUnit} ${rest} ${minuteUnit}` : `${hours} ${hourUnit}`;
}

/** Aktif dile gore kucuk harfe cevirir; Turkce'de I/i ozel durumu icin gereklidir. */
export function lower(value: string) {
  return value.toLocaleLowerCase(intlLocale());
}
