import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CalendarCheck2, CalendarX2, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import type { LeaveRequest } from '@/types';
import { hrApi } from '@/api/services/hr.service';
import { formatDate, lower } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { summaryApi } from '@/api/services/summary.service';
import { navBadgesQuery } from '@/api/queries';
import { Badge, Card, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Select, Textarea } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

export default function LeavesPage() {
  const { t } = useTranslation(['hr', 'common']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('pending');
  const [type, setType] = useState('');
  const [decision, setDecision] = useState<{ leave: LeaveRequest; next: 'approved' | 'rejected' } | null>(null);
  const [note, setNote] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['leaves', page, search, status, type],
    queryFn: () => hrApi.leaves({ page, pageSize: 20, search, status: status || undefined, type: type || undefined }),
  });

  const decideMutation = useMutation({
    mutationFn: () => hrApi.decideLeave(decision!.leave.id, { status: decision!.next, note }),
    onSuccess: (leave) => {
      toast.success(
        t('leaves.decided', { employee: leave.employeeName, status: lower(L.requestStatus.label(leave.status)) }),
      );
      setDecision(null);
      setNote('');
      void queryClient.invalidateQueries({ queryKey: ['leaves'] });
      void queryClient.invalidateQueries({ queryKey: navBadgesQuery.queryKey });
    },
  });

  const { data: summary } = useQuery({ queryKey: ['leaves', 'summary'], queryFn: summaryApi.leaves });
  const pendingCount = summary?.pending ?? 0;

  const columns: Column<LeaveRequest>[] = [
    {
      key: 'employee',
      header: t('common:fields.employee'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.employeeName}</p>
          <p className="truncate text-xs text-ink-subtle">{row.departmentName}</p>
        </div>
      ),
    },
    {
      key: 'code',
      header: t('leaves.requestNo'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-xs tabular text-ink-muted">{row.code}</span>,
    },
    {
      key: 'type',
      header: t('leaves.leaveType'),
      cell: (row) => (
        <Badge tone={L.leaveType.tone(row.type)} size="sm">
          {L.leaveType.label(row.type)}
        </Badge>
      ),
    },
    {
      key: 'dates',
      header: t('common:fields.date'),
      cell: (row) => (
        <div>
          <p className="text-sm text-ink tabular">
            {formatDate(row.startDate, 'dd MMM')} - {formatDate(row.endDate, 'dd MMM yyyy')}
          </p>
          <p className="text-xs text-ink-subtle">
            {row.days} {t('common:units.day', { count: row.days })}
          </p>
        </div>
      ),
    },
    {
      key: 'reason',
      header: t('leaves.reason'),
      hideBelow: 'lg',
      cell: (row) => <span className="text-sm text-ink-muted">{row.reason}</span>,
    },
    {
      key: 'covering',
      header: t('leaves.coveredBy'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-sm text-ink-muted">{row.coveringEmployeeName ?? '—'}</span>,
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <Badge tone={L.requestStatus.tone(row.status)} dot>
          {L.requestStatus.label(row.status)}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      cell: (row) =>
        row.status === 'pending' ? (
          <div className="flex justify-end gap-1">
            <Button
              size="xs"
              variant="success"
              icon={<Check className="size-3.5" />}
              onClick={() => setDecision({ leave: row, next: 'approved' })}
            >
              {t('common:actions.approve')}
            </Button>
            <Button
              size="xs"
              variant="outline"
              icon={<X className="size-3.5" />}
              onClick={() => setDecision({ leave: row, next: 'rejected' })}
            >
              {t('common:actions.reject')}
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader title={t('leaves.title')} description={t('leaves.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('leaves.stats.pending')}
          value={pendingCount}
          tone={pendingCount ? 'warning' : 'success'}
          icon={<CalendarCheck2 className="size-4" />}
        />
        <MiniStat label={t('leaves.stats.approved')} value={summary?.approved ?? 0} tone="success" />
        <MiniStat label={t('leaves.stats.upcoming')} value={summary?.upcoming ?? 0} tone="info" />
        <MiniStat
          label={t('leaves.stats.totalDays')}
          value={summary?.approvedDays ?? 0}
          tone="neutral"
          icon={<CalendarX2 className="size-4" />}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-3">
          <Field label={t('common:actions.search')}>
            <SearchInput
              placeholder={t('leaves.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label={t('common:fields.status')}>
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              placeholder={t('allStatuses')}
              options={L.requestStatus.options}
            />
          </Field>
          <Field label={t('leaves.leaveType')}>
            <Select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              placeholder={t('leaves.allTypes')}
              options={L.leaveType.options}
            />
          </Field>
        </div>

        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          rowKey={(row) => row.id}
          emptyTitle={t('leaves.empty')}
        />

        {data ? (
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
            onChange={setPage}
          />
        ) : null}
      </Card>

      <ConfirmDialog
        open={Boolean(decision)}
        onClose={() => setDecision(null)}
        onConfirm={() => decideMutation.mutate()}
        loading={decideMutation.isPending}
        tone={decision?.next === 'approved' ? 'primary' : 'danger'}
        confirmLabel={decision?.next === 'approved' ? t('common:actions.approve') : t('common:actions.reject')}
        title={decision?.next === 'approved' ? t('leaves.approveTitle') : t('leaves.rejectTitle')}
        message={
          decision ? (
            <>
              <p>
                {t('leaves.decisionSummary', {
                  employee: decision.leave.employeeName,
                  from: formatDate(decision.leave.startDate),
                  to: formatDate(decision.leave.endDate),
                  days: decision.leave.days,
                  type: lower(L.leaveType.label(decision.leave.type)),
                })}
              </p>
              <Field className="mt-4" label={t('leaves.decisionNote')}>
                <Textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t('leaves.decisionNotePlaceholder')}
                />
              </Field>
            </>
          ) : null
        }
      />
    </>
  );
}
