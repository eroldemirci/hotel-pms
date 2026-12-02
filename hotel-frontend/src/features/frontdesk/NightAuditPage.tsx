import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, CircleAlert, Circle, Loader2, MoonStar, PlayCircle } from 'lucide-react';
import { toast } from 'sonner';
import type { NightAuditRun } from '@/types';
import { frontDeskApi } from '@/api/services/frontdesk.service';
import { propertyQuery } from '@/api/queries';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Card, CardHeader, PageHeader, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/overlay';
import { MiniStat } from '@/components/common/StatCard';

const STEP_ICON = {
  pending: Circle,
  running: Loader2,
  done: CheckCircle2,
  warning: CircleAlert,
  failed: CircleAlert,
};

const STEP_TONE = {
  pending: 'text-ink-subtle',
  running: 'text-info animate-spin',
  done: 'text-success',
  warning: 'text-warning',
  failed: 'text-danger',
};

export default function NightAuditPage() {
  const { t } = useTranslation(['frontdesk', 'common']);
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<NightAuditRun | null>(null);

  const { data: property } = useQuery(propertyQuery);
  const preview = useQuery({ queryKey: ['nightAudit', 'preview'], queryFn: frontDeskApi.nightAuditPreview });

  const run = useMutation({
    mutationFn: frontDeskApi.runNightAudit,
    onSuccess: (data) => {
      setResult(data);
      setConfirmOpen(false);
      toast.success(t('nightAudit.completed'));
      // Night audit rolls the business date, so every cached view is stale.
      void queryClient.invalidateQueries();
    },
    onError: () => toast.error(t('nightAudit.failed')),
  });

  const current = result ?? preview.data;
  const warnings = current?.steps.filter((step) => step.status === 'warning') ?? [];

  return (
    <>
      <PageHeader
        title={t('nightAudit.title')}
        description={t('nightAudit.description')}
        actions={
          <Button
            size="lg"
            icon={<PlayCircle className="size-4.5" />}
            onClick={() => setConfirmOpen(true)}
            disabled={run.isPending || Boolean(result)}
          >
            {result ? t('nightAudit.alreadyDone') : t('nightAudit.start')}
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat
          label={t('common:topbar.businessDate')}
          value={formatDate(property?.businessDate)}
          icon={<MoonStar className="size-4" />}
          tone="brand"
        />
        <MiniStat label={t('nightAudit.chargesToPost')} value={current?.postedRoomCharges ?? '-'} tone="info" />
        <MiniStat
          label={t('nightAudit.estimatedAmount')}
          value={current ? formatMoney(current.postedAmount, 'TRY', true) : '-'}
          tone="success"
        />
        <MiniStat
          label={t('nightAudit.warnings')}
          value={warnings.length}
          tone={warnings.length ? 'warning' : 'success'}
          icon={<CircleAlert className="size-4" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 overflow-hidden">
          <CardHeader
            title={t('nightAudit.stepsTitle')}
            description={result ? t('nightAudit.stepsDoneDescription') : t('nightAudit.stepsPendingDescription')}
          />
          {preview.isLoading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 8 }, (_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <ol className="divide-y divide-line">
              {(current?.steps ?? []).map((step, index) => {
                const Icon = STEP_ICON[step.status];
                return (
                  <li key={step.key} className="flex items-start gap-3 px-5 py-3.5">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-ink-muted tabular">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{t(`nightAudit.steps.${step.key}`)}</p>
                      {step.messageKey ? (
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {t(`nightAudit.messages.${step.messageKey}`, { count: step.count ?? 0 })}
                        </p>
                      ) : null}
                    </div>
                    <Icon className={cn('size-5 shrink-0', STEP_TONE[step.status])} />
                  </li>
                );
              })}
            </ol>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t('nightAudit.whyTitle')} />
            <div className="space-y-3 p-5 text-sm text-ink-muted">
              <p>{t('nightAudit.why1')}</p>
              <p>{t('nightAudit.why2')}</p>
              <p>{t('nightAudit.why3', { time: property?.nightAuditTime ?? '' })}</p>
            </div>
          </Card>

          {warnings.length > 0 && !result ? (
            <Card className="border-warning/40">
              <CardHeader title={t('nightAudit.beforeStart')} description={t('nightAudit.beforeStartDescription')} />
              <ul className="space-y-2 p-5">
                {warnings.map((warning) => (
                  <li key={warning.key} className="flex gap-2 text-sm text-warning-ink">
                    <CircleAlert className="mt-0.5 size-4 shrink-0" />
                    <span>
                      {warning.messageKey
                        ? t(`nightAudit.messages.${warning.messageKey}`, { count: warning.count ?? 0 })
                        : t(`nightAudit.steps.${warning.key}`)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {result ? (
            <Card className="border-success/40">
              <CardHeader title={t('nightAudit.summary')} />
              <div className="space-y-2 p-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('nightAudit.postedCharges')}</span>
                  <span className="tabular font-medium text-ink">{result.postedRoomCharges}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('common:fields.total')}</span>
                  <span className="tabular font-medium text-ink">{formatMoney(result.postedAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('nightAudit.markedNoShow')}</span>
                  <span className="tabular font-medium text-ink">{result.noShowsMarked}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t('nightAudit.runBy')}</span>
                  <span className="font-medium text-ink">{result.runBy}</span>
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => run.mutate()}
        loading={run.isPending}
        tone="primary"
        title={t('nightAudit.start')}
        confirmLabel={t('nightAudit.startAction')}
        message={
          <>
            {t('nightAudit.confirmRoll', { date: formatDate(property?.businessDate) })}
            {warnings.length > 0 ? ` ${t('nightAudit.confirmWarnings', { count: warnings.length })}` : ''}{' '}
            {t('nightAudit.confirmIrreversible')}
          </>
        }
      />
    </>
  );
}
