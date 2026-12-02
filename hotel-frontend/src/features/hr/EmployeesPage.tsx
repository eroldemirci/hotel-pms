import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BriefcaseBusiness, CalendarCheck, GraduationCap, Users } from 'lucide-react';
import type { Employee } from '@/types';
import { hrApi } from '@/api/services/hr.service';
import { formatDate, formatIban, formatMoney, maskIdentity } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { summaryApi } from '@/api/services/summary.service';
import { Avatar, Badge, Card, CardHeader, DataList, PageHeader, ProgressBar } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Drawer } from '@/components/ui/overlay';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { useAuth } from '@/store/auth';
import { departmentsQuery } from '@/api/queries';

export default function EmployeesPage() {
  const { t } = useTranslation(['hr', 'common', 'guests']);
  const L = useLabels();
  const can = useAuth((state) => state.can);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<Employee | null>(null);

  const departments = useQuery(departmentsQuery);
  const { data, isLoading } = useQuery({
    queryKey: ['employees', page, search, departmentId, status],
    queryFn: () =>
      hrApi.employees({
        page,
        pageSize: 20,
        search,
        departmentId: departmentId || undefined,
        status: status || undefined,
      }),
  });

  const { data: summary } = useQuery({ queryKey: ['employees', 'summary'], queryFn: summaryApi.employees });
  const active = summary?.active ?? 0;
  const onLeave = summary?.onLeave ?? 0;

  const columns: Column<Employee>[] = [
    {
      key: 'employee',
      header: t('common:fields.employee'),
      cell: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.fullName} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{row.fullName}</p>
            <p className="truncate text-xs text-ink-subtle">{row.code}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'position',
      header: t('employees.position'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm text-ink">{row.positionTitle}</p>
          <p className="truncate text-xs text-ink-subtle">{row.departmentName}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: t('employees.employmentType'),
      hideBelow: 'lg',
      cell: (row) => (
        <Badge tone={L.employmentType.tone(row.employmentType)} size="sm">
          {L.employmentType.label(row.employmentType)}
        </Badge>
      ),
    },
    {
      key: 'hire',
      header: t('employees.hireDate'),
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => formatDate(row.hireDate),
    },
    {
      key: 'leave',
      header: t('employees.leaveRemaining'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => (
        <span className={row.annualLeaveRemaining <= 2 ? 'text-warning' : 'text-ink'}>
          {row.annualLeaveRemaining} / {row.annualLeaveEntitlement}{' '}
          {t('common:units.day', { count: row.annualLeaveEntitlement })}
        </span>
      ),
    },
    ...(can('hr:payroll')
      ? [
          {
            key: 'salary',
            header: t('employees.grossSalary'),
            align: 'right' as const,
            hideBelow: 'xl' as const,
            cell: (row: Employee) => formatMoney(row.grossSalary, 'TRY', true),
          },
        ]
      : []),
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <Badge tone={L.employeeStatus.tone(row.status)} dot>
          {L.employeeStatus.label(row.status)}
        </Badge>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('employees.title')} description={t('employees.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat label={t('employees.stats.active')} value={active} icon={<Users className="size-4" />} tone="brand" />
        <MiniStat
          label={t('employees.stats.onLeave')}
          value={onLeave}
          tone={onLeave > 5 ? 'warning' : 'neutral'}
          icon={<CalendarCheck className="size-4" />}
        />
        <MiniStat
          label={t('employees.stats.seasonal')}
          value={summary?.seasonal ?? 0}
          tone="gold"
          icon={<BriefcaseBusiness className="size-4" />}
        />
        {can('hr:payroll') ? (
          <MiniStat
            label={t('employees.stats.monthlyGross')}
            value={formatMoney(summary?.monthlyGross ?? 0, 'TRY', true)}
            tone="info"
          />
        ) : (
          <MiniStat label={t('common:fields.department')} value={departments.data?.length ?? 0} tone="info" />
        )}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(departments.data ?? []).map((department) => (
          <Card key={department.id} className="p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="truncate font-medium text-ink">{department.name}</p>
                <p className="truncate text-xs text-ink-subtle">{department.managerName ?? t('employees.noManager')}</p>
              </div>
              <span className="text-lg font-semibold text-ink tabular">{department.employeeCount}</span>
            </div>
            <ProgressBar
              className="mt-2.5"
              value={(department.employeeCount / Math.max(1, active)) * 100}
              tone="brand"
            />
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-4">
          <Field label={t('common:actions.search')} className="sm:col-span-2">
            <SearchInput
              placeholder={t('employees.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label={t('common:fields.department')}>
            <Select
              value={departmentId}
              onChange={(event) => {
                setDepartmentId(event.target.value);
                setPage(1);
              }}
              placeholder={t('employees.allDepartments')}
              options={(departments.data ?? []).map((department) => ({ value: department.id, label: department.name }))}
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
              options={L.employeeStatus.options}
            />
          </Field>
        </div>

        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          loading={isLoading}
          rowKey={(row) => row.id}
          onRowClick={setSelected}
          emptyTitle={t('employees.empty')}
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
        title={selected?.fullName ?? ''}
        description={selected ? `${selected.positionTitle} · ${selected.departmentName}` : ''}
        width="md"
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar name={selected.fullName} size="lg" />
              <div>
                <Badge tone={L.employeeStatus.tone(selected.status)} dot>
                  {L.employeeStatus.label(selected.status)}
                </Badge>
                <p className="mt-1.5 text-sm text-ink-muted">{t('employees.employeeNo', { code: selected.code })}</p>
              </div>
            </div>

            <Card>
              <CardHeader title={t('employees.personalInfo')} />
              <div className="p-5">
                <DataList
                  columns={2}
                  items={[
                    { label: t('guests:detail.nationalId'), value: maskIdentity(selected.identityNumber) },
                    { label: t('guests:detail.birthDate'), value: formatDate(selected.birthDate) },
                    { label: t('common:fields.email'), value: selected.email },
                    { label: t('common:fields.phone'), value: selected.phone },
                    { label: t('employees.address'), value: `${selected.address}, ${selected.city}` },
                    {
                      label: t('employees.emergencyContact'),
                      value: `${selected.emergencyContactName} · ${selected.emergencyContactPhone}`,
                    },
                  ]}
                />
              </div>
            </Card>

            <Card>
              <CardHeader title={t('employees.jobInfo')} />
              <div className="p-5">
                <DataList
                  columns={2}
                  items={[
                    { label: t('common:fields.department'), value: selected.departmentName },
                    { label: t('employees.position'), value: selected.positionTitle },
                    { label: t('employees.manager'), value: selected.managerName ?? '—' },
                    { label: t('employees.employmentType'), value: L.employmentType.label(selected.employmentType) },
                    { label: t('employees.hireDate'), value: formatDate(selected.hireDate) },
                    {
                      label: t('employees.terminationDate'),
                      value: selected.terminationDate ? formatDate(selected.terminationDate) : '—',
                    },
                    { label: t('employees.socialSecurityNo'), value: maskIdentity(selected.sgkNumber, 4) },
                    { label: 'IBAN', value: formatIban(selected.iban) },
                  ]}
                />
              </div>
            </Card>

            {can('hr:payroll') ? (
              <Card>
                <CardHeader title={t('employees.salaryInfo')} />
                <div className="p-5">
                  <DataList
                    columns={2}
                    items={[
                      { label: t('employees.grossSalary'), value: formatMoney(selected.grossSalary) },
                      { label: t('employees.netSalary'), value: formatMoney(selected.netSalary) },
                    ]}
                  />
                </div>
              </Card>
            ) : null}

            <Card>
              <CardHeader title={t('employees.leaveStatus')} />
              <div className="p-5">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-ink tabular">{selected.annualLeaveRemaining}</span>
                  <span className="text-sm text-ink-muted">
                    {t('employees.leaveRemainingOf', { total: selected.annualLeaveEntitlement })}
                  </span>
                </div>
                <ProgressBar
                  className="mt-2"
                  value={(selected.annualLeaveUsed / Math.max(1, selected.annualLeaveEntitlement)) * 100}
                  tone={selected.annualLeaveRemaining <= 2 ? 'warning' : 'brand'}
                  showLabel
                />
              </div>
            </Card>

            <Card>
              <CardHeader title={t('employees.personnelFile')} icon={<GraduationCap className="size-4.5" />} />
              <ul className="divide-y divide-line">
                {selected.documents.map((document) => (
                  <li key={document.name} className="flex items-center justify-between px-5 py-3 text-sm">
                    <span className="text-ink">{document.name}</span>
                    <span className="text-xs text-ink-subtle">{formatDate(document.uploadedAt)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
