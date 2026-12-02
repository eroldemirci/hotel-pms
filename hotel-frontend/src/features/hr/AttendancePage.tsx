import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Clock, Download, TimerOff, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { hrApi } from '@/api/services/hr.service';
import { dayIso } from '@/lib/dates';
import { formatDate, formatDuration, formatPercent, lower } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { downloadBlob, toCsv } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader, Skeleton } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { departmentsQuery } from '@/api/queries';

interface SummaryRow {
  employeeId: string;
  employeeName: string;
  departmentName: string;
  present: number;
  absent: number;
  late: number;
  leave: number;
  workedMinutes: number;
  overtimeMinutes: number;
  lateMinutes: number;
}

export default function AttendancePage() {
  const { t } = useTranslation(['hr', 'common']);
  const L = useLabels();
  const [from, setFrom] = useState(dayIso(-13));
  const [to, setTo] = useState(dayIso(0));
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');

  const departments = useQuery(departmentsQuery);
  const { data, isLoading } = useQuery({
    queryKey: ['attendance', from, to, department],
    queryFn: () => hrApi.attendance({ from, to, departmentName: department || undefined }),
  });

  const summary = useMemo(() => {
    const map = new Map<string, SummaryRow>();
    (data ?? []).forEach((record) => {
      const entry = map.get(record.employeeId) ?? {
        employeeId: record.employeeId,
        employeeName: record.employeeName,
        departmentName: record.departmentName,
        present: 0,
        absent: 0,
        late: 0,
        leave: 0,
        workedMinutes: 0,
        overtimeMinutes: 0,
        lateMinutes: 0,
      };
      if (record.status === 'present') entry.present += 1;
      if (record.status === 'absent') entry.absent += 1;
      if (record.status === 'late') {
        entry.late += 1;
        entry.present += 1;
      }
      if (record.status === 'leave') entry.leave += 1;
      entry.workedMinutes += record.workedMinutes;
      entry.overtimeMinutes += record.overtimeMinutes;
      entry.lateMinutes += record.lateMinutes;
      map.set(record.employeeId, entry);
    });
    return [...map.values()]
      .filter((row) => (search.trim() ? lower(row.employeeName).includes(lower(search)) : true))
      .sort((a, b) => b.workedMinutes - a.workedMinutes);
  }, [data, search]);

  const totals = (data ?? []).reduce(
    (acc, record) => {
      acc.worked += record.workedMinutes;
      acc.overtime += record.overtimeMinutes;
      if (record.status === 'absent') acc.absent += 1;
      if (record.status === 'late') acc.late += 1;
      acc.records += 1;
      return acc;
    },
    { worked: 0, overtime: 0, absent: 0, late: 0, records: 0 },
  );

  const columns: Column<SummaryRow>[] = [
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
    { key: 'present', header: t('attendance.daysWorked'), align: 'right', cell: (row) => row.present },
    {
      key: 'absent',
      header: t('attendance.absent'),
      align: 'right',
      cell: (row) => <span className={row.absent ? 'text-danger' : 'text-ink'}>{row.absent}</span>,
    },
    { key: 'leave', header: t('attendance.onLeave'), align: 'right', hideBelow: 'md', cell: (row) => row.leave },
    {
      key: 'late',
      header: t('attendance.lateness'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => (
        <span className={row.late ? 'text-warning' : 'text-ink'}>
          {t('attendance.lateCount', { count: row.late })} · {formatDuration(row.lateMinutes)}
        </span>
      ),
    },
    {
      key: 'worked',
      header: t('attendance.totalHours'),
      align: 'right',
      cell: (row) => formatDuration(row.workedMinutes),
    },
    {
      key: 'overtime',
      header: t('attendance.overtime'),
      align: 'right',
      cell: (row) => (
        <span className={row.overtimeMinutes > 600 ? 'font-medium text-warning' : 'text-ink'}>
          {formatDuration(row.overtimeMinutes)}
        </span>
      ),
    },
  ];

  const exportCsv = () => {
    downloadBlob(
      `${t('attendance.exportFileName')}-${from}-${to}.csv`,
      toCsv(
        summary.map((row) => ({
          [t('common:fields.employee')]: row.employeeName,
          [t('common:fields.department')]: row.departmentName,
          [t('attendance.daysWorked')]: row.present,
          [t('attendance.absent')]: row.absent,
          [t('attendance.onLeave')]: row.leave,
          [t('attendance.lateness')]: row.late,
          [t('attendance.totalHours')]: row.workedMinutes,
          [t('attendance.overtime')]: row.overtimeMinutes,
        })),
      ),
    );
    toast.success(t('attendance.exportSuccess'));
  };

  const dailyBreakdown = L.attendanceStatus.options.map((option) => ({
    label: option.label,
    value: (data ?? []).filter((record) => record.status === option.value).length,
    tone: L.attendanceStatus.tone(option.value),
  }));

  return (
    <>
      <PageHeader
        title={t('attendance.title')}
        description={t('attendance.description')}
        actions={
          <Button variant="outline" icon={<Download className="size-4" />} onClick={exportCsv}>
            {t('common:actions.export')}
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('attendance.totalHours')}
          value={formatDuration(totals.worked)}
          icon={<Clock className="size-4" />}
          tone="brand"
        />
        <MiniStat label={t('attendance.overtime')} value={formatDuration(totals.overtime)} tone="warning" />
        <MiniStat
          label={t('attendance.absenteeism')}
          value={totals.absent}
          tone={totals.absent ? 'danger' : 'success'}
          icon={<TimerOff className="size-4" />}
        />
        <MiniStat
          label={t('attendance.attendanceRate')}
          value={formatPercent(((totals.records - totals.absent) / Math.max(1, totals.records)) * 100)}
          tone="success"
          icon={<UserCheck className="size-4" />}
        />
      </div>

      <Card className="mb-4">
        <CardHeader
          title={t('attendance.statusBreakdown')}
          description={t('attendance.statusBreakdownDescription', { from: formatDate(from), to: formatDate(to) })}
        />
        <div className="flex flex-wrap gap-3 p-5">
          {isLoading
            ? Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-16 w-32" />)
            : dailyBreakdown.map((item) => (
                <div key={item.label} className="min-w-28 rounded-lg border border-line px-3 py-2.5">
                  <Badge tone={item.tone} size="sm">
                    {item.label}
                  </Badge>
                  <p className="mt-1.5 text-lg font-semibold text-ink tabular">{item.value}</p>
                </div>
              ))}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-4">
          <Field label={t('common:actions.search')}>
            <SearchInput
              placeholder={t('attendance.searchPlaceholder')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
          <Field label={t('common:fields.department')}>
            <Select
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              placeholder={t('employees.allDepartments')}
              options={(departments.data ?? []).map((item) => ({ value: item.name, label: item.name }))}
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
          rows={summary}
          loading={isLoading}
          rowKey={(row) => row.employeeId}
          dense
          emptyTitle={t('attendance.empty')}
        />
      </Card>
    </>
  );
}
