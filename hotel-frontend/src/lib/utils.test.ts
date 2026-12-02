import { describe, expect, it } from 'vitest';
import { paginate, toCsv } from './utils';
import { sortBy } from '@/api/services/core';

describe('toCsv', () => {
  it('quotes values that contain the separator, quotes or newlines', () => {
    const csv = toCsv([
      { name: 'Plain', note: 'ok' },
      { name: 'Semi;colon', note: 'say "hi"' },
      { name: 'Multi\nline', note: null },
    ]);

    expect(csv.split('\n').slice(0, 3)).toEqual(['name;note', 'Plain;ok', '"Semi;colon";"say ""hi"""']);
    expect(csv).toContain('"Multi\nline";');
  });

  it('returns an empty string for no rows', () => {
    expect(toCsv([])).toBe('');
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 45 }, (_, i) => i);

  it('slices the requested page', () => {
    const result = paginate(items, 2, 20);
    expect(result.items).toEqual(items.slice(20, 40));
    expect(result).toMatchObject({ page: 2, total: 45, totalPages: 3 });
  });

  it('clamps an out-of-range page instead of returning nothing', () => {
    expect(paginate(items, 99, 20).page).toBe(3);
    expect(paginate(items, 0, 20).page).toBe(1);
  });

  it('reports one page for an empty list', () => {
    expect(paginate([], 1, 20)).toMatchObject({ items: [], totalPages: 1 });
  });
});

describe('sortBy', () => {
  it('keeps missing values last in both directions', () => {
    const rows = [{ v: 2 }, { v: undefined }, { v: 1 }, { v: null }, { v: 3 }];
    expect(sortBy(rows, 'v').map((r) => r.v)).toEqual([1, 2, 3, undefined, null]);
    expect(
      sortBy(rows, 'v', 'desc')
        .map((r) => r.v)
        .slice(0, 3),
    ).toEqual([3, 2, 1]);
  });

  it('does not mutate the input', () => {
    const rows = [{ v: 2 }, { v: 1 }];
    sortBy(rows, 'v');
    expect(rows[0].v).toBe(2);
  });
});
