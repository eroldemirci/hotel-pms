/**
 * Tohumlu rastgele sayi ureteci. Mock verinin her sayfa yenilemesinde
 * ayni kalmasini saglar, boylece ekranlar arasi tutarlilik bozulmaz.
 */
export function createRng(seed = 20260919) {
  let state = seed >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };

  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    float: (min: number, max: number, decimals = 2) => {
      const value = next() * (max - min) + min;
      return Number(value.toFixed(decimals));
    },
    bool: (probability = 0.5) => next() < probability,
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)],
    picks: <T>(items: readonly T[], count: number): T[] => {
      const pool = [...items];
      const out: T[] = [];
      for (let i = 0; i < count && pool.length; i += 1) {
        out.push(...pool.splice(Math.floor(next() * pool.length), 1));
      }
      return out;
    },
    /** Agirlikli secim: [[deger, agirlik], ...] */
    weighted: <T>(entries: readonly (readonly [T, number])[]): T => {
      const total = entries.reduce((acc, [, w]) => acc + w, 0);
      let roll = next() * total;
      for (const [value, weight] of entries) {
        roll -= weight;
        if (roll <= 0) return value;
      }
      return entries[entries.length - 1][0];
    },
  };
}

export type Rng = ReturnType<typeof createRng>;
