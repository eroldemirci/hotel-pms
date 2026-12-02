import { addDays, addMinutes, format, startOfDay, subDays } from 'date-fns';
import { createRng } from './rng';

export const rng = createRng(20260919);

/** Sistemin is gunu. Tum mock veri bu tarihe gore uretilir. */
export const TODAY = startOfDay(new Date());

export const iso = (date: Date) => format(date, 'yyyy-MM-dd');
export const isoTime = (date: Date) => date.toISOString();

export const day = (offset: number) => addDays(TODAY, offset);
export const dayIso = (offset: number) => iso(day(offset));

export const TODAY_ISO = iso(TODAY);

/** Gun icinde belirli bir saate karsilik gelen zaman damgasi. */
export const at = (offset: number, hour: number, minute = 0) =>
  isoTime(addMinutes(addDays(TODAY, offset), hour * 60 + minute));

export const pastDate = (maxDaysAgo: number) => iso(subDays(TODAY, rng.int(1, maxDaysAgo)));

export const nowIso = () => new Date().toISOString();

export const money = (value: number) => Math.round(value * 100) / 100;

/** Sezonluk fiyat carpani: yaz aylari yuksek, kis aylari dusuk. */
export function seasonMultiplier(date: Date) {
  const month = date.getMonth();
  const table = [0.72, 0.72, 0.8, 0.9, 1.05, 1.25, 1.45, 1.5, 1.25, 1.0, 0.82, 0.88];
  const weekendBoost = [0, 6].includes(date.getDay()) ? 1.12 : 1;
  return table[month] * weekendBoost;
}
