import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatMoney, formatNumber, formatPercent } from '@/lib/format';
import type { KpiComparison } from '@/types';
import { Card, Skeleton } from '@/components/ui/primitives';

export function formatMetric(value: number, format: KpiComparison['format']) {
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

export function StatCard({
  label,
  value,
  hint,
  icon,
  delta,
  deltaGood,
  loading,
  accent,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  /** Percent change vs. the previous period. */
  delta?: number;
  /** Whether an increase is good news. Not true for cancellations. */
  deltaGood?: boolean;
  loading?: boolean;
  accent?: 'brand' | 'gold' | 'info' | 'success' | 'warning' | 'danger';
  className?: string;
}) {
  const accentClass = {
    brand: 'bg-brand-soft text-brand-ink',
    gold: 'bg-gold-soft text-gold-ink',
    info: 'bg-info-soft text-info-ink',
    success: 'bg-success-soft text-success-ink',
    warning: 'bg-warning-soft text-warning-ink',
    danger: 'bg-danger-soft text-danger-ink',
  }[accent ?? 'brand'];

  const positive = (delta ?? 0) > 0.5;
  const negative = (delta ?? 0) < -0.5;
  const good = positive === (deltaGood ?? true);
  const deltaTone = !positive && !negative ? 'text-ink-subtle' : good ? 'text-success' : 'text-danger';

  return (
    <Card className={cn('p-4', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-ink-muted">{label}</p>
        {icon ? (
          <span className={cn('inline-flex size-8 items-center justify-center rounded-lg shrink-0', accentClass)}>
            {icon}
          </span>
        ) : null}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-24" />
      ) : (
        <p className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular">{value}</p>
      )}
      <div className="mt-1.5 flex items-center gap-2 min-h-5">
        {delta !== undefined && !loading ? (
          <span className={cn('inline-flex items-center gap-0.5 text-xs font-medium tabular', deltaTone)}>
            {positive ? (
              <ArrowUpRight className="size-3.5" />
            ) : negative ? (
              <ArrowDownRight className="size-3.5" />
            ) : (
              <Minus className="size-3.5" />
            )}
            {formatPercent(Math.abs(delta))}
          </span>
        ) : null}
        {hint ? <span className="text-xs text-ink-subtle truncate">{hint}</span> : null}
      </div>
    </Card>
  );
}

export function MiniStat({
  label,
  value,
  tone = 'neutral',
  icon,
}: {
  label: string;
  value: ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand' | 'gold';
  icon?: ReactNode;
}) {
  const toneClass = {
    neutral: 'text-ink',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
    info: 'text-info',
    brand: 'text-brand',
    gold: 'text-gold',
  }[tone];

  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3.5 py-2.5">
      {icon ? <span className="text-ink-subtle shrink-0">{icon}</span> : null}
      <div className="min-w-0">
        <p className="text-xs text-ink-subtle truncate">{label}</p>
        <p className={cn('text-base font-semibold tabular', toneClass)}>{value}</p>
      </div>
    </div>
  );
}
