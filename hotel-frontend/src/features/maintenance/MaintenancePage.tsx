import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CalendarClock, HardHat, ShieldAlert, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import type { MaintenanceAsset, WorkOrder, WorkOrderStatus } from '@/types';
import { maintenanceApi } from '@/api/services/operations.service';
import { hrApi } from '@/api/services/hr.service';
import { formatDate, formatDateTime, formatDuration, formatMoney } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { Badge, Card, CardHeader, DataList, PageHeader } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Drawer, Tabs } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Select, Textarea } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { summaryApi } from '@/api/services/summary.service';
import { navBadgesQuery } from '@/api/queries';

export default function MaintenancePage() {
  const { t } = useTranslation(['maintenance', 'common']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'orders' | 'assets'>('orders');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [selected, setSelected] = useState<WorkOrder | null>(null);
  const [resolution, setResolution] = useState('');
  const [assignee, setAssignee] = useState('');

  const orders = useQuery({
    queryKey: ['workOrders', page, search, status, priorityFilter],
    queryFn: () =>
      maintenanceApi.workOrders({
        page,
        pageSize: 20,
        search,
        status: status || undefined,
        priority: priorityFilter || undefined,
      }),
  });
  const assets = useQuery({ queryKey: ['assets'], queryFn: maintenanceApi.assets });
  const technicians = useQuery({
    queryKey: ['employees', 'tech'],
    queryFn: () => hrApi.employees({ pageSize: 100, status: 'active' }),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { status: WorkOrderStatus }) =>
      maintenanceApi.updateStatus(selected!.id, {
        status: payload.status,
        resolutionNote: resolution || undefined,
        assignedToId: assignee || undefined,
      }),
    onSuccess: (order) => {
      toast.success(t('orderUpdated', { code: order.code }));
      setSelected(order);
      setResolution('');
      void queryClient.invalidateQueries({ queryKey: ['workOrders'] });
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
      void queryClient.invalidateQueries({ queryKey: navBadgesQuery.queryKey });
    },
  });

  const { data: summary } = useQuery({ queryKey: ['workOrders', 'summary'], queryFn: summaryApi.maintenance });
  const openCount = summary?.open ?? 0;
  const critical = summary?.critical ?? 0;
  const blocking = summary?.blocking ?? 0;
  const dueSoon = summary?.assetsDue ?? 0;

  const orderColumns: Column<WorkOrder>[] = [
    {
      key: 'code',
      header: t('columns.workOrder'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{row.code}</p>
          <p className="truncate text-xs text-ink-subtle">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'location',
      header: t('columns.location'),
      hideBelow: 'md',
      cell: (row) => (
        <span className="text-sm text-ink">
          {row.roomNumber ? `${t('common:fields.room')} ${row.roomNumber}` : row.location}
        </span>
      ),
    },
    {
      key: 'category',
      header: t('common:fields.category'),
      hideBelow: 'lg',
      cell: (row) => (
        <Badge tone={L.workOrderCategory.tone(row.category)} size="sm">
          {L.workOrderCategory.label(row.category)}
        </Badge>
      ),
    },
    {
      key: 'priority',
      header: t('columns.priority'),
      cell: (row) => (
        <Badge tone={L.priority.tone(row.priority)} dot>
          {L.priority.label(row.priority)}
        </Badge>
      ),
    },
    {
      key: 'assignee',
      header: t('columns.assignee'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-sm text-ink-muted">{row.assignedToName ?? '—'}</span>,
    },
    {
      key: 'reported',
      header: t('columns.reported'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => formatDate(row.reportedAt, 'dd MMM HH:mm'),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <Badge tone={L.workOrderStatus.tone(row.status)}>{L.workOrderStatus.label(row.status)}</Badge>
          {row.blocksRoom && !['resolved', 'closed'].includes(row.status) ? (
            <Badge tone="danger" size="sm">
              {t('roomSaleBlocked')}
            </Badge>
          ) : null}
        </div>
      ),
    },
  ];

  const assetColumns: Column<MaintenanceAsset>[] = [
    {
      key: 'name',
      header: t('columns.asset'),
      cell: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-ink-subtle">
            {row.code} · {row.category}
          </p>
        </div>
      ),
    },
    { key: 'location', header: t('columns.location'), hideBelow: 'md', cell: (row) => row.location },
    { key: 'vendor', header: t('columns.vendor'), hideBelow: 'xl', cell: (row) => row.vendor ?? '—' },
    {
      key: 'interval',
      header: t('columns.interval'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => `${row.maintenanceIntervalDays} ${t('common:units.day', { count: row.maintenanceIntervalDays })}`,
    },
    {
      key: 'last',
      header: t('columns.lastService'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => formatDate(row.lastMaintenanceAt),
    },
    {
      key: 'next',
      header: t('columns.nextService'),
      align: 'right',
      cell: (row) => {
        const overdue = row.nextMaintenanceAt ? row.nextMaintenanceAt < new Date().toISOString().slice(0, 10) : false;
        return (
          <span className={overdue ? 'font-medium text-danger' : 'text-ink'}>{formatDate(row.nextMaintenanceAt)}</span>
        );
      },
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => {
        const tone = {
          operational: 'success',
          needs_service: 'warning',
          under_repair: 'info',
          retired: 'neutral',
        } as const;
        return <Badge tone={tone[row.status]}>{t(`assetStatus.${row.status}`)}</Badge>;
      },
    },
  ];

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('stats.openOrders')}
          value={openCount}
          icon={<Wrench className="size-4" />}
          tone={openCount > 20 ? 'warning' : 'brand'}
        />
        <MiniStat
          label={t('stats.critical')}
          value={critical}
          icon={<ShieldAlert className="size-4" />}
          tone={critical ? 'danger' : 'success'}
        />
        <MiniStat label={t('stats.blocking')} value={blocking} tone={blocking ? 'danger' : 'success'} />
        <MiniStat
          label={t('stats.assetsDue')}
          value={dueSoon}
          icon={<CalendarClock className="size-4" />}
          tone={dueSoon ? 'warning' : 'success'}
        />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'orders', label: t('tabs.orders'), count: summary?.workOrderCount },
          { value: 'assets', label: t('tabs.assets'), count: summary?.assetCount },
        ]}
      />

      {tab === 'orders' ? (
        <Card className="overflow-hidden">
          <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-4">
            <Field label={t('common:actions.search')} className="sm:col-span-2">
              <SearchInput
                placeholder={t('searchPlaceholder')}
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
                placeholder={t('filters.allStatuses')}
                options={L.workOrderStatus.options}
              />
            </Field>
            <Field label={t('columns.priority')}>
              <Select
                value={priorityFilter}
                onChange={(event) => {
                  setPriorityFilter(event.target.value);
                  setPage(1);
                }}
                placeholder={t('filters.allPriorities')}
                options={L.priority.options}
              />
            </Field>
          </div>

          <DataTable
            columns={orderColumns}
            rows={orders.data?.items ?? []}
            loading={orders.isLoading}
            rowKey={(row) => row.id}
            onRowClick={(row) => {
              setSelected(row);
              setAssignee(row.assignedToId ?? '');
            }}
            emptyTitle={t('emptyOrders')}
          />

          {orders.data ? (
            <Pagination
              page={orders.data.page}
              totalPages={orders.data.totalPages}
              total={orders.data.total}
              pageSize={orders.data.pageSize}
              onChange={setPage}
            />
          ) : null}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader
            title={t('assetsTitle')}
            icon={<HardHat className="size-4.5" />}
            description={t('assetsDescription')}
          />
          <DataTable
            columns={assetColumns}
            rows={assets.data ?? []}
            loading={assets.isLoading}
            rowKey={(row) => row.id}
          />
        </Card>
      )}

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.code ?? ''}
        description={selected?.title}
        width="md"
        footer={
          selected && !['closed'].includes(selected.status) ? (
            <>
              <Button
                variant="outline"
                onClick={() => updateMutation.mutate({ status: 'in_progress' })}
                loading={updateMutation.isPending}
              >
                {t('actions.inProgress')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => updateMutation.mutate({ status: 'on_hold' })}
                loading={updateMutation.isPending}
              >
                {t('actions.onHold')}
              </Button>
              <Button onClick={() => updateMutation.mutate({ status: 'resolved' })} loading={updateMutation.isPending}>
                {t('actions.resolve')}
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge tone={L.workOrderStatus.tone(selected.status)} dot>
                {L.workOrderStatus.label(selected.status)}
              </Badge>
              <Badge tone={L.priority.tone(selected.priority)}>{L.priority.label(selected.priority)}</Badge>
              <Badge tone={L.workOrderCategory.tone(selected.category)}>
                {L.workOrderCategory.label(selected.category)}
              </Badge>
              {selected.blocksRoom ? <Badge tone="danger">{t('stats.blocking')}</Badge> : null}
            </div>

            <p className="text-sm text-ink-muted">{selected.description}</p>

            <DataList
              columns={2}
              items={[
                {
                  label: t('columns.location'),
                  value: selected.roomNumber ? `${t('common:fields.room')} ${selected.roomNumber}` : selected.location,
                },
                { label: t('columns.asset'), value: selected.assetName ?? '—' },
                { label: t('detail.reportedBy'), value: selected.reportedByName },
                { label: t('detail.reportedAt'), value: formatDateTime(selected.reportedAt) },
                { label: t('detail.technician'), value: selected.assignedToName ?? t('detail.unassigned') },
                { label: t('detail.dueAt'), value: formatDateTime(selected.dueAt) },
                {
                  label: t('detail.resolvedAt'),
                  value: selected.resolvedAt ? formatDateTime(selected.resolvedAt) : '—',
                },
                {
                  label: t('detail.laborTime'),
                  value: selected.laborMinutes ? formatDuration(selected.laborMinutes) : '—',
                },
                { label: t('detail.partsCost'), value: selected.partsCost ? formatMoney(selected.partsCost) : '—' },
              ]}
            />

            {selected.resolutionNote ? (
              <div className="rounded-lg border border-success/30 bg-success-soft px-3 py-2.5 text-sm text-success-ink">
                <p className="font-medium">{t('detail.resolutionNote')}</p>
                <p className="mt-0.5">{selected.resolutionNote}</p>
              </div>
            ) : null}

            <Field label={t('detail.assignTechnician')}>
              <Select
                value={assignee}
                onChange={(event) => setAssignee(event.target.value)}
                placeholder={t('detail.selectTechnician')}
                options={(technicians.data?.items ?? [])
                  .filter((employee) => employee.departmentName === 'Teknik Servis')
                  .map((employee) => ({
                    value: employee.id,
                    label: `${employee.fullName} — ${employee.positionTitle}`,
                  }))}
              />
            </Field>

            <Field label={t('detail.resolutionNote')} hint={t('detail.resolutionHint')}>
              <Textarea
                value={resolution}
                onChange={(event) => setResolution(event.target.value)}
                placeholder={t('detail.resolutionPlaceholder')}
              />
            </Field>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
