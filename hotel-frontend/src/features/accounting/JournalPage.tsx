import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BookOpenCheck, CircleCheck, ScrollText } from 'lucide-react';
import { toast } from 'sonner';
import type { JournalEntry } from '@/types';
import { accountingApi } from '@/api/services/accounting.service';
import { dayIso } from '@/lib/dates';
import { formatDate, formatDateTime, formatMoney } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { translateError } from '@/lib/errors';
import { summaryApi } from '@/api/services/summary.service';
import { Badge, Card, CardHeader, DataList, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Drawer } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

export default function JournalPage() {
  const { t } = useTranslation(['accounting', 'common']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const sourceLabel = (source: string) => t(`journal.sources.${source}`, { defaultValue: source });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState(dayIso(-60));
  const [to, setTo] = useState(dayIso(0));
  const [selected, setSelected] = useState<JournalEntry | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['journal', page, search, status, from, to],
    queryFn: () => accountingApi.journalEntries({ page, pageSize: 20, search, status: status || undefined, from, to }),
  });

  const postMutation = useMutation({
    mutationFn: (id: string) => accountingApi.postEntry(id),
    onSuccess: (entry) => {
      toast.success(t('journal.posted', { number: entry.number }));
      setSelected(entry);
      void queryClient.invalidateQueries({ queryKey: ['journal'] });
    },
    onError: (error) => toast.error(translateError(error, t('journal.postFailed'))),
  });

  const { data: summary } = useQuery({ queryKey: ['journal', 'summary'], queryFn: summaryApi.journal });
  const drafts = summary?.drafts ?? 0;
  const unbalanced = summary?.unbalanced ?? 0;

  const columns: Column<JournalEntry>[] = [
    {
      key: 'number',
      header: t('journal.entryNo'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink tabular">{row.number}</p>
          <p className="text-xs text-ink-subtle">{formatDate(row.date)}</p>
        </div>
      ),
    },
    {
      key: 'description',
      header: t('common:fields.description'),
      cell: (row) => <span className="text-sm text-ink">{row.description}</span>,
    },
    {
      key: 'source',
      header: t('journal.source'),
      hideBelow: 'md',
      cell: (row) => (
        <Badge tone="neutral" size="sm">
          {sourceLabel(row.sourceType)}
        </Badge>
      ),
    },
    { key: 'lines', header: t('journal.lines'), align: 'center', hideBelow: 'xl', cell: (row) => row.lines.length },
    { key: 'debit', header: t('journal.debit'), align: 'right', cell: (row) => formatMoney(row.debitTotal) },
    {
      key: 'credit',
      header: t('journal.credit'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => formatMoney(row.creditTotal),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <Badge tone={L.journalStatus.tone(row.status)}>{L.journalStatus.label(row.status)}</Badge>
          {!row.isBalanced ? (
            <Badge tone="danger" size="sm">
              {t('journal.unbalanced')}
            </Badge>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('journal.title')} description={t('journal.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('journal.stats.total')}
          value={summary?.total ?? 0}
          icon={<ScrollText className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('journal.stats.posted')}
          value={summary?.postedCount ?? 0}
          icon={<CircleCheck className="size-4" />}
          tone="success"
        />
        <MiniStat label={t('journal.stats.drafts')} value={drafts} tone={drafts ? 'warning' : 'success'} />
        <MiniStat
          label={t('journal.stats.postedAmount')}
          value={formatMoney(summary?.postedAmount ?? 0, 'TRY', true)}
          tone="info"
        />
      </div>

      {unbalanced > 0 ? (
        <Card className="mb-4 border-danger/40 bg-danger-soft p-4 text-sm text-danger-ink">
          {t('journal.unbalancedWarning', { count: unbalanced })}
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-4">
          <Field label={t('common:actions.search')}>
            <SearchInput
              placeholder={t('journal.searchPlaceholder')}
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
              options={L.journalStatus.options}
            />
          </Field>
          <Field label={t('common:fields.startDate')}>
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </Field>
          <Field label={t('common:fields.endDate')}>
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </Field>
        </div>

        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          rowKey={(row) => row.id}
          onRowClick={setSelected}
          emptyTitle={t('journal.empty')}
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

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.number ?? ''}
        description={selected?.description}
        width="md"
        footer={
          selected?.status === 'draft' ? (
            <Button
              icon={<BookOpenCheck className="size-4" />}
              loading={postMutation.isPending}
              disabled={!selected.isBalanced}
              onClick={() => postMutation.mutate(selected.id)}
            >
              {t('journal.postAction')}
            </Button>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge tone={L.journalStatus.tone(selected.status)} dot>
                {L.journalStatus.label(selected.status)}
              </Badge>
              <Badge tone="neutral">{sourceLabel(selected.sourceType)}</Badge>
              <Badge tone={selected.isBalanced ? 'success' : 'danger'}>
                {selected.isBalanced ? t('journal.balanced') : t('journal.unbalanced')}
              </Badge>
            </div>

            <DataList
              columns={2}
              items={[
                { label: t('common:fields.date'), value: formatDate(selected.date) },
                { label: t('journal.period'), value: selected.period },
                { label: t('journal.postedBy'), value: selected.postedByName ?? '—' },
                { label: t('journal.postedAt'), value: selected.postedAt ? formatDateTime(selected.postedAt) : '—' },
              ]}
            />

            <Card className="overflow-hidden">
              <CardHeader title={t('journal.entryLines')} />
              <table className="w-full text-sm">
                <thead className="bg-surface-2">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('account')}
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('journal.debit')}
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      {t('journal.credit')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selected.lines.map((line) => (
                    <tr key={line.id} className="border-t border-line">
                      <td className="px-3 py-2">
                        <p className="text-ink">
                          <span className="tabular text-ink-muted">{line.accountCode}</span> {line.accountName}
                        </p>
                        {line.costCenterName ? (
                          <p className="text-[11px] text-ink-subtle">{line.costCenterName}</p>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 text-right tabular text-ink">
                        {line.debit ? formatMoney(line.debit) : '—'}
                      </td>
                      <td className="px-3 py-2 text-right tabular text-ink">
                        {line.credit ? formatMoney(line.credit) : '—'}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-line bg-surface-2 font-semibold">
                    <td className="px-3 py-2 text-ink">{t('common:fields.total')}</td>
                    <td className="px-3 py-2 text-right tabular text-ink">{formatMoney(selected.debitTotal)}</td>
                    <td className="px-3 py-2 text-right tabular text-ink">{formatMoney(selected.creditTotal)}</td>
                  </tr>
                </tbody>
              </table>
            </Card>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
