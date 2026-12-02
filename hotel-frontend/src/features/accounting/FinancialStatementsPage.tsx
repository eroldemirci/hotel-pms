import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Download, Lock, LockOpen, Scale } from 'lucide-react';
import { toast } from 'sonner';
import type { AgingBucketRow, IncomeStatementRow, TrialBalanceRow } from '@/types';
import { accountingApi } from '@/api/services/accounting.service';
import { formatMoney, formatPercent } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn, downloadBlob, toCsv } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Tabs } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { MiniStat } from '@/components/common/StatCard';

export default function FinancialStatementsPage() {
  const { t } = useTranslation(['accounting', 'common']);
  const L = useLabels();
  const [tab, setTab] = useState<'income' | 'trial' | 'aging' | 'periods'>('income');

  const income = useQuery({ queryKey: ['incomeStatement'], queryFn: accountingApi.incomeStatement });
  const trial = useQuery({ queryKey: ['trialBalance'], queryFn: accountingApi.trialBalance });
  const aging = useQuery({ queryKey: ['aging'], queryFn: accountingApi.aging });
  const periods = useQuery({ queryKey: ['periods'], queryFn: accountingApi.periods });

  const rows = income.data ?? [];
  const revenueTotal = rows.filter((row) => row.section === 'revenue').reduce((acc, row) => acc + row.currentPeriod, 0);
  const costTotal = rows
    .filter((row) => row.section === 'cost_of_sales')
    .reduce((acc, row) => acc + row.currentPeriod, 0);
  const opexTotal = rows
    .filter((row) => row.section === 'operating_expense')
    .reduce((acc, row) => acc + row.currentPeriod, 0);
  const grossProfit = revenueTotal - costTotal;
  const operatingProfit = grossProfit - opexTotal;

  const incomeColumns: Column<IncomeStatementRow>[] = [
    {
      key: 'label',
      header: t('statements.lineItem'),
      cell: (row) => <span className="text-ink">{row.labelKey ? t(`incomeLines.${row.labelKey}`) : row.label}</span>,
    },
    {
      key: 'department',
      header: t('common:fields.department'),
      hideBelow: 'md',
      cell: (row) => (
        <span className="text-xs text-ink-muted">
          {row.departmentKey ? t(`departments.${row.departmentKey}`) : row.departmentName}
        </span>
      ),
    },
    {
      key: 'current',
      header: t('statements.currentPeriod'),
      align: 'right',
      cell: (row) => formatMoney(row.currentPeriod, 'TRY', true),
    },
    {
      key: 'previous',
      header: t('statements.previousPeriod'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => formatMoney(row.previousPeriod, 'TRY', true),
    },
    {
      key: 'budget',
      header: t('chart.budget'),
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => formatMoney(row.budget, 'TRY', true),
    },
    {
      key: 'variance',
      header: t('statements.budgetVariance'),
      align: 'right',
      cell: (row) => {
        const good = row.section === 'revenue' ? row.variance >= 0 : row.variance <= 0;
        return (
          <span className={cn('font-medium', good ? 'text-success' : 'text-danger')}>
            {formatMoney(row.variance, 'TRY', true)} ({formatPercent(row.variancePercent, 0)})
          </span>
        );
      },
    },
  ];

  const trialColumns: Column<TrialBalanceRow>[] = [
    {
      key: 'account',
      header: t('account'),
      cell: (row) => (
        <span className="text-ink">
          <span className="tabular text-ink-muted">{row.accountCode}</span> {row.accountName}
        </span>
      ),
    },
    {
      key: 'type',
      header: t('common:fields.type'),
      hideBelow: 'md',
      cell: (row) => (
        <Badge tone={L.accountType.tone(row.type)} size="sm">
          {L.accountType.label(row.type)}
        </Badge>
      ),
    },
    {
      key: 'opening',
      header: t('statements.opening'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => formatMoney(row.openingBalance, 'TRY', true),
    },
    { key: 'debit', header: t('journal.debit'), align: 'right', cell: (row) => formatMoney(row.debit, 'TRY', true) },
    { key: 'credit', header: t('journal.credit'), align: 'right', cell: (row) => formatMoney(row.credit, 'TRY', true) },
    {
      key: 'closing',
      header: t('statements.closing'),
      align: 'right',
      cell: (row) => <span className="font-medium text-ink">{formatMoney(row.closingBalance, 'TRY', true)}</span>,
    },
  ];

  const agingColumns: Column<AgingBucketRow>[] = [
    {
      key: 'party',
      header: t('statements.party'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.partyName}</p>
          <p className="text-xs text-ink-subtle">{t(`statements.partyTypes.${row.partyType}`)}</p>
        </div>
      ),
    },
    {
      key: 'current',
      header: t('statements.notDue'),
      align: 'right',
      cell: (row) => formatMoney(row.current, 'TRY', true),
    },
    {
      key: 'd30',
      header: t('statements.days', { range: '1-30' }),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatMoney(row.days30, 'TRY', true),
    },
    {
      key: 'd60',
      header: t('statements.days', { range: '31-60' }),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => formatMoney(row.days60, 'TRY', true),
    },
    {
      key: 'd90',
      header: t('statements.days', { range: '61-90' }),
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => formatMoney(row.days90, 'TRY', true),
    },
    {
      key: 'd90p',
      header: t('statements.days', { range: '90+' }),
      align: 'right',
      cell: (row) => (
        <span className={row.days90plus > 0 ? 'font-medium text-danger' : 'text-ink'}>
          {formatMoney(row.days90plus, 'TRY', true)}
        </span>
      ),
    },
    {
      key: 'total',
      header: t('common:fields.total'),
      align: 'right',
      cell: (row) => <span className="font-semibold text-ink">{formatMoney(row.total, 'TRY', true)}</span>,
    },
  ];

  const exportCurrent = () => {
    const csv = {
      income: () => toCsv(rows),
      trial: () => toCsv(trial.data ?? []),
      aging: () => toCsv(aging.data ?? []),
      periods: () => toCsv(periods.data ?? []),
    }[tab];
    downloadBlob(`${t(`statements.files.${tab}`)}.csv`, csv());
    toast.success(t('statements.exportSuccess'));
  };

  return (
    <>
      <PageHeader
        title={t('statements.title')}
        description={t('statements.description')}
        actions={
          <Button variant="outline" icon={<Download className="size-4" />} onClick={exportCurrent}>
            {t('common:actions.export')}
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat label={t('statements.stats.revenue')} value={formatMoney(revenueTotal, 'TRY', true)} tone="success" />
        <MiniStat
          label={t('statements.stats.grossProfit')}
          value={formatMoney(grossProfit, 'TRY', true)}
          tone="brand"
        />
        <MiniStat
          label={t('statements.sections.operating_expense')}
          value={formatMoney(opexTotal, 'TRY', true)}
          tone="warning"
        />
        <MiniStat
          label={t('statements.stats.operatingProfit')}
          value={formatMoney(operatingProfit, 'TRY', true)}
          tone={operatingProfit > 0 ? 'success' : 'danger'}
          icon={<Scale className="size-4" />}
        />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'income', label: t('statements.tabs.income') },
          { value: 'trial', label: t('statements.tabs.trial') },
          { value: 'aging', label: t('statements.tabs.aging') },
          { value: 'periods', label: t('statements.tabs.periods') },
        ]}
      />

      {tab === 'income' ? (
        <div className="space-y-4">
          {(['revenue', 'cost_of_sales', 'operating_expense'] as const).map((section) => {
            const sectionRows = rows.filter((row) => row.section === section);
            if (!sectionRows.length) return null;
            const total = sectionRows.reduce((acc, row) => acc + row.currentPeriod, 0);
            return (
              <Card key={section} className="overflow-hidden">
                <CardHeader
                  title={t(`statements.sections.${section}`)}
                  description={t('statements.periodTotal', { amount: formatMoney(total, 'TRY', true) })}
                />
                <DataTable
                  columns={incomeColumns}
                  rows={sectionRows}
                  loading={income.isLoading}
                  rowKey={(row, index) => `${row.label}-${index}`}
                  dense
                />
              </Card>
            );
          })}
        </div>
      ) : null}

      {tab === 'trial' ? (
        <Card className="overflow-hidden">
          <CardHeader title={t('statements.tabs.trial')} description={t('statements.trialDescription')} />
          <DataTable
            columns={trialColumns}
            rows={trial.data ?? []}
            loading={trial.isLoading}
            rowKey={(row) => row.accountId}
            dense
          />
        </Card>
      ) : null}

      {tab === 'aging' ? (
        <Card className="overflow-hidden">
          <CardHeader title={t('statements.agingTitle')} description={t('statements.agingDescription')} />
          <DataTable
            columns={agingColumns}
            rows={aging.data ?? []}
            loading={aging.isLoading}
            rowKey={(row) => `${row.partyType}-${row.partyId}`}
            dense
          />
        </Card>
      ) : null}

      {tab === 'periods' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(periods.data ?? []).map((period) => (
            <Card key={period.id} className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-ink">{period.label}</p>
                  <p className="text-xs text-ink-subtle">{t(`statements.periodStatuses.${period.status}`)}</p>
                </div>
                <span
                  className={cn(
                    'inline-flex size-8 items-center justify-center rounded-lg',
                    period.status === 'open' ? 'bg-success-soft text-success-ink' : 'bg-surface-3 text-ink-muted',
                  )}
                >
                  {period.status === 'open' ? <LockOpen className="size-4" /> : <Lock className="size-4" />}
                </span>
              </div>
              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('statements.stats.revenue')}</span>
                  <span className="tabular text-ink">{formatMoney(period.revenueTotal, 'TRY', true)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('expenses.expense')}</span>
                  <span className="tabular text-ink">{formatMoney(period.expenseTotal, 'TRY', true)}</span>
                </div>
                <div className="flex justify-between border-t border-line pt-1.5 font-semibold">
                  <span className="text-ink">{t('statements.profit')}</span>
                  <span className={period.profit > 0 ? 'tabular text-success' : 'tabular text-danger'}>
                    {formatMoney(period.profit, 'TRY', true)}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : null}
    </>
  );
}
