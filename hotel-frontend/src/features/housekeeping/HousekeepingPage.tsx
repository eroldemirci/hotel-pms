import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCheck, ClipboardList, Clock, DoorClosed, PackageSearch, Play, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import type { HousekeepingTask, HousekeepingTaskStatus, LostAndFoundItem } from '@/types';
import { housekeepingApi, type HousekeeperWorkload } from '@/api/services/operations.service';
import { hrApi } from '@/api/services/hr.service';
import { dayIso } from '@/lib/dates';
import { formatDate, formatDateTime, formatDuration } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader, ProgressBar, Skeleton } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Modal, Tabs } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Field, SearchInput, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

const BOARD_COLUMNS: HousekeepingTaskStatus[] = ['pending', 'in_progress', 'done', 'inspected'];

function TaskCard({
  task,
  onAdvance,
  onAssign,
  pending,
}: {
  task: HousekeepingTask;
  onAdvance: (status: HousekeepingTaskStatus) => void;
  onAssign: () => void;
  pending: boolean;
}) {
  const { t } = useTranslation(['housekeeping', 'common', 'frontdesk']);
  const L = useLabels();
  const next: Record<HousekeepingTaskStatus, HousekeepingTaskStatus | null> = {
    pending: 'in_progress',
    in_progress: 'done',
    done: 'inspected',
    inspected: null,
    blocked: 'pending',
  };
  const nextStatus = next[task.status];

  return (
    <div className="rounded-lg border border-line bg-surface p-3 shadow-soft">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-ink tabular">
            {t('common:fields.room')} {task.roomNumber}
          </p>
          <p className="text-xs text-ink-subtle">{t('frontdesk:floor', { floor: task.floor })}</p>
        </div>
        <Badge tone={L.priority.tone(task.priority)} size="sm">
          {L.priority.label(task.priority)}
        </Badge>
      </div>

      <Badge tone={L.hkTaskType.tone(task.type)} size="sm" className="mt-2">
        {L.hkTaskType.label(task.type)}
      </Badge>

      <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-muted">
        <Clock className="size-3.5" />
        {formatDuration(task.estimatedMinutes)}
        {task.actualMinutes ? (
          <span className="text-ink-subtle">
            · {t('actualDuration', { duration: formatDuration(task.actualMinutes) })}
          </span>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onAssign}
        className="mt-2 flex w-full items-center gap-1.5 rounded-md bg-surface-2 px-2 py-1.5 text-xs text-ink-muted hover:bg-surface-3"
      >
        <UserCheck className="size-3.5" />
        {task.assignedToName ?? t('assignEmployee')}
      </button>

      {task.dndActive ? (
        <p className="mt-2 flex items-center gap-1.5 rounded-md bg-warning-soft px-2 py-1 text-[11px] text-warning-ink">
          <DoorClosed className="size-3.5" />
          {t('dndActive')}
        </p>
      ) : null}

      {task.notes ? <p className="mt-2 text-[11px] text-ink-subtle">{task.notes}</p> : null}

      {nextStatus ? (
        <Button
          size="xs"
          variant={task.status === 'pending' ? 'primary' : 'secondary'}
          block
          className="mt-2.5"
          loading={pending}
          icon={task.status === 'pending' ? <Play className="size-3.5" /> : <CheckCheck className="size-3.5" />}
          onClick={() => onAdvance(nextStatus)}
        >
          {L.hkTaskStatus.label(nextStatus)}
        </Button>
      ) : null}
    </div>
  );
}

export default function HousekeepingPage() {
  const { t } = useTranslation(['housekeeping', 'common', 'frontdesk', 'rooms']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'board' | 'workload' | 'lostfound'>('board');
  const [date, setDate] = useState(dayIso(0));
  const [floor, setFloor] = useState('');
  const [search, setSearch] = useState('');
  const [assignTarget, setAssignTarget] = useState<HousekeepingTask | null>(null);

  const tasks = useQuery({
    queryKey: ['housekeeping', 'tasks', date, floor, search],
    queryFn: () => housekeepingApi.tasks({ date, floor: floor ? Number(floor) : undefined, search }),
  });
  const workload = useQuery({
    queryKey: ['housekeeping', 'workload', date],
    queryFn: () => housekeepingApi.workload(date),
  });
  const lostFound = useQuery({
    queryKey: ['housekeeping', 'lostfound'],
    queryFn: () => housekeepingApi.lostAndFound(),
  });
  const employees = useQuery({
    queryKey: ['employees', 'hk'],
    queryFn: () => hrApi.employees({ pageSize: 100, status: 'active' }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: HousekeepingTaskStatus }) =>
      housekeepingApi.updateStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['housekeeping'] });
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
    },
  });

  const assignMutation = useMutation({
    mutationFn: ({ taskIds, employeeId }: { taskIds: string[]; employeeId: string }) =>
      housekeepingApi.assign(taskIds, employeeId),
    onSuccess: () => {
      toast.success(t('taskAssigned'));
      setAssignTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['housekeeping'] });
    },
  });

  const list = tasks.data ?? [];
  const done = list.filter((task) => ['done', 'inspected'].includes(task.status)).length;
  const blocked = list.filter((task) => task.status === 'blocked').length;
  const unassigned = list.filter((task) => !task.assignedToId).length;

  const workloadColumns: Column<HousekeeperWorkload>[] = [
    {
      key: 'name',
      header: t('common:fields.employee'),
      cell: (row) => <span className="font-medium text-ink">{row.employeeName}</span>,
    },
    { key: 'assigned', header: t('workload.assigned'), align: 'right', cell: (row) => row.assigned },
    { key: 'done', header: t('workload.completed'), align: 'right', cell: (row) => row.done },
    { key: 'pending', header: t('workload.pending'), align: 'right', cell: (row) => row.pending },
    {
      key: 'estimated',
      header: t('workload.plannedTime'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatDuration(row.estimatedMinutes),
    },
    {
      key: 'actual',
      header: t('workload.actualTime'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatDuration(row.actualMinutes),
    },
    {
      key: 'efficiency',
      header: t('workload.efficiency'),
      align: 'right',
      cell: (row) => (
        <span
          className={cn(
            'font-medium',
            row.efficiency >= 100 ? 'text-success' : row.efficiency >= 85 ? 'text-warning' : 'text-danger',
          )}
        >
          {row.efficiency}%
        </span>
      ),
    },
    {
      key: 'progress',
      header: t('workload.progress'),
      width: '160px',
      cell: (row) => <ProgressBar value={(row.done / Math.max(1, row.assigned)) * 100} tone="brand" showLabel />,
    },
  ];

  const lostFoundColumns: Column<LostAndFoundItem>[] = [
    {
      key: 'code',
      header: t('lostFound.recordNo'),
      cell: (row) => <span className="font-medium text-ink tabular">{row.code}</span>,
    },
    { key: 'desc', header: t('lostFound.item'), cell: (row) => <span className="text-ink">{row.description}</span> },
    {
      key: 'category',
      header: t('common:fields.category'),
      hideBelow: 'md',
      cell: (row) => (
        <Badge tone="neutral" size="sm">
          {row.category}
        </Badge>
      ),
    },
    {
      key: 'location',
      header: t('lostFound.foundLocation'),
      hideBelow: 'lg',
      cell: (row) => `${row.location}${row.roomNumber ? ` · ${t('common:fields.room')} ${row.roomNumber}` : ''}`,
    },
    {
      key: 'found',
      header: t('lostFound.foundAt'),
      align: 'right',
      hideBelow: 'sm',
      cell: (row) => formatDateTime(row.foundAt),
    },
    { key: 'storage', header: t('lostFound.storage'), hideBelow: 'xl', cell: (row) => row.storageLocation },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => {
        const tone = { stored: 'info', claimed: 'warning', returned: 'success', disposed: 'neutral' } as const;
        return <Badge tone={tone[row.status]}>{t(`lostFound.statuses.${row.status}`)}</Badge>;
      },
    },
  ];

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('stats.todaysTasks')}
          value={list.length}
          icon={<ClipboardList className="size-4" />}
          tone="brand"
        />
        <MiniStat label={t('workload.completed')} value={`${done} / ${list.length}`} tone="success" />
        <MiniStat label={t('stats.unassigned')} value={unassigned} tone={unassigned ? 'warning' : 'success'} />
        <MiniStat label={t('stats.blocked')} value={blocked} tone={blocked ? 'danger' : 'success'} />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'board', label: t('tabs.board'), count: list.length },
          { value: 'workload', label: t('tabs.workload'), count: workload.data?.length ?? 0 },
          { value: 'lostfound', label: t('tabs.lostFound'), count: lostFound.data?.length ?? 0 },
        ]}
      />

      {tab === 'board' ? (
        <>
          <Card className="mb-4 grid gap-3 p-4 sm:grid-cols-3">
            <Field label={t('common:fields.date')}>
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </Field>
            <Field label={t('rooms:floorLabel')}>
              <Select
                value={floor}
                onChange={(event) => setFloor(event.target.value)}
                placeholder={t('rooms:filters.allFloors')}
                options={Array.from({ length: 8 }, (_, index) => ({
                  value: String(index + 1),
                  label: t('frontdesk:floor', { floor: index + 1 }),
                }))}
              />
            </Field>
            <Field label={t('common:actions.search')}>
              <SearchInput
                placeholder={t('searchPlaceholder')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </Field>
          </Card>

          {tasks.isLoading ? (
            <div className="grid gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-72 w-full" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-4">
              {BOARD_COLUMNS.map((status) => {
                const columnTasks = list.filter((task) => task.status === status);
                return (
                  <div key={status} className="rounded-card border border-line bg-surface-2/50 p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-semibold text-ink">{L.hkTaskStatus.label(status)}</p>
                      <Badge tone={L.hkTaskStatus.tone(status)} size="sm">
                        {columnTasks.length}
                      </Badge>
                    </div>
                    <div className="max-h-[560px] space-y-2 overflow-y-auto">
                      {columnTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          pending={statusMutation.isPending && statusMutation.variables?.id === task.id}
                          onAdvance={(status) => statusMutation.mutate({ id: task.id, status })}
                          onAssign={() => setAssignTarget(task)}
                        />
                      ))}
                      {columnTasks.length === 0 ? (
                        <p className="py-8 text-center text-xs text-ink-subtle">{t('noTasksInColumn')}</p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {tab === 'workload' ? (
        <Card className="overflow-hidden">
          <CardHeader title={t('workload.title')} description={t('workload.description', { date: formatDate(date) })} />
          <DataTable
            columns={workloadColumns}
            rows={workload.data ?? []}
            loading={workload.isLoading}
            rowKey={(row) => row.employeeId}
          />
        </Card>
      ) : null}

      {tab === 'lostfound' ? (
        <Card className="overflow-hidden">
          <CardHeader
            title={t('lostFound.title')}
            icon={<PackageSearch className="size-4.5" />}
            description={t('lostFound.description')}
          />
          <DataTable
            columns={lostFoundColumns}
            rows={lostFound.data ?? []}
            loading={lostFound.isLoading}
            rowKey={(row) => row.id}
          />
        </Card>
      ) : null}

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={t('assignEmployee')}
        description={
          assignTarget
            ? `${t('common:fields.room')} ${assignTarget.roomNumber} · ${L.hkTaskType.label(assignTarget.type)}`
            : ''
        }
        size="sm"
      >
        <div className="max-h-80 space-y-1 overflow-y-auto">
          {(employees.data?.items ?? [])
            .filter((employee) => employee.departmentName === 'Kat Hizmetleri')
            .map((employee) => (
              <button
                key={employee.id}
                type="button"
                onClick={() =>
                  assignTarget && assignMutation.mutate({ taskIds: [assignTarget.id], employeeId: employee.id })
                }
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-surface-2"
              >
                <span>
                  <span className="block font-medium text-ink">{employee.fullName}</span>
                  <span className="block text-xs text-ink-subtle">{employee.positionTitle}</span>
                </span>
                {assignTarget?.assignedToId === employee.id ? (
                  <Badge tone="brand" size="sm">
                    {t('assigned')}
                  </Badge>
                ) : null}
              </button>
            ))}
        </div>
      </Modal>
    </>
  );
}
