import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Coins, Download, ReceiptText, Users } from 'lucide-react';
import { toast } from 'sonner';
import type { Payslip } from '@/types';
import { hrApi } from '@/api/services/hr.service';
import { formatDate, formatMoney } from '@/lib/format';
import { downloadBlob, toCsv } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Drawer } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { useAuth } from '@/store/auth';
import { EmptyState } from '@/components/ui/primitives';

const STATUS_TONE = { draft: 'neutral', calculated: 'info', approved: 'warning', paid: 'success' } as const;

export default function PayrollPage() {
  const { t } = useTranslation(['hr', 'common']);
  const can = useAuth((state) => state.can);
  const [runId, setRunId] = useState('');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Payslip | null>(null);

  const runs = useQuery({ queryKey: ['payrollRuns'], queryFn: hrApi.payrollRuns });
  const activeRunId = runId || runs.data?.[1]?.id || runs.data?.[0]?.id || '';
  const activeRun = runs.data?.find((run) => run.id === activeRunId);

  const payslips = useQuery({
    queryKey: ['payslips', activeRunId, page, search],
    queryFn: () => hrApi.payslips(activeRunId, { page, pageSize: 25, search }),
    enabled: Boolean(activeRunId),
  });

  if (!can('hr:payroll')) {
    return <EmptyState title={t('payroll.forbidden')} description={t('payroll.forbiddenDescription')} />;
  }

  const columns: Column<Payslip>[] = [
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
    { key: 'days', header: t('payroll.days'), align: 'right', hideBelow: 'md', cell: (row) => row.workedDays },
    { key: 'gross', header: t('employees.grossSalary'), align: 'right', cell: (row) => formatMoney(row.grossSalary) },
    {
      key: 'earnings',
      header: t('payroll.totalEarnings'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => formatMoney(row.totalEarnings),
    },
    {
      key: 'deductions',
      header: t('payroll.deductions'),
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => <span className="text-danger">{formatMoney(row.totalDeductions)}</span>,
    },
    {
      key: 'net',
      header: t('payroll.netPay'),
      align: 'right',
      cell: (row) => <span className="font-semibold text-ink">{formatMoney(row.netPay)}</span>,
    },
  ];

  const exportCsv = () => {
    downloadBlob(
      `${t('payroll.exportFileName')}-${activeRun?.period ?? ''}.csv`,
      toCsv(
        (payslips.data?.items ?? []).map((slip) => ({
          [t('common:fields.employee')]: slip.employeeName,
          [t('common:fields.department')]: slip.departmentName,
          [t('payroll.days')]: slip.workedDays,
          [t('employees.grossSalary')]: slip.grossSalary,
          [t('payroll.totalEarnings')]: slip.totalEarnings,
          [t('payroll.deductions')]: slip.totalDeductions,
          [t('payroll.netPay')]: slip.netPay,
        })),
      ),
    );
    toast.success(t('payroll.exportSuccess'));
  };

  return (
    <>
      <PageHeader
        title={t('payroll.title')}
        description={t('payroll.description')}
        actions={
          <Button variant="outline" icon={<Download className="size-4" />} onClick={exportCsv}>
            {t('common:actions.export')}
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('payroll.stats.employeeCount')}
          value={activeRun?.employeeCount ?? 0}
          icon={<Users className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('payroll.stats.grossTotal')}
          value={formatMoney(activeRun?.grossTotal ?? 0, 'TRY', true)}
          tone="info"
        />
        <MiniStat
          label={t('payroll.netPay')}
          value={formatMoney(activeRun?.netTotal ?? 0, 'TRY', true)}
          tone="success"
          icon={<Coins className="size-4" />}
        />
        <MiniStat
          label={t('payroll.stats.employerCost')}
          value={formatMoney(activeRun?.employerCostTotal ?? 0, 'TRY', true)}
          tone="warning"
        />
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(runs.data ?? []).slice(0, 4).map((run) => (
          <button
            key={run.id}
            type="button"
            onClick={() => {
              setRunId(run.id);
              setPage(1);
            }}
            className={
              run.id === activeRunId
                ? 'rounded-card border border-brand bg-brand-soft p-4 text-left'
                : 'rounded-card border border-line bg-surface p-4 text-left hover:border-line-strong'
            }
          >
            <div className="flex items-center justify-between">
              <p className="font-medium text-ink">{run.period}</p>
              <Badge tone={STATUS_TONE[run.status]} size="sm">
                {t(`payroll.runStatuses.${run.status}`)}
              </Badge>
            </div>
            <p className="mt-2 text-lg font-semibold text-ink tabular">{formatMoney(run.netTotal, 'TRY', true)}</p>
            <p className="text-xs text-ink-subtle">
              {t('payroll.employeeCount', { count: run.employeeCount })}
              {run.paidAt ? ` · ${t('payroll.paidOn', { date: formatDate(run.paidAt) })}` : ''}
            </p>
          </button>
        ))}
      </div>

      {activeRun ? (
        <Card className="mb-4">
          <CardHeader
            title={t('payroll.periodSummary', { period: activeRun.period })}
            icon={<ReceiptText className="size-4.5" />}
          />
          <div className="grid gap-4 p-5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: t('employees.grossSalary'), value: activeRun.grossTotal },
              { label: t('payroll.items.sgkEmployee'), value: activeRun.sgkEmployeeTotal },
              { label: t('payroll.items.sgkEmployer'), value: activeRun.sgkEmployerTotal },
              { label: t('payroll.items.incomeTax'), value: activeRun.incomeTaxTotal },
              { label: t('payroll.items.stampTax'), value: activeRun.stampTaxTotal },
              { label: t('payroll.netPay'), value: activeRun.netTotal },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-line px-3 py-2.5">
                <p className="text-xs text-ink-subtle">{item.label}</p>
                <p className="mt-0.5 text-base font-semibold text-ink tabular">
                  {formatMoney(item.value, 'TRY', true)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="border-b border-line p-4">
          <SearchInput
            className="sm:max-w-md"
            placeholder={t('payroll.searchPlaceholder')}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <DataTable
          columns={columns}
          rows={payslips.data?.items ?? []}
          loading={payslips.isLoading}
          rowKey={(row) => row.id}
          onRowClick={setSelected}
          dense
          emptyTitle={t('payroll.empty')}
        />

        {payslips.data ? (
          <Pagination
            page={payslips.data.page}
            totalPages={payslips.data.totalPages}
            total={payslips.data.total}
            pageSize={payslips.data.pageSize}
            onChange={setPage}
          />
        ) : null}
      </Card>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.employeeName ?? ''}
        description={t('payroll.payslipFor', { period: activeRun?.period ?? '' })}
        width="sm"
      >
        {selected ? (
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-sm font-semibold text-ink">{t('payroll.earnings')}</p>
              <div className="space-y-1.5 text-sm">
                {[
                  { label: t('employees.grossSalary'), value: selected.grossSalary },
                  { label: t('attendance.overtime'), value: selected.overtimePay },
                  { label: t('payroll.items.bonus'), value: selected.bonus },
                  { label: t('payroll.items.serviceCharge'), value: selected.serviceCharge },
                  { label: t('payroll.items.mealAllowance'), value: selected.mealAllowance },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between">
                    <span className="text-ink-muted">{item.label}</span>
                    <span className="tabular text-ink">{formatMoney(item.value)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-line pt-1.5 font-semibold">
                  <span className="text-ink">{t('payroll.totalEarnings')}</span>
                  <span className="tabular text-ink">{formatMoney(selected.totalEarnings)}</span>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-ink">{t('payroll.deductions')}</p>
              <div className="space-y-1.5 text-sm">
                {[
                  { label: t('payroll.items.sgkEmployee'), value: selected.sgkEmployee },
                  { label: t('payroll.items.unemploymentInsurance'), value: selected.unemploymentInsurance },
                  { label: t('payroll.items.incomeTax'), value: selected.incomeTax },
                  { label: t('payroll.items.stampTax'), value: selected.stampTax },
                  { label: t('payroll.items.advanceDeduction'), value: selected.advanceDeduction },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between">
                    <span className="text-ink-muted">{item.label}</span>
                    <span className="tabular text-danger">{formatMoney(item.value)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-line pt-1.5 font-semibold">
                  <span className="text-ink">{t('payroll.totalDeductions')}</span>
                  <span className="tabular text-danger">{formatMoney(selected.totalDeductions)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-success-soft px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="font-medium text-success-ink">{t('payroll.netPay')}</span>
                <span className="text-lg font-semibold text-success-ink tabular">{formatMoney(selected.netPay)}</span>
              </div>
            </div>

            <p className="text-xs text-ink-subtle">{t('payroll.payslipNote', { days: selected.workedDays })}</p>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
