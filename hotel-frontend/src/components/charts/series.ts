/**
 * Series colors come from CSS variables so they follow the theme. A series keeps
 * its color regardless of its position in the data.
 */
export const SERIES_COLORS = [
  'var(--c-chart-1)',
  'var(--c-chart-2)',
  'var(--c-chart-3)',
  'var(--c-chart-4)',
  'var(--c-chart-5)',
  'var(--c-chart-6)',
];

export interface SeriesDef {
  key: string;
  label: string;
  color?: string;
  format?: 'currency' | 'percent' | 'number' | 'decimal';
}

export function withColors(series: Omit<SeriesDef, 'color'>[]): SeriesDef[] {
  return series.map((item, index) => ({ ...item, color: SERIES_COLORS[index % SERIES_COLORS.length] }));
}
