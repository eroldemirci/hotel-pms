import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EmptyState, Skeleton } from './primitives';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  align?: 'left' | 'right' | 'center';
  width?: string;
  /** Hide this column on narrow screens. */
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const HIDE_CLASSES = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell',
};

export function DataTable<T>({
  columns,
  rows,
  loading,
  rowKey,
  onRowClick,
  emptyTitle,
  emptyDescription,
  emptyAction,
  dense,
  className,
  footer,
}: {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  rowKey: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  dense?: boolean;
  className?: string;
  footer?: ReactNode;
}) {
  const { t } = useTranslation('common');
  const padding = dense ? 'px-3 py-2' : 'px-4 py-3';

  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full min-w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-line bg-surface-2/60">
            {columns.map((column) => (
              <th
                key={column.key}
                style={column.width ? { width: column.width } : undefined}
                className={cn(
                  'text-xs font-semibold uppercase tracking-wide text-ink-subtle whitespace-nowrap',
                  padding,
                  column.align === 'right' ? 'text-right' : column.align === 'center' ? 'text-center' : 'text-left',
                  column.hideBelow ? HIDE_CLASSES[column.hideBelow] : '',
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: 8 }, (_, index) => (
                <tr key={index} className="border-b border-line last:border-0">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(padding, column.hideBelow ? HIDE_CLASSES[column.hideBelow] : '')}
                    >
                      <Skeleton className="h-4 w-full" />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row, index) => (
                <tr
                  key={rowKey(row, index)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'border-b border-line last:border-0 transition-colors',
                    onRowClick ? 'cursor-pointer hover:bg-surface-2' : 'hover:bg-surface-2/50',
                  )}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        'text-ink align-middle',
                        padding,
                        column.align === 'right'
                          ? 'text-right tabular'
                          : column.align === 'center'
                            ? 'text-center'
                            : 'text-left',
                        column.hideBelow ? HIDE_CLASSES[column.hideBelow] : '',
                        column.className,
                      )}
                    >
                      {column.cell(row, index)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
        {footer ? <tfoot className="border-t-2 border-line bg-surface-2/60 font-medium">{footer}</tfoot> : null}
      </table>

      {!loading && rows.length === 0 ? (
        <EmptyState
          icon={<Inbox className="size-9" />}
          title={emptyTitle ?? t('table.empty')}
          description={emptyDescription}
          action={emptyAction}
        />
      ) : null}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
}) {
  const { t } = useTranslation('common');
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
      <p className="text-sm text-ink-muted tabular">{t('table.showingRange', { from, to, total })}</p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-sm text-ink disabled:opacity-40 hover:bg-surface-2"
        >
          <ChevronLeft className="size-4" />
          {t('actions.previous')}
        </button>
        <span className="px-3 text-sm text-ink-muted tabular">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-sm text-ink disabled:opacity-40 hover:bg-surface-2"
        >
          {t('actions.next')}
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
