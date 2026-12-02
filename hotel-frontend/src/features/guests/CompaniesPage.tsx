import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Building2, Handshake, Percent, Wallet } from 'lucide-react';
import type { Company } from '@/types';
import { guestsApi } from '@/api/services/catalog.service';
import { formatMoney, formatPercent } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { summaryApi } from '@/api/services/summary.service';
import { Badge, Card, PageHeader, ProgressBar } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

export default function CompaniesPage() {
  const { t } = useTranslation(['guests', 'common']);
  const L = useLabels();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['companies', page, search, type],
    queryFn: () => guestsApi.companies({ page, pageSize: 20, search, type: type || undefined }),
  });

  const columns: Column<Company>[] = [
    {
      key: 'name',
      header: t('companies.company'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.name}</p>
          <p className="truncate text-xs text-ink-subtle">
            {row.contactName} · {row.email}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: t('common:fields.type'),
      cell: (row) => <Badge tone={L.companyType.tone(row.type)}>{L.companyType.label(row.type)}</Badge>,
    },
    {
      key: 'tax',
      header: t('companies.tax'),
      hideBelow: 'xl',
      cell: (row) => (
        <div className="text-xs text-ink-muted">
          <p>{row.taxOffice}</p>
          <p className="tabular">{row.taxNumber}</p>
        </div>
      ),
    },
    {
      key: 'commission',
      header: t('companies.commission'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => (row.commissionRate ? formatPercent(row.commissionRate, 0) : '—'),
    },
    {
      key: 'term',
      header: t('companies.paymentTerm'),
      align: 'center',
      hideBelow: 'lg',
      cell: (row) => `${row.paymentTermDays} ${t('common:units.day', { count: row.paymentTermDays })}`,
    },
    {
      key: 'balance',
      header: t('companies.currentBalance'),
      align: 'right',
      cell: (row) => (
        <div>
          <p className={row.currentBalance > row.creditLimit * 0.8 ? 'font-medium text-danger' : 'text-ink'}>
            {formatMoney(row.currentBalance, 'TRY', true)}
          </p>
          <ProgressBar
            className="mt-1 w-24"
            value={(row.currentBalance / Math.max(1, row.creditLimit)) * 100}
            tone={row.currentBalance > row.creditLimit * 0.8 ? 'danger' : 'brand'}
          />
        </div>
      ),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <Badge tone={row.isActive ? 'success' : 'neutral'} size="sm">
          {row.isActive ? t('companies.active') : t('companies.inactive')}
        </Badge>
      ),
    },
  ];

  const { data: summary } = useQuery({ queryKey: ['companies', 'summary'], queryFn: summaryApi.companies });

  return (
    <>
      <PageHeader title={t('companies.title')} description={t('companies.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('companies.stats.registered')}
          value={summary?.total ?? 0}
          icon={<Building2 className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('companies.stats.agencies')}
          value={summary?.agencies ?? 0}
          icon={<Handshake className="size-4" />}
          tone="info"
        />
        <MiniStat
          label={t('companies.stats.avgCommission')}
          value={formatPercent(summary?.avgCommission ?? 0)}
          icon={<Percent className="size-4" />}
          tone="warning"
        />
        <MiniStat
          label={t('companies.stats.receivables')}
          value={formatMoney(summary?.receivables ?? 0, 'TRY', true)}
          icon={<Wallet className="size-4" />}
          tone="danger"
        />
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-3">
          <Field label={t('common:actions.search')} className="sm:col-span-2">
            <SearchInput
              placeholder={t('companies.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label={t('common:fields.type')}>
            <Select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              placeholder={t('companies.allTypes')}
              options={L.companyType.options}
            />
          </Field>
        </div>

        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          rowKey={(row) => row.id}
          emptyTitle={t('companies.empty')}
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
