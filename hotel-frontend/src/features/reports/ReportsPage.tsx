import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Download, FileSpreadsheet, Star, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { dashboardApi } from '@/api/services/dashboard.service';
import { reportsApi } from '@/api/services/hr.service';
import { formatDayMonth, formatMoney, formatNumber, formatPercent } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn, downloadBlob, toCsv } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader, ProgressBar } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Tabs } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';
import { ChartCard, SeriesBarChart, TrendLineChart } from '@/components/charts';
import { withColors } from '@/components/charts/series';
import type { PaceRow, ForecastRow, SegmentBreakdown } from '@/types';

const CATEGORIES = ['front_office', 'revenue', 'housekeeping', 'finance', 'hr', 'inventory'] as const;

export default function ReportsPage() {
  const { t } = useTranslation(['reports', 'common', 'channels', 'reservations']);
  const L = useLabels();
  const paceSeries = useMemo(
    () =>
      withColors([
        { key: 'buYil', label: t('pace.thisYear'), format: 'number' as const },
        { key: 'gecenYil', label: t('pace.lastYear'), format: 'number' as const },
        { key: 'butce', label: t('pace.budgetTarget'), format: 'number' as const },
      ]),
    [t],
  );
  const forecastSeries = useMemo(
    () => withColors([{ key: 'gelir', label: t('forecast.estimatedRoomRevenue'), format: 'currency' as const }]),
    [t],
  );
  const [tab, setTab] = useState<'catalog' | 'pace' | 'forecast' | 'segments' | 'satisfaction'>('catalog');
  const [paceDays, setPaceDays] = useState(30);

  const definitions = useQuery({ queryKey: ['reportDefinitions'], queryFn: reportsApi.definitions });
  const pace = useQuery({ queryKey: ['pace', paceDays], queryFn: () => dashboardApi.pace(paceDays) });
  const forecast = useQuery({ queryKey: ['forecastReport'], queryFn: () => dashboardApi.forecast(30) });
  const segments = useQuery({ queryKey: ['segmentsReport'], queryFn: () => dashboardApi.segments() });
  const satisfaction = useQuery({ queryKey: ['satisfaction'], queryFn: reportsApi.satisfaction });

  const paceChart = (pace.data ?? []).map((row) => ({
    date: row.date,
    buYil: row.onTheBooksRooms,
    gecenYil: row.lastYearRooms,
    butce: row.budgetRooms,
  }));

  const forecastChart = (forecast.data ?? []).map((row) => ({ date: row.date, gelir: row.forecastRevenue }));

  const paceColumns: Column<PaceRow>[] = [
    { key: 'date', header: t('common:fields.date'), cell: (row) => formatDayMonth(row.date) },
    { key: 'otb', header: t('pace.onTheBooks'), align: 'right', cell: (row) => row.onTheBooksRooms },
    { key: 'ly', header: t('pace.lastYearShort'), align: 'right', hideBelow: 'md', cell: (row) => row.lastYearRooms },
    {
      key: 'diff',
      header: t('pace.difference'),
      align: 'right',
      cell: (row) => {
        const diff = row.onTheBooksRooms - row.lastYearRooms;
        return (
          <span className={cn('font-medium', diff >= 0 ? 'text-success' : 'text-danger')}>
            {diff > 0 ? '+' : ''}
            {diff}
          </span>
        );
      },
    },
    { key: 'pickup', header: t('pace.pickup7'), align: 'right', hideBelow: 'lg', cell: (row) => row.pickupLast7Days },
    { key: 'budget', header: t('pace.budget'), align: 'right', hideBelow: 'xl', cell: (row) => row.budgetRooms },
    {
      key: 'revenue',
      header: t('revenue'),
      align: 'right',
      cell: (row) => formatMoney(row.onTheBooksRevenue, 'TRY', true),
    },
  ];

  const forecastColumns: Column<ForecastRow>[] = [
    { key: 'date', header: t('common:fields.date'), cell: (row) => formatDayMonth(row.date) },
    { key: 'confirmed', header: t('forecast.confirmedRooms'), align: 'right', cell: (row) => row.confirmedRooms },
    { key: 'forecast', header: t('forecast.forecastSold'), align: 'right', cell: (row) => row.forecastRoomsSold },
    {
      key: 'occupancy',
      header: t('forecast.forecastOccupancy'),
      align: 'right',
      cell: (row) => (
        <span
          className={cn(
            row.forecastOccupancy >= 90 ? 'text-danger' : row.forecastOccupancy >= 75 ? 'text-success' : 'text-ink',
          )}
        >
          {formatPercent(row.forecastOccupancy, 0)}
        </span>
      ),
    },
    {
      key: 'adr',
      header: t('forecast.forecastAdr'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatMoney(row.forecastAdr),
    },
    {
      key: 'group',
      header: t('forecast.groupBlock'),
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => row.groupBlockRooms,
    },
    {
      key: 'revenue',
      header: t('forecast.forecastRevenue'),
      align: 'right',
      cell: (row) => formatMoney(row.forecastRevenue, 'TRY', true),
    },
  ];

  const segmentColumns: Column<SegmentBreakdown>[] = [
    {
      key: 'label',
      header: t('channels:columns.channel'),
      cell: (row) => <span className="font-medium text-ink">{L.bookingSource.label(row.key)}</span>,
    },
    {
      key: 'nights',
      header: t('channels:columns.roomNights'),
      align: 'right',
      cell: (row) => formatNumber(row.roomNights),
    },
    { key: 'revenue', header: t('revenue'), align: 'right', cell: (row) => formatMoney(row.revenue, 'TRY', true) },
    { key: 'adr', header: 'ADR', align: 'right', cell: (row) => formatMoney(row.adr) },
    {
      key: 'share',
      header: t('segments.share'),
      width: '180px',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <ProgressBar value={row.share} tone="brand" />
          <span className="w-12 text-right text-xs tabular text-ink-muted">{formatPercent(row.share, 0)}</span>
        </div>
      ),
    },
  ];

  const exportPace = () => {
    downloadBlob(`${t('pace.exportFileName')}.csv`, toCsv(pace.data ?? []));
    toast.success(t('downloaded'));
  };

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'catalog', label: t('tabs.catalog'), count: definitions.data?.length ?? 0 },
          { value: 'pace', label: t('tabs.pace') },
          { value: 'forecast', label: t('tabs.forecast') },
          { value: 'segments', label: t('tabs.segments') },
          { value: 'satisfaction', label: t('tabs.satisfaction') },
        ]}
      />

      {tab === 'catalog' ? (
        <div className="space-y-5">
          {CATEGORIES.map((category) => {
            const reports = (definitions.data ?? []).filter((report) => report.category === category);
            if (!reports.length) return null;
            return (
              <div key={category}>
                <h2 className="mb-2.5 text-sm font-semibold uppercase tracking-wide text-ink-subtle">
                  {t(`categories.${category}`)}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {reports.map((report) => (
                    <Card key={report.key} className="flex flex-col p-4">
                      <div className="flex items-start gap-3">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
                          <FileSpreadsheet className="size-4.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-ink">{t(`catalog.${report.key}.name`)}</p>
                          <p className="mt-0.5 text-xs text-ink-muted">{t(`catalog.${report.key}.description`)}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {report.formats.map((format) => (
                          <Badge key={format} tone="neutral" size="sm">
                            {format.toUpperCase()}
                          </Badge>
                        ))}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-3"
                        icon={<Download className="size-4" />}
                        onClick={() => toast.info(t('generating', { name: t(`catalog.${report.key}.name`) }))}
                      >
                        {t('generate')}
                      </Button>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {tab === 'pace' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              value={String(paceDays)}
              onChange={(value) => setPaceDays(Number(value))}
              options={[
                { value: '14', label: t('reservations:tapeChart.dayCount', { count: 14 }) },
                { value: '30', label: t('reservations:tapeChart.dayCount', { count: 30 }) },
                { value: '60', label: t('reservations:tapeChart.dayCount', { count: 60 }) },
              ]}
            />
            <Button variant="outline" icon={<Download className="size-4" />} onClick={exportPace}>
              {t('common:actions.export')}
            </Button>
          </div>

          <ChartCard
            title={t('tabs.pace')}
            description={t('pace.description')}
            series={paceSeries}
            data={paceChart}
            labelKey="date"
            labelFormatter={formatDayMonth}
            height={320}
          >
            <TrendLineChart data={paceChart} series={paceSeries} labelKey="date" labelFormatter={formatDayMonth} />
          </ChartCard>

          <Card className="overflow-hidden">
            <CardHeader title={t('pace.dailyBreakdown')} icon={<TrendingUp className="size-4.5" />} />
            <DataTable
              columns={paceColumns}
              rows={pace.data ?? []}
              loading={pace.isLoading}
              rowKey={(row) => row.date}
              dense
            />
          </Card>
        </div>
      ) : null}

      {tab === 'forecast' ? (
        <div className="space-y-4">
          <ChartCard
            title={t('forecast.chartTitle')}
            description={t('forecast.chartDescription')}
            series={forecastSeries}
            data={forecastChart}
            labelKey="date"
            labelFormatter={formatDayMonth}
            height={300}
          >
            <SeriesBarChart
              data={forecastChart}
              series={forecastSeries}
              labelKey="date"
              labelFormatter={formatDayMonth}
            />
          </ChartCard>

          <Card className="overflow-hidden">
            <CardHeader title={t('forecast.tableTitle')} />
            <DataTable
              columns={forecastColumns}
              rows={forecast.data ?? []}
              loading={forecast.isLoading}
              rowKey={(row) => row.date}
              dense
            />
          </Card>
        </div>
      ) : null}

      {tab === 'segments' ? (
        <Card className="overflow-hidden">
          <CardHeader title={t('segments.title')} description={t('segments.description')} />
          <DataTable
            columns={segmentColumns}
            rows={segments.data ?? []}
            loading={segments.isLoading}
            rowKey={(row) => row.key}
          />
        </Card>
      ) : null}

      {tab === 'satisfaction' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {(satisfaction.data ?? []).map((source) => (
            <Card key={source.source}>
              <CardHeader
                title={source.source}
                description={t('satisfaction.reviewCount', {
                  count: source.reviewCount,
                  formatted: formatNumber(source.reviewCount),
                })}
                icon={<Star className="size-4.5" />}
                action={
                  <div className="text-right">
                    <p className="text-2xl font-semibold text-ink tabular">
                      {source.score} <span className="text-sm text-ink-subtle">/ {source.maxScore}</span>
                    </p>
                    <p className={cn('text-xs tabular', source.change >= 0 ? 'text-success' : 'text-danger')}>
                      {source.change > 0 ? '+' : ''}
                      {source.change.toFixed(1)} {t('satisfaction.points')}
                    </p>
                  </div>
                }
              />
              <div className="space-y-3 p-5">
                {source.categories.map((category) => (
                  <div key={category.name}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="text-ink-muted">{category.name}</span>
                      <span className="tabular font-medium text-ink">{category.score}</span>
                    </div>
                    <ProgressBar
                      value={(category.score / source.maxScore) * 100}
                      tone={
                        category.score / source.maxScore >= 0.9
                          ? 'success'
                          : category.score / source.maxScore >= 0.8
                            ? 'brand'
                            : 'warning'
                      }
                    />
                  </div>
                ))}
              </div>
            </Card>
          ))}

          <Card className="sm:col-span-2">
            <CardHeader title={t('satisfaction.summaryTitle')} />
            <div className="grid gap-3 p-5 sm:grid-cols-3">
              <MiniStat label={t('satisfaction.highestArea')} value={t('satisfaction.location')} tone="success" />
              <MiniStat label={t('satisfaction.lowestArea')} value={t('satisfaction.valueForMoney')} tone="warning" />
              <MiniStat
                label={t('satisfaction.totalReviews')}
                value={formatNumber((satisfaction.data ?? []).reduce((acc, item) => acc + item.reviewCount, 0))}
                tone="brand"
              />
            </div>
          </Card>
        </div>
      ) : null}
    </>
  );
}
