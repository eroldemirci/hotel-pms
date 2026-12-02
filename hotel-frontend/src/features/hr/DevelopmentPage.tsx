import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Award, GraduationCap, Star, TriangleAlert } from 'lucide-react';
import type { PerformanceReview, TrainingRecord } from '@/types';
import { hrApi } from '@/api/services/hr.service';
import { formatDate } from '@/lib/format';
import { summaryApi } from '@/api/services/summary.service';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, DataList, PageHeader, ProgressBar } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Drawer, Tabs } from '@/components/ui/overlay';
import { SearchInput, Select, Field } from '@/components/ui/form';
import { MiniStat } from '@/components/common/StatCard';

const TRAINING_STATUS_TONE = {
  planned: 'info',
  in_progress: 'warning',
  completed: 'success',
  expired: 'danger',
} as const;

export default function DevelopmentPage() {
  const { t } = useTranslation(['hr', 'common', 'accounting']);
  const [tab, setTab] = useState<'reviews' | 'trainings'>('reviews');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<PerformanceReview | null>(null);

  const reviews = useQuery({
    queryKey: ['reviews', page, search],
    queryFn: () => hrApi.reviews({ page, pageSize: 20, search }),
    enabled: tab === 'reviews',
  });
  const trainings = useQuery({
    queryKey: ['trainings', page, search, status],
    queryFn: () => hrApi.trainings({ page, pageSize: 20, search, status: status || undefined }),
    enabled: tab === 'trainings',
  });

  const { data: summary } = useQuery({ queryKey: ['development', 'summary'], queryFn: summaryApi.development });
  const expiredTrainings = summary?.expiredTrainings ?? 0;

  const reviewColumns: Column<PerformanceReview>[] = [
    {
      key: 'employee',
      header: t('common:fields.employee'),
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.employeeName}</p>
          <p className="truncate text-xs text-ink-subtle">
            {t('development.reviewer')}: {row.reviewerName}
          </p>
        </div>
      ),
    },
    { key: 'period', header: t('accounting:journal.period'), hideBelow: 'md', cell: (row) => row.period },
    {
      key: 'score',
      header: t('development.overallScore'),
      align: 'right',
      cell: (row) => (
        <span
          className={cn(
            'font-semibold tabular',
            row.overallScore >= 4.2 ? 'text-success' : row.overallScore < 3 ? 'text-danger' : 'text-ink',
          )}
        >
          {row.overallScore.toFixed(2)} / 5
        </span>
      ),
    },
    {
      key: 'bar',
      header: t('development.distribution'),
      width: '180px',
      hideBelow: 'lg',
      cell: (row) => (
        <ProgressBar
          value={(row.overallScore / 5) * 100}
          tone={row.overallScore >= 4.2 ? 'success' : row.overallScore < 3 ? 'danger' : 'brand'}
        />
      ),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => {
        const tone = { draft: 'neutral', submitted: 'info', acknowledged: 'success' } as const;
        return (
          <Badge tone={tone[row.status]} size="sm">
            {t(`development.reviewStatuses.${row.status}`)}
          </Badge>
        );
      },
    },
  ];

  const trainingColumns: Column<TrainingRecord>[] = [
    {
      key: 'employee',
      header: t('common:fields.employee'),
      cell: (row) => <span className="font-medium text-ink">{row.employeeName}</span>,
    },
    {
      key: 'title',
      header: t('development.training'),
      cell: (row) => <span className="text-sm text-ink">{row.title}</span>,
    },
    {
      key: 'category',
      header: t('common:fields.category'),
      hideBelow: 'md',
      cell: (row) => (
        <Badge tone="neutral" size="sm">
          {t(`development.categories.${row.category}`)}
        </Badge>
      ),
    },
    {
      key: 'provider',
      header: t('development.provider'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-sm text-ink-muted">{row.provider}</span>,
    },
    {
      key: 'completed',
      header: t('development.completedAt'),
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => formatDate(row.completedAt),
    },
    {
      key: 'expires',
      header: t('development.validUntil'),
      align: 'right',
      cell: (row) => (
        <span className={row.status === 'expired' ? 'font-medium text-danger' : 'text-ink'}>
          {formatDate(row.expiresAt)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => (
        <Badge tone={TRAINING_STATUS_TONE[row.status]} size="sm">
          {t(`development.trainingStatuses.${row.status}`)}
        </Badge>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('development.title')} description={t('development.description')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('development.stats.averageScore')}
          value={`${(summary?.averageScore ?? 0).toFixed(2)} / 5`}
          icon={<Star className="size-4" />}
          tone="brand"
        />
        <MiniStat
          label={t('development.stats.topPerformers')}
          value={summary?.topPerformers ?? 0}
          icon={<Award className="size-4" />}
          tone="success"
        />
        <MiniStat
          label={t('development.stats.completedTrainings')}
          value={summary?.completedTrainings ?? 0}
          icon={<GraduationCap className="size-4" />}
          tone="info"
        />
        <MiniStat
          label={t('development.stats.expiredCertificates')}
          value={expiredTrainings}
          tone={expiredTrainings ? 'danger' : 'success'}
          icon={<TriangleAlert className="size-4" />}
        />
      </div>

      <Tabs
        value={tab}
        onChange={(value) => {
          setTab(value);
          setPage(1);
        }}
        className="mb-4"
        items={[
          { value: 'reviews', label: t('development.tabs.reviews'), count: summary?.reviewCount },
          { value: 'trainings', label: t('development.tabs.trainings'), count: summary?.trainingCount },
        ]}
      />

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-3">
          <Field label={t('common:actions.search')} className="sm:col-span-2">
            <SearchInput
              placeholder={tab === 'reviews' ? t('development.searchReviews') : t('development.searchTrainings')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          {tab === 'trainings' ? (
            <Field label={t('common:fields.status')}>
              <Select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                placeholder={t('allStatuses')}
                options={Object.keys(TRAINING_STATUS_TONE).map((value) => ({
                  value,
                  label: t(`development.trainingStatuses.${value}`),
                }))}
              />
            </Field>
          ) : null}
        </div>

        {tab === 'reviews' ? (
          <>
            <DataTable
              columns={reviewColumns}
              rows={reviews.data?.items ?? []}
              loading={reviews.isLoading}
              rowKey={(row) => row.id}
              onRowClick={setSelected}
              emptyTitle={t('development.emptyReviews')}
            />
            {reviews.data ? (
              <Pagination
                page={reviews.data.page}
                totalPages={reviews.data.totalPages}
                total={reviews.data.total}
                pageSize={reviews.data.pageSize}
                onChange={setPage}
              />
            ) : null}
          </>
        ) : (
          <>
            <DataTable
              columns={trainingColumns}
              rows={trainings.data?.items ?? []}
              loading={trainings.isLoading}
              rowKey={(row) => row.id}
              emptyTitle={t('development.emptyTrainings')}
            />
            {trainings.data ? (
              <Pagination
                page={trainings.data.page}
                totalPages={trainings.data.totalPages}
                total={trainings.data.total}
                pageSize={trainings.data.pageSize}
                onChange={setPage}
              />
            ) : null}
          </>
        )}
      </Card>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.employeeName ?? ''}
        description={selected ? t('development.reviewFor', { period: selected.period }) : ''}
        width="sm"
      >
        {selected ? (
          <div className="space-y-5">
            <div className="rounded-lg bg-brand-soft px-4 py-3">
              <p className="text-sm text-brand-ink">{t('development.overallScore')}</p>
              <p className="text-2xl font-semibold text-brand-ink tabular">{selected.overallScore.toFixed(2)} / 5</p>
            </div>

            <Card>
              <CardHeader title={t('development.criteriaScores')} />
              <div className="space-y-3 p-5">
                {selected.scores.map((score) => (
                  <div key={score.criterion}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="text-ink-muted">
                        {score.criterion} <span className="text-ink-subtle">({score.weight}%)</span>
                      </span>
                      <span className="tabular font-medium text-ink">{score.score} / 5</span>
                    </div>
                    <ProgressBar
                      value={(score.score / 5) * 100}
                      tone={score.score >= 4 ? 'success' : score.score < 3 ? 'danger' : 'brand'}
                    />
                  </div>
                ))}
              </div>
            </Card>

            <DataList
              columns={1}
              items={[
                { label: t('development.strengths'), value: selected.strengths },
                { label: t('development.improvements'), value: selected.improvements },
                { label: t('development.goals'), value: selected.goals },
                { label: t('development.reviewer'), value: selected.reviewerName },
              ]}
            />
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
