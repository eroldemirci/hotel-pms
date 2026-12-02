import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Landmark, Layers, Wallet } from 'lucide-react';
import type { Account, BankAccount, CostCenter } from '@/types';
import { accountingApi } from '@/api/services/accounting.service';
import { formatIban, formatMoney, formatPercent, lower } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader, ProgressBar } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Tabs } from '@/components/ui/overlay';
import { Field, SearchInput, Select } from '@/components/ui/form';

export default function ChartOfAccountsPage() {
  const { t } = useTranslation(['accounting', 'common']);
  const L = useLabels();
  const [tab, setTab] = useState<'accounts' | 'costCenters' | 'banks'>('accounts');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');

  const accounts = useQuery({ queryKey: ['accounts'], queryFn: accountingApi.accounts });
  const costCenters = useQuery({ queryKey: ['costCenters'], queryFn: accountingApi.costCenters });
  const banks = useQuery({ queryKey: ['bankAccounts'], queryFn: accountingApi.bankAccounts });

  const filtered = (accounts.data ?? []).filter((account) => {
    if (type && account.type !== type) return false;
    if (!search.trim()) return true;
    const q = lower(search);
    return lower(`${account.code} ${account.name}`).includes(q);
  });

  const accountColumns: Column<Account>[] = [
    {
      key: 'code',
      header: t('account'),
      cell: (row) => (
        <div className={cn(row.level > 1 && 'pl-6')}>
          <p className={cn('text-ink', row.isPostable ? 'font-normal' : 'font-semibold')}>
            <span className="tabular text-ink-muted">{row.code}</span> {row.name}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: t('common:fields.type'),
      cell: (row) => (
        <Badge tone={L.accountType.tone(row.type)} size="sm">
          {L.accountType.label(row.type)}
        </Badge>
      ),
    },
    {
      key: 'postable',
      header: t('chart.postable'),
      align: 'center',
      hideBelow: 'lg',
      cell: (row) =>
        row.isPostable ? (
          <Badge tone="success" size="sm">
            {t('chart.postableYes')}
          </Badge>
        ) : (
          <Badge tone="neutral" size="sm">
            {t('chart.groupAccount')}
          </Badge>
        ),
    },
    {
      key: 'debit',
      header: t('journal.debit'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => (row.debitTotal ? formatMoney(row.debitTotal, 'TRY', true) : '—'),
    },
    {
      key: 'credit',
      header: t('journal.credit'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => (row.creditTotal ? formatMoney(row.creditTotal, 'TRY', true) : '—'),
    },
    {
      key: 'balance',
      header: t('common:fields.balance'),
      align: 'right',
      cell: (row) => (
        <span className="font-medium text-ink">{row.balance ? formatMoney(row.balance, 'TRY', true) : '—'}</span>
      ),
    },
  ];

  const costCenterColumns: Column<CostCenter>[] = [
    {
      key: 'name',
      header: t('chart.costCenter'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-ink-subtle">{row.code}</p>
        </div>
      ),
    },
    { key: 'manager', header: t('chart.manager'), hideBelow: 'md', cell: (row) => row.managerName ?? '—' },
    {
      key: 'budget',
      header: t('chart.budget'),
      align: 'right',
      cell: (row) => formatMoney(row.budgetAmount, 'TRY', true),
    },
    {
      key: 'actual',
      header: t('chart.actual'),
      align: 'right',
      cell: (row) => formatMoney(row.actualAmount, 'TRY', true),
    },
    {
      key: 'usage',
      header: t('chart.usage'),
      width: '180px',
      cell: (row) => {
        const ratio = (row.actualAmount / Math.max(1, row.budgetAmount)) * 100;
        return (
          <div>
            <ProgressBar
              value={Math.min(ratio, 100)}
              tone={ratio > 100 ? 'danger' : ratio > 85 ? 'warning' : 'success'}
            />
            <p className={cn('mt-1 text-xs tabular', ratio > 100 ? 'text-danger' : 'text-ink-subtle')}>
              {formatPercent(ratio, 0)}
            </p>
          </div>
        );
      },
    },
  ];

  const bankColumns: Column<BankAccount>[] = [
    {
      key: 'name',
      header: t('account'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-ink-subtle">{row.bankName}</p>
        </div>
      ),
    },
    {
      key: 'iban',
      header: 'IBAN',
      hideBelow: 'md',
      cell: (row) => <span className="text-xs tabular text-ink-muted">{formatIban(row.iban)}</span>,
    },
    {
      key: 'currency',
      header: t('common:fields.currency'),
      align: 'center',
      cell: (row) => (
        <Badge tone="neutral" size="sm">
          {row.currency}
        </Badge>
      ),
    },
    {
      key: 'balance',
      header: t('common:fields.balance'),
      align: 'right',
      cell: (row) => <span className="font-semibold text-ink">{formatMoney(row.balance, row.currency)}</span>,
    },
  ];

  const totalBudget = (costCenters.data ?? []).reduce((acc, center) => acc + center.budgetAmount, 0);
  const totalActual = (costCenters.data ?? []).reduce((acc, center) => acc + center.actualAmount, 0);

  return (
    <>
      <PageHeader title={t('chart.title')} description={t('chart.description')} />

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'accounts', label: t('chart.tabs.accounts'), count: accounts.data?.length ?? 0 },
          { value: 'costCenters', label: t('chart.tabs.costCenters'), count: costCenters.data?.length ?? 0 },
          { value: 'banks', label: t('chart.tabs.banks'), count: banks.data?.length ?? 0 },
        ]}
      />

      {tab === 'accounts' ? (
        <Card className="overflow-hidden">
          <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-3">
            <Field label={t('common:actions.search')} className="sm:col-span-2">
              <SearchInput
                placeholder={t('chart.searchPlaceholder')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </Field>
            <Field label={t('chart.accountType')}>
              <Select
                value={type}
                onChange={(event) => setType(event.target.value)}
                placeholder={t('chart.allTypes')}
                options={L.accountType.options}
              />
            </Field>
          </div>
          <DataTable
            columns={accountColumns}
            rows={filtered}
            loading={accounts.isLoading}
            rowKey={(row) => row.id}
            dense
          />
        </Card>
      ) : null}

      {tab === 'costCenters' ? (
        <Card className="overflow-hidden">
          <CardHeader
            title={t('chart.tabs.costCenters')}
            icon={<Layers className="size-4.5" />}
            description={t('chart.costCenterSummary', {
              budget: formatMoney(totalBudget, 'TRY', true),
              actual: formatMoney(totalActual, 'TRY', true),
            })}
          />
          <DataTable
            columns={costCenterColumns}
            rows={costCenters.data ?? []}
            loading={costCenters.isLoading}
            rowKey={(row) => row.id}
          />
        </Card>
      ) : null}

      {tab === 'banks' ? (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            {(banks.data ?? []).map((bank) => (
              <Card key={bank.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-ink-muted">{bank.name}</p>
                    <p className="mt-1 text-xl font-semibold text-ink tabular">
                      {formatMoney(bank.balance, bank.currency)}
                    </p>
                  </div>
                  <span className="inline-flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
                    <Wallet className="size-4.5" />
                  </span>
                </div>
                <p className="mt-2 text-xs text-ink-subtle">{bank.bankName}</p>
              </Card>
            ))}
          </div>
          <Card className="overflow-hidden">
            <CardHeader title={t('chart.tabs.banks')} icon={<Landmark className="size-4.5" />} />
            <DataTable
              columns={bankColumns}
              rows={banks.data ?? []}
              loading={banks.isLoading}
              rowKey={(row) => row.id}
            />
          </Card>
        </>
      ) : null}
    </>
  );
}
