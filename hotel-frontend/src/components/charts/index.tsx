import type { ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Table2, ChartColumn } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCompact, formatMoney, formatNumber, formatPercent } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/primitives';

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

const AXIS_STYLE = { fill: 'var(--c-ink-subtle)', fontSize: 11 };

function formatValue(value: number, format: SeriesDef['format']) {
  switch (format) {
    case 'currency':
      return formatMoney(value);
    case 'percent':
      return formatPercent(value);
    case 'decimal':
      return formatNumber(value, 1);
    default:
      return formatNumber(value);
  }
}

function ChartTooltip({
  active,
  payload,
  label,
  series,
  labelFormatter,
}: {
  active?: boolean;
  payload?: { dataKey?: string | number; value?: number | string; name?: string }[];
  label?: string;
  series: SeriesDef[];
  labelFormatter?: (value: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 shadow-pop">
      <p className="text-xs font-medium text-ink mb-1.5">{labelFormatter && label ? labelFormatter(label) : label}</p>
      <div className="space-y-1">
        {payload.map((entry) => {
          const def = series.find((s) => s.key === entry.dataKey);
          if (!def) return null;
          return (
            <div key={def.key} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <span className="size-2 rounded-full" style={{ background: def.color }} />
                {def.label}
              </span>
              <span className="tabular font-medium text-ink">{formatValue(Number(entry.value ?? 0), def.format)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChartLegend({ series }: { series: SeriesDef[] }) {
  if (series.length < 2) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 pb-1">
      {series.map((item) => (
        <span key={item.key} className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
          <span className="size-2.5 rounded-sm" style={{ background: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function ChartCard({
  title,
  description,
  action,
  series,
  data,
  labelKey,
  labelFormatter,
  height = 280,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  series: SeriesDef[];
  data: Record<string, string | number>[];
  labelKey: string;
  labelFormatter?: (value: string) => string;
  height?: number;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation('common');
  const [view, setView] = useState<'chart' | 'table'>('chart');

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader
        title={title}
        description={description}
        action={
          <div className="flex items-center gap-2">
            {action}
            <button
              type="button"
              onClick={() => setView(view === 'chart' ? 'table' : 'chart')}
              title={view === 'chart' ? t('chart.showAsTable') : t('chart.showAsChart')}
              className="inline-flex size-8 items-center justify-center rounded-lg border border-line text-ink-muted hover:bg-surface-2 hover:text-ink"
            >
              {view === 'chart' ? <Table2 className="size-4" /> : <ChartColumn className="size-4" />}
            </button>
          </div>
        }
      />
      {view === 'chart' ? (
        <>
          <ChartLegend series={series} />
          <div className="px-2 pb-3 pt-1" style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
              {children as never}
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <div className="max-h-[340px] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface-2">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                  {t('chart.period')}
                </th>
                {series.map((item) => (
                  <th
                    key={item.key}
                    className="px-4 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    {item.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, index) => (
                <tr key={index} className="border-b border-line last:border-0">
                  <td className="px-4 py-2 text-ink">
                    {labelFormatter ? labelFormatter(String(row[labelKey])) : String(row[labelKey])}
                  </td>
                  {series.map((item) => (
                    <td key={item.key} className="px-4 py-2 text-right tabular text-ink">
                      {formatValue(Number(row[item.key] ?? 0), item.format)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export function TrendAreaChart({
  data,
  series,
  labelKey,
  labelFormatter,
  stacked = true,
}: {
  data: Record<string, string | number>[];
  series: SeriesDef[];
  labelKey: string;
  labelFormatter?: (value: string) => string;
  stacked?: boolean;
}) {
  return (
    <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
      <defs>
        {series.map((item) => (
          <linearGradient key={item.key} id={`grad-${item.key}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={item.color} stopOpacity={0.42} />
            <stop offset="100%" stopColor={item.color} stopOpacity={0.06} />
          </linearGradient>
        ))}
      </defs>
      <CartesianGrid vertical={false} stroke="var(--c-grid)" />
      <XAxis
        dataKey={labelKey}
        tick={AXIS_STYLE}
        tickLine={false}
        axisLine={false}
        tickFormatter={labelFormatter}
        minTickGap={24}
      />
      <YAxis
        tick={AXIS_STYLE}
        tickLine={false}
        axisLine={false}
        width={52}
        tickFormatter={(value) => formatCompact(Number(value))}
      />
      <Tooltip
        cursor={{ stroke: 'var(--c-line-strong)', strokeWidth: 1 }}
        content={<ChartTooltip series={series} labelFormatter={labelFormatter} />}
      />
      {series.map((item) => (
        <Area
          key={item.key}
          type="monotone"
          dataKey={item.key}
          stackId={stacked ? 'total' : undefined}
          stroke={item.color}
          strokeWidth={2}
          fill={`url(#grad-${item.key})`}
          activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--c-surface)' }}
        />
      ))}
    </AreaChart>
  );
}

export function TrendLineChart({
  data,
  series,
  labelKey,
  labelFormatter,
  yFormat,
}: {
  data: Record<string, string | number>[];
  series: SeriesDef[];
  labelKey: string;
  labelFormatter?: (value: string) => string;
  yFormat?: (value: number) => string;
}) {
  return (
    <LineChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke="var(--c-grid)" />
      <XAxis
        dataKey={labelKey}
        tick={AXIS_STYLE}
        tickLine={false}
        axisLine={false}
        tickFormatter={labelFormatter}
        minTickGap={24}
      />
      <YAxis
        tick={AXIS_STYLE}
        tickLine={false}
        axisLine={false}
        width={52}
        tickFormatter={(value) => (yFormat ? yFormat(Number(value)) : formatCompact(Number(value)))}
      />
      <Tooltip
        cursor={{ stroke: 'var(--c-line-strong)', strokeWidth: 1 }}
        content={<ChartTooltip series={series} labelFormatter={labelFormatter} />}
      />
      {series.map((item) => (
        <Line
          key={item.key}
          type="monotone"
          dataKey={item.key}
          stroke={item.color}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--c-surface)' }}
        />
      ))}
    </LineChart>
  );
}

export function SeriesBarChart({
  data,
  series,
  labelKey,
  labelFormatter,
  stacked = false,
  layout = 'horizontal',
}: {
  data: Record<string, string | number>[];
  series: SeriesDef[];
  labelKey: string;
  labelFormatter?: (value: string) => string;
  stacked?: boolean;
  layout?: 'horizontal' | 'vertical';
}) {
  const vertical = layout === 'vertical';
  return (
    <BarChart
      data={data}
      layout={layout}
      margin={{ top: 8, right: 16, left: vertical ? 8 : 4, bottom: 0 }}
      barCategoryGap="28%"
    >
      <CartesianGrid vertical={vertical} horizontal={!vertical} stroke="var(--c-grid)" />
      {vertical ? (
        <>
          <XAxis
            type="number"
            tick={AXIS_STYLE}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatCompact(Number(v))}
          />
          <YAxis type="category" dataKey={labelKey} tick={AXIS_STYLE} tickLine={false} axisLine={false} width={124} />
        </>
      ) : (
        <>
          <XAxis
            dataKey={labelKey}
            tick={AXIS_STYLE}
            tickLine={false}
            axisLine={false}
            tickFormatter={labelFormatter}
            minTickGap={16}
          />
          <YAxis
            tick={AXIS_STYLE}
            tickLine={false}
            axisLine={false}
            width={52}
            tickFormatter={(v) => formatCompact(Number(v))}
          />
        </>
      )}
      <Tooltip
        cursor={{ fill: 'var(--c-surface-2)' }}
        content={<ChartTooltip series={series} labelFormatter={labelFormatter} />}
      />
      {series.map((item) => (
        <Bar
          key={item.key}
          dataKey={item.key}
          stackId={stacked ? 'total' : undefined}
          fill={item.color}
          radius={vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]}
          stroke="var(--c-surface)"
          strokeWidth={stacked ? 2 : 0}
          maxBarSize={vertical ? 18 : 42}
        />
      ))}
    </BarChart>
  );
}

export function SharePieChart({
  data,
  nameKey,
  valueKey,
  format = 'currency',
  colors,
}: {
  data: Record<string, string | number>[];
  nameKey: string;
  valueKey: string;
  format?: SeriesDef['format'];
  /** Override the palette order, e.g. to give an "Other" slice a neutral color. */
  colors?: string[];
}) {
  const palette = colors ?? SERIES_COLORS;
  const series: SeriesDef[] = data.map((row, index) => ({
    key: String(row[nameKey]),
    label: String(row[nameKey]),
    color: palette[index % palette.length],
    format,
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const entry = payload[0];
            const color = series.find((s) => s.label === entry.name)?.color;
            return (
              <div className="rounded-lg border border-line bg-surface px-3 py-2 shadow-pop">
                <div className="flex items-center gap-2 text-xs">
                  <span className="size-2 rounded-full" style={{ background: color }} />
                  <span className="text-ink-muted">{entry.name}</span>
                  <span className="tabular font-medium text-ink">{formatValue(Number(entry.value ?? 0), format)}</span>
                </div>
              </div>
            );
          }}
        />
        <Legend
          verticalAlign="bottom"
          height={36}
          formatter={(value) => <span className="text-xs text-ink-muted">{value}</span>}
        />
        <Pie
          data={data}
          dataKey={valueKey}
          nameKey={nameKey}
          innerRadius="55%"
          outerRadius="80%"
          paddingAngle={2}
          stroke="var(--c-surface)"
          strokeWidth={2}
        >
          {data.map((_, index) => (
            <Cell key={index} fill={palette[index % palette.length]} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}

export function withColors(series: Omit<SeriesDef, 'color'>[]): SeriesDef[] {
  return series.map((item, index) => ({ ...item, color: SERIES_COLORS[index % SERIES_COLORS.length] }));
}
