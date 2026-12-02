import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  CircleAlert,
  Info,
  LogIn,
  LogOut,
  Percent,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { dashboardApi } from '@/api/services/dashboard.service';
import { frontDeskApi } from '@/api/services/frontdesk.service';
import { housekeepingApi } from '@/api/services/operations.service';
import { roomsQuery } from '@/api/queries';
import { formatDayMonth, formatMoney, formatNumber, formatPercent } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, EmptyState, PageHeader, ProgressBar, Skeleton } from '@/components/ui/primitives';
import { StatCard } from '@/components/common/StatCard';
import { ChartCard, SharePieChart, TrendAreaChart, TrendLineChart } from '@/components/charts';
import { SERIES_COLORS, withColors } from '@/components/charts/series';

const SEVERITY = {
  info: { icon: Info, tone: 'info' as const },
  warning: { icon: AlertTriangle, tone: 'warning' as const },
  critical: { icon: CircleAlert, tone: 'danger' as const },
};

const TASK_SUMMARY_STATUSES = ['pending', 'in_progress', 'blocked', 'inspected'] as const;

export default function DashboardPage() {
  const { t } = useTranslation(['dashboard', 'common', 'nav']);
  const L = useLabels();

  const kpis = useQuery({ queryKey: ['dashboard', 'kpis'], queryFn: () => dashboardApi.kpis() });
  const series = useQuery({ queryKey: ['dashboard', 'series'], queryFn: () => dashboardApi.series(30) });
  const segments = useQuery({ queryKey: ['dashboard', 'segments'], queryFn: () => dashboardApi.segments() });
  const alerts = useQuery({ queryKey: ['dashboard', 'alerts'], queryFn: dashboardApi.alerts });
  const forecast = useQuery({ queryKey: ['dashboard', 'forecast'], queryFn: () => dashboardApi.forecast(7) });
  const arrivals = useQuery({ queryKey: ['frontdesk', 'arrivals'], queryFn: () => frontDeskApi.arrivals() });
  const departures = useQuery({ queryKey: ['frontdesk', 'departures'], queryFn: () => frontDeskApi.departures() });
  const rooms = useQuery(roomsQuery);
  const tasks = useQuery({ queryKey: ['housekeeping', 'tasks', 'today'], queryFn: () => housekeepingApi.tasks() });

  const revenueSeries = useMemo(
    () =>
      withColors([
        { key: 'odaGeliri', label: t('series.roomRevenue'), format: 'currency' as const },
        { key: 'yiyecekIcecek', label: t('series.foodBeverage'), format: 'currency' as const },
        { key: 'diger', label: t('series.otherRevenue'), format: 'currency' as const },
      ]),
    [t],
  );
  const occupancySeries = useMemo(
    () => withColors([{ key: 'doluluk', label: t('kpi.occupancy'), format: 'percent' as const }]),
    [t],
  );
  const rateSeries = useMemo(
    () =>
      withColors([
        { key: 'adr', label: t('series.adr'), format: 'currency' as const },
        { key: 'revpar', label: t('series.revpar'), format: 'currency' as const },
      ]),
    [t],
  );

  const today = kpis.data?.today;
  const find = (key: string) => kpis.data?.comparisons.find((c) => c.key === key);

  const roomBuckets = (rooms.data ?? []).reduce<Record<string, number>>((acc, room) => {
    acc[room.status] = (acc[room.status] ?? 0) + 1;
    return acc;
  }, {});

  const pendingArrivals = (arrivals.data ?? []).filter((r) => r.status !== 'checked_in').length;
  const pendingDepartures = (departures.data ?? []).filter((r) => r.status !== 'checked_out').length;
  const taskDone = (tasks.data ?? []).filter((task) => ['done', 'inspected'].includes(task.status)).length;
  const taskTotal = tasks.data?.length ?? 0;

  const panels = [
    {
      key: 'arrivals',
      title: t('panels.todayArrivals'),
      icon: LogIn,
      data: arrivals,
      empty: t('panels.noArrivals'),
      href: '/front-desk',
    },
    {
      key: 'departures',
      title: t('panels.todayDepartures'),
      icon: LogOut,
      data: departures,
      empty: t('panels.noDepartures'),
      href: '/front-desk',
    },
  ];

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Link
            to="/front-desk"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover"
          >
            {t('goToDailyOperations')}
            <ArrowRight className="size-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label={t('kpi.occupancy')}
          value={today ? formatPercent(today.occupancyRate) : '-'}
          delta={find('occupancy')?.changePercent}
          hint={
            today ? t('stats.occupancyHint', { sold: today.roomsSold, available: today.roomsAvailable }) : undefined
          }
          icon={<Percent className="size-4" />}
          loading={kpis.isLoading}
          accent="brand"
        />
        <StatCard
          label={t('kpi.adr')}
          value={today ? formatMoney(today.adr) : '-'}
          delta={find('adr')?.changePercent}
          hint={t('stats.adrHint')}
          icon={<TrendingUp className="size-4" />}
          loading={kpis.isLoading}
          accent="info"
        />
        <StatCard
          label={t('kpi.revpar')}
          value={today ? formatMoney(today.revpar) : '-'}
          delta={find('revpar')?.changePercent}
          hint={t('stats.revparHint')}
          icon={<Wallet className="size-4" />}
          loading={kpis.isLoading}
          accent="gold"
        />
        <StatCard
          label={t('stats.dailyRevenue')}
          value={today ? formatMoney(today.totalRevenue, 'TRY', true) : '-'}
          delta={find('totalRevenue')?.changePercent}
          hint={t('stats.allDepartments')}
          icon={<Wallet className="size-4" />}
          loading={kpis.isLoading}
          accent="success"
        />
        <StatCard
          label={t('stats.inHouseGuests')}
          value={today ? formatNumber(today.inHouseGuests) : '-'}
          hint={today ? t('stats.stayoversHint', { count: today.stayovers }) : undefined}
          icon={<Users className="size-4" />}
          loading={kpis.isLoading}
          accent="brand"
        />
        <StatCard
          label={t('stats.arrivalsDepartures')}
          value={today ? `${today.arrivals} / ${today.departures}` : '-'}
          hint={t('stats.pendingMovements', { arrivals: pendingArrivals, departures: pendingDepartures })}
          icon={<LogIn className="size-4" />}
          loading={kpis.isLoading}
          accent="warning"
        />
      </div>

      {alerts.data && alerts.data.length > 0 ? (
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {alerts.data.map((alert) => {
            const { icon: Icon, tone } = SEVERITY[alert.severity];
            return (
              <Card key={alert.id} className="flex items-start gap-3 p-4">
                <span
                  className={cn(
                    'inline-flex size-8 shrink-0 items-center justify-center rounded-lg',
                    tone === 'danger'
                      ? 'bg-danger-soft text-danger-ink'
                      : tone === 'warning'
                        ? 'bg-warning-soft text-warning-ink'
                        : 'bg-info-soft text-info-ink',
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-ink">
                      {t(`alerts.${alert.code}.title`, { count: alert.count })}
                    </p>
                    <Badge tone="neutral" size="sm">
                      {t(alert.moduleKey, { ns: 'nav' })}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{t(`alerts.${alert.code}.description`)}</p>
                  {alert.actionHref ? (
                    <Link
                      to={alert.actionHref}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                    >
                      {t(`alerts.${alert.code}.action`)}
                      <ArrowRight className="size-3.5" />
                    </Link>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title={t('charts.revenueBreakdown')}
          description={t('charts.revenueBreakdownDescription')}
          series={revenueSeries}
          data={series.data ?? []}
          labelKey="date"
          labelFormatter={formatDayMonth}
          height={300}
        >
          <TrendAreaChart
            data={series.data ?? []}
            series={revenueSeries}
            labelKey="date"
            labelFormatter={formatDayMonth}
          />
        </ChartCard>

        <Card className="overflow-hidden">
          <CardHeader title={t('charts.bookingSources')} description={t('charts.bookingSourcesDescription')} />
          <div className="h-[300px] px-2 pb-2 pt-3">
            {segments.isLoading ? (
              <div className="flex h-full items-center justify-center">
                <Skeleton className="size-40 rounded-full" />
              </div>
            ) : (
              <SharePieChart
                // Top five channels, the rest folded into "Other".
                data={[
                  ...(segments.data ?? [])
                    .slice(0, 5)
                    .map((item) => ({ name: L.bookingSource.label(item.key), value: item.revenue })),
                  ...((segments.data ?? []).length > 5
                    ? [
                        {
                          name: t('charts.otherChannels'),
                          value: (segments.data ?? []).slice(5).reduce((acc, item) => acc + item.revenue, 0),
                        },
                      ]
                    : []),
                ]}
                nameKey="name"
                valueKey="value"
                colors={[...SERIES_COLORS.slice(0, 5), 'var(--c-line-strong)']}
              />
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <ChartCard
          title={t('kpi.occupancy')}
          description={t('charts.occupancyDescription')}
          series={occupancySeries}
          data={series.data ?? []}
          labelKey="date"
          labelFormatter={formatDayMonth}
          height={240}
        >
          <TrendLineChart
            data={series.data ?? []}
            series={occupancySeries}
            labelKey="date"
            labelFormatter={formatDayMonth}
            yFormat={(value) => `${value}%`}
          />
        </ChartCard>

        <ChartCard
          title={t('charts.adrRevpar')}
          description={t('charts.adrRevparDescription')}
          series={rateSeries}
          data={series.data ?? []}
          labelKey="date"
          labelFormatter={formatDayMonth}
          height={240}
        >
          <TrendLineChart
            data={series.data ?? []}
            series={rateSeries}
            labelKey="date"
            labelFormatter={formatDayMonth}
          />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title={t('panels.roomStatus')}
            icon={<BedDouble className="size-4.5" />}
            description={`${rooms.data?.length ?? 0} ${t('common:units.room', { count: rooms.data?.length ?? 0 })}`}
          />
          <div className="space-y-3 p-5">
            {rooms.isLoading
              ? Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-6 w-full" />)
              : Object.entries(roomBuckets)
                  .sort((a, b) => b[1] - a[1])
                  .map(([status, count]) => (
                    <div key={status}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="text-ink-muted">{L.roomStatus.label(status)}</span>
                        <span className="tabular font-medium text-ink">{count}</span>
                      </div>
                      <ProgressBar
                        value={(count / Math.max(1, rooms.data?.length ?? 1)) * 100}
                        tone={L.roomStatus.tone(status)}
                      />
                    </div>
                  ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t('nav:sections.housekeeping')}
            icon={<Sparkles className="size-4.5" />}
            description={t('panels.todaysCleaningTasks')}
            action={
              <Link to="/housekeeping" className="text-xs font-medium text-brand hover:underline">
                {t('common:actions.openPanel')}
              </Link>
            }
          />
          <div className="p-5">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold text-ink tabular">{taskDone}</span>
              <span className="text-sm text-ink-muted">{t('panels.tasksCompleted', { total: taskTotal })}</span>
            </div>
            <ProgressBar
              className="mt-3"
              value={taskTotal ? (taskDone / taskTotal) * 100 : 0}
              tone="success"
              showLabel
            />
            <div className="mt-4 grid grid-cols-2 gap-3">
              {TASK_SUMMARY_STATUSES.map((status) => {
                const count = (tasks.data ?? []).filter((task) => task.status === status).length;
                return (
                  <div key={status} className="rounded-lg border border-line px-3 py-2">
                    <p className="text-xs text-ink-subtle">{L.hkTaskStatus.label(status)}</p>
                    <p className="text-lg font-semibold text-ink tabular">{count}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t('panels.sevenDayForecast')}
            icon={<TrendingUp className="size-4.5" />}
            description={t('panels.forecastDescription')}
          />
          <div className="p-2">
            {forecast.isLoading ? (
              <div className="space-y-2 p-3">
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton key={index} className="h-8 w-full" />
                ))}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wide text-ink-subtle">
                    <th className="px-3 py-2 text-left font-semibold">{t('common:fields.date')}</th>
                    <th className="px-3 py-2 text-right font-semibold">{t('common:fields.room')}</th>
                    <th className="px-3 py-2 text-right font-semibold">{t('kpi.occupancyShort')}</th>
                    <th className="px-3 py-2 text-right font-semibold">{t('panels.revenue')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(forecast.data ?? []).map((row) => (
                    <tr key={row.date} className="border-t border-line">
                      <td className="px-3 py-2 text-ink">{formatDayMonth(row.date)}</td>
                      <td className="px-3 py-2 text-right tabular text-ink">{row.forecastRoomsSold}</td>
                      <td className="px-3 py-2 text-right tabular">
                        <span
                          className={
                            row.forecastOccupancy >= 85
                              ? 'text-success'
                              : row.forecastOccupancy < 55
                                ? 'text-warning'
                                : 'text-ink'
                          }
                        >
                          {formatPercent(row.forecastOccupancy, 0)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right tabular text-ink">
                        {formatMoney(row.forecastRevenue, 'TRY', true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {panels.map((panel) => (
          <Card key={panel.key} className="overflow-hidden">
            <CardHeader
              title={panel.title}
              icon={<panel.icon className="size-4.5" />}
              description={t('panels.reservationCount', { count: panel.data.data?.length ?? 0 })}
              action={
                <Link to={panel.href} className="text-xs font-medium text-brand hover:underline">
                  {t('common:actions.viewAll')}
                </Link>
              }
            />
            {panel.data.isLoading ? (
              <div className="space-y-2 p-5">
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            ) : panel.data.data?.length === 0 ? (
              <EmptyState title={panel.empty} />
            ) : (
              <ul className="divide-y divide-line">
                {(panel.data.data ?? []).slice(0, 6).map((reservation) => (
                  <li key={reservation.id}>
                    <Link
                      to={`/reservations/${reservation.id}`}
                      className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2"
                    >
                      <span className="inline-flex h-9 min-w-12 items-center justify-center rounded-lg bg-surface-2 px-2 text-sm font-semibold text-ink tabular">
                        {reservation.roomStays[0].roomNumber ?? '—'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-ink">
                            {reservation.primaryGuest.fullName}
                          </span>
                          {reservation.primaryGuest.vip ? (
                            <Badge tone="gold" size="sm">
                              VIP
                            </Badge>
                          ) : null}
                        </span>
                        <span className="block truncate text-xs text-ink-subtle">
                          {reservation.code} · {reservation.nights}{' '}
                          {t('common:units.night', { count: reservation.nights })} · {reservation.adults}{' '}
                          {t('common:units.adult', { count: reservation.adults })}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block text-sm font-medium text-ink tabular">
                          {formatMoney(reservation.balance)}
                        </span>
                        <span className="block text-[11px] text-ink-subtle">{t('common:fields.balance')}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
