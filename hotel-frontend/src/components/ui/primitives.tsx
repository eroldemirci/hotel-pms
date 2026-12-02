import type { HTMLAttributes, ReactNode } from 'react';
import { cn, initials, avatarTone } from '@/lib/utils';
import type { Tone } from '@/lib/labels';

/* -------------------------------------------------------------------------- */
/* Kart                                                                        */
/* -------------------------------------------------------------------------- */

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('bg-surface border border-line rounded-card shadow-soft', className)} {...props} />;
}

export function CardHeader({
  title,
  description,
  action,
  className,
  icon,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-5 py-4 border-b border-line', className)}>
      <div className="flex items-start gap-3 min-w-0">
        {icon ? <div className="mt-0.5 text-brand shrink-0">{icon}</div> : null}
        <div className="min-w-0">
          <h3 className="font-semibold text-ink leading-tight truncate">{title}</h3>
          {description ? <p className="text-sm text-ink-muted mt-1">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5', className)} {...props} />;
}

/* -------------------------------------------------------------------------- */
/* Rozet                                                                       */
/* -------------------------------------------------------------------------- */

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-surface-3 text-ink-muted',
  brand: 'bg-brand-soft text-brand-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
  info: 'bg-info-soft text-info-ink',
  gold: 'bg-gold-soft text-gold-ink',
};

const TONE_DOTS: Record<Tone, string> = {
  neutral: 'bg-ink-subtle',
  brand: 'bg-brand',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  gold: 'bg-gold',
};

export function Badge({
  tone = 'neutral',
  children,
  dot,
  className,
  size = 'md',
}: {
  tone?: Tone;
  children: ReactNode;
  dot?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {dot ? <span className={cn('size-1.5 rounded-full', TONE_DOTS[tone])} /> : null}
      {children}
    </span>
  );
}

export function StatusDot({ tone = 'neutral', className }: { tone?: Tone; className?: string }) {
  return <span className={cn('inline-block size-2 rounded-full', TONE_DOTS[tone], className)} />;
}

/* -------------------------------------------------------------------------- */
/* Avatar                                                                      */
/* -------------------------------------------------------------------------- */

export function Avatar({ name, size = 'md', className }: { name: string; size?: 'xs' | 'sm' | 'md' | 'lg'; className?: string }) {
  const box = {
    xs: 'size-6 text-[10px]',
    sm: 'size-8 text-xs',
    md: 'size-10 text-sm',
    lg: 'size-14 text-lg',
  }[size];
  return (
    <span
      className={cn('inline-flex items-center justify-center rounded-full font-semibold shrink-0', box, avatarTone(name), className)}
      title={name}
    >
      {initials(name)}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Ilerleme ve yukleniyor                                                      */
/* -------------------------------------------------------------------------- */

export function ProgressBar({
  value,
  tone = 'brand',
  className,
  showLabel,
}: {
  value: number;
  tone?: Tone;
  className?: string;
  showLabel?: boolean;
}) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="h-2 flex-1 rounded-full bg-surface-3 overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', TONE_DOTS[tone])} style={{ width: `${safe}%` }} />
      </div>
      {showLabel ? <span className="text-xs text-ink-muted tabular w-10 text-right">{Math.round(safe)}%</span> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-surface-3', className)} />;
}

export function LoadingRows({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-2 p-5', className)}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Bos durum                                                                   */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center px-6 py-14', className)}>
      {icon ? <div className="mb-3 text-ink-subtle">{icon}</div> : null}
      <p className="font-medium text-ink">{title}</p>
      {description ? <p className="text-sm text-ink-muted mt-1 max-w-sm">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Bolum basligi                                                               */
/* -------------------------------------------------------------------------- */

export function PageHeader({
  title,
  description,
  actions,
  breadcrumb,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  breadcrumb?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-5">
      <div className="min-w-0">
        {breadcrumb ? <div className="mb-1.5 text-xs text-ink-subtle">{breadcrumb}</div> : null}
        <h1 className="text-xl font-semibold text-ink tracking-tight sm:text-2xl">{title}</h1>
        {description ? <p className="text-sm text-ink-muted mt-1 max-w-2xl">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Etiket - deger ciftleri                                                     */
/* -------------------------------------------------------------------------- */

export function DataList({ items, columns = 2 }: { items: { label: string; value: ReactNode }[]; columns?: 1 | 2 | 3 }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-4', columns === 1 ? 'grid-cols-1' : columns === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs uppercase tracking-wide text-ink-subtle">{item.label}</dt>
          <dd className="text-sm text-ink mt-1 break-words">{item.value ?? '-'}</dd>
        </div>
      ))}
    </dl>
  );
}
