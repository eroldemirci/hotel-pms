import { sleep } from '@/lib/utils';

/** Mock cevaplarina kucuk bir gecikme eklenir, yukleniyor durumlari gercekci gorunur. */
export async function mock<T>(factory: () => T, ms = 220): Promise<T> {
  await sleep(ms);
  return factory();
}

export function sortBy<T>(items: T[], key: keyof T | ((item: T) => unknown), dir: 'asc' | 'desc' = 'asc') {
  const get = typeof key === 'function' ? key : (item: T) => item[key];
  return [...items].sort((a, b) => {
    const av = get(a);
    const bv = get(b);
    if (av === bv) return 0;
    if (av === undefined || av === null) return 1;
    if (bv === undefined || bv === null) return -1;
    const result = av > bv ? 1 : -1;
    return dir === 'asc' ? result : -result;
  });
}

export function inRange(value: string, from?: string, to?: string) {
  if (from && value < from) return false;
  if (to && value > to) return false;
  return true;
}
