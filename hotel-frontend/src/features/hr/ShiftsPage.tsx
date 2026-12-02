import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { addDays, format, parseISO } from 'date-fns';
import { CalendarRange, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { toast } from 'sonner';
import { hrApi } from '@/api/services/hr.service';
import { dayIso } from '@/lib/dates';
import { formatDate, formatDayMonth } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader, Skeleton } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Field, Select } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { departmentsQuery } from '@/api/queries';

export default function ShiftsPage() {
  const { t } = useTranslation(['hr', 'common']);
  const L = useLabels();
  const queryClient = useQueryClient();
  const [weekOffset, setWeekOffset] = useState(0);
  const [departmentId, setDepartmentId] = useState('');
  const [editing, setEditing] = useState<{ id: string; employeeName: string; date: string } | null>(null);

  const departments = useQuery(departmentsQuery);
  const templates = useQuery({ queryKey: ['shiftTemplates'], queryFn: hrApi.shiftTemplates });

  const weekday = (new Date().getDay() + 6) % 7;
  const from = dayIso(-weekday + weekOffset * 7);
  const to = dayIso(-weekday + weekOffset * 7 + 6);

  const shifts = useQuery({
    queryKey: ['shifts', from, to, departmentId],
    queryFn: () => hrApi.shifts({ from, to, departmentId: departmentId || undefined }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, shiftTemplateId }: { id: string; shiftTemplateId: string }) =>
      hrApi.updateShift(id, shiftTemplateId),
    onSuccess: () => {
      toast.success(t('shifts.updated'));
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ['shifts'] });
    },
  });

  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(parseISO(from), index)), [from]);

  const byEmployee = useMemo(() => {
    const map = new Map<string, { name: string; cells: Record<string, { id: string; label: string; type: string }> }>();
    (shifts.data ?? []).forEach((shift) => {
      const entry = map.get(shift.employeeId) ?? { name: shift.employeeName, cells: {} };
      entry.cells[shift.date] = {
        id: shift.id,
        label: shift.startTime === '-' ? t('shifts.dayOff') : `${shift.startTime}`,
        type: shift.shiftType,
      };
      map.set(shift.employeeId, entry);
    });
    return [...map.entries()].slice(0, 40);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shifts.data, t]);

  const coverage = days.map((date) => {
    const iso = format(date, 'yyyy-MM-dd');
    const working = (shifts.data ?? []).filter((shift) => shift.date === iso && shift.shiftType !== 'off').length;
    return { iso, working };
  });

  const TONE: Record<string, string> = {
    morning: 'bg-info-soft text-info-ink',
    evening: 'bg-gold-soft text-gold-ink',
    night: 'bg-brand-soft text-brand-ink',
    split: 'bg-warning-soft text-warning-ink',
    off: 'bg-surface-2 text-ink-subtle',
  };

  return (
    <>
      <PageHeader
        title={t('shifts.title')}
        description={t('shifts.description')}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<ChevronLeft className="size-4" />}
              onClick={() => setWeekOffset((value) => value - 1)}
            >
              {t('shifts.previousWeek')}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setWeekOffset(0)}>
              {t('shifts.thisWeek')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              iconRight={<ChevronRight className="size-4" />}
              onClick={() => setWeekOffset((value) => value + 1)}
            >
              {t('shifts.nextWeek')}
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('shifts.stats.planned')}
          value={shifts.data?.length ?? 0}
          icon={<CalendarRange className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('shifts.stats.workingThisWeek')}
          value={byEmployee.length}
          icon={<Users className="size-4" />}
          tone="info"
        />
        <MiniStat
          label={t('shifts.stats.dailyAverage')}
          value={Math.round(coverage.reduce((acc, day) => acc + day.working, 0) / 7)}
          tone="neutral"
        />
        <MiniStat
          label={t('shifts.stats.lowestStaffing')}
          value={Math.min(...coverage.map((day) => day.working))}
          tone="warning"
        />
      </div>

      <Card className="mb-4 p-4">
        <Field label={t('common:fields.department')} className="max-w-xs">
          <Select
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
            placeholder={t('employees.allDepartments')}
            options={(departments.data ?? []).map((department) => ({ value: department.id, label: department.name }))}
          />
        </Field>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader
          title={`${formatDate(from, 'd MMMM')} - ${formatDate(to, 'd MMMM yyyy')}`}
          description={t('shifts.legendDescription')}
        />

        {shifts.isLoading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 10 }, (_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 min-w-48 border-b border-r border-line bg-surface px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                    {t('common:fields.employee')}
                  </th>
                  {days.map((date) => (
                    <th
                      key={date.toISOString()}
                      className="min-w-24 border-b border-r border-line px-2 py-2 text-center"
                    >
                      <div className="text-xs text-ink-subtle">{formatDate(date, 'EEEE')}</div>
                      <div className="text-sm font-semibold text-ink tabular">{formatDayMonth(date)}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {byEmployee.map(([employeeId, entry]) => (
                  <tr key={employeeId}>
                    <td className="sticky left-0 z-10 border-b border-r border-line bg-surface px-3 py-2 text-ink">
                      {entry.name}
                    </td>
                    {days.map((date) => {
                      const iso = format(date, 'yyyy-MM-dd');
                      const cell = entry.cells[iso];
                      return (
                        <td key={iso} className="border-b border-r border-line p-1">
                          {cell ? (
                            <button
                              type="button"
                              onClick={() => setEditing({ id: cell.id, employeeName: entry.name, date: iso })}
                              className={cn(
                                'w-full rounded-md px-2 py-1.5 text-xs font-medium transition-opacity hover:opacity-80',
                                TONE[cell.type] ?? 'bg-surface-2 text-ink',
                              )}
                            >
                              {cell.label}
                            </button>
                          ) : (
                            <span className="block py-1.5 text-center text-xs text-ink-subtle">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="bg-surface-2 font-medium">
                  <td className="sticky left-0 z-10 border-t-2 border-r border-line bg-surface-2 px-3 py-2 text-ink">
                    {t('shifts.dailyStaffing')}
                  </td>
                  {coverage.map((day) => (
                    <td
                      key={day.iso}
                      className="border-t-2 border-r border-line px-2 py-2 text-center tabular text-ink"
                    >
                      {day.working}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 border-t border-line px-4 py-3 text-xs text-ink-muted">
          {(templates.data ?? []).map((template) => (
            <span key={template.id} className="inline-flex items-center gap-1.5">
              <span className={cn('size-3 rounded', TONE[template.type])} />
              {template.name}
            </span>
          ))}
        </div>
      </Card>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={t('shifts.changeShift')}
        description={editing ? `${editing.employeeName} · ${formatDate(editing.date, 'd MMMM yyyy')}` : ''}
        size="sm"
      >
        <div className="space-y-2">
          {(templates.data ?? []).map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => editing && updateMutation.mutate({ id: editing.id, shiftTemplateId: template.id })}
              className="flex w-full items-center justify-between rounded-lg border border-line px-3 py-2.5 text-left transition-colors hover:border-brand hover:bg-brand-soft"
            >
              <span>
                <span className="block text-sm font-medium text-ink">{template.name}</span>
                <span className="block text-xs text-ink-subtle">
                  {template.startTime === '-'
                    ? t('shifts.noWork')
                    : `${template.startTime} - ${template.endTime} · ${t('shifts.break', { minutes: template.breakMinutes })}`}
                </span>
              </span>
              <Badge tone={L.shiftType.tone(template.type)} size="sm">
                {L.shiftType.label(template.type)}
              </Badge>
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}
