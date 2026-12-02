import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Crown, ShieldBan, Users } from 'lucide-react';
import type { Guest } from '@/types';
import { guestsApi } from '@/api/services/catalog.service';
import { formatDate, formatMoney, maskIdentity } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { Avatar, Badge, Card, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { summaryApi } from '@/api/services/summary.service';

export default function GuestListPage() {
  const { t } = useTranslation(['guests', 'common']);
  const L = useLabels();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [tier, setTier] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['guests', page, search, tier],
    queryFn: () => guestsApi.list({ page, pageSize: 20, search, tier: tier || undefined }),
  });

  const columns: Column<Guest>[] = [
    {
      key: 'guest',
      header: t('common:fields.guest'),
      cell: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.fullName} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-medium text-ink">{row.fullName}</span>
              {row.vip ? <Crown className="size-3.5 text-gold" /> : null}
              {row.blacklisted ? <ShieldBan className="size-3.5 text-danger" /> : null}
            </div>
            <p className="truncate text-xs text-ink-subtle">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'country',
      header: t('columns.nationality'),
      hideBelow: 'md',
      cell: (row) => <span className="text-sm text-ink">{row.nationality}</span>,
    },
    {
      key: 'identity',
      header: t('columns.identity'),
      hideBelow: 'xl',
      cell: (row) => (
        <span className="text-xs text-ink-muted tabular" title={t('identityMasked')}>
          {maskIdentity(row.identityNumber)}
        </span>
      ),
    },
    {
      key: 'tier',
      header: t('columns.loyalty'),
      cell: (row) => (
        <div>
          <Badge tone={L.loyaltyTier.tone(row.loyaltyTier)} size="sm">
            {L.loyaltyTier.label(row.loyaltyTier)}
          </Badge>
          <p className="mt-0.5 text-[11px] text-ink-subtle tabular">{t('points', { count: row.loyaltyPoints })}</p>
        </div>
      ),
    },
    {
      key: 'stays',
      header: t('columns.stays'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => t('staysSummary', { stays: row.totalStays, nights: row.totalNights }),
    },
    {
      key: 'spend',
      header: t('columns.totalSpend'),
      align: 'right',
      cell: (row) => formatMoney(row.totalSpend, 'TRY', true),
    },
    {
      key: 'last',
      header: t('columns.lastStay'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => formatDate(row.lastStayDate),
    },
  ];

  const { data: summary } = useQuery({ queryKey: ['guests', 'summary'], queryFn: summaryApi.guests });
  const blacklisted = summary?.blacklisted ?? 0;

  return (
    <>
      <PageHeader title={t('list.title')} description={t('list.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('stats.registered')}
          value={summary?.total ?? 0}
          icon={<Users className="size-4" />}
          tone="brand"
        />
        <MiniStat label={t('stats.vip')} value={summary?.vip ?? 0} tone="warning" icon={<Crown className="size-4" />} />
        <MiniStat label={t('stats.marketingConsent')} value={summary?.marketingConsent ?? 0} tone="success" />
        <MiniStat
          label={t('stats.blacklisted')}
          value={blacklisted}
          tone={blacklisted ? 'danger' : 'success'}
          icon={<ShieldBan className="size-4" />}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-3">
          <Field label={t('common:actions.search')} className="sm:col-span-2">
            <SearchInput
              placeholder={t('list.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label={t('columns.loyalty')}>
            <Select
              value={tier}
              onChange={(event) => {
                setTier(event.target.value);
                setPage(1);
              }}
              placeholder={t('filters.allTiers')}
              options={L.loyaltyTier.options}
            />
          </Field>
        </div>

        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          rowKey={(row) => row.id}
          onRowClick={(row) => navigate(`/guests/${row.id}`)}
          emptyTitle={t('list.empty')}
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
    </>
  );
}
