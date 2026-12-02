import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Crown, Heart, Mail, Phone, ShieldBan, Sparkles } from 'lucide-react';
import { guestsApi } from '@/api/services/catalog.service';
import { formatDate, formatMoney, maskIdentity } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { Avatar, Badge, Card, CardHeader, DataList, PageHeader, Skeleton } from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { MiniStat } from '@/components/common/StatCard';
import type { Reservation } from '@/types';

export default function GuestDetailPage() {
  const { t } = useTranslation(['guests', 'common', 'reservations']);
  const L = useLabels();
  const { id = '' } = useParams();
  const { data: guest, isLoading } = useQuery({ queryKey: ['guest', id], queryFn: () => guestsApi.detail(id) });
  const { data: history } = useQuery({ queryKey: ['guestHistory', id], queryFn: () => guestsApi.history(id) });

  if (isLoading || !guest) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  const columns: Column<Reservation>[] = [
    {
      key: 'code',
      header: t('reservations:columns.reservation'),
      cell: (row) => (
        <Link to={`/reservations/${row.id}`} className="font-medium text-ink hover:text-brand">
          {row.code}
        </Link>
      ),
    },
    {
      key: 'stay',
      header: t('reservations:columns.stay'),
      cell: (row) => (
        <span className="text-sm text-ink tabular">
          {formatDate(row.checkIn, 'dd MMM yyyy')} - {formatDate(row.checkOut, 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      key: 'nights',
      header: t('reservations:columns.nights'),
      align: 'center',
      hideBelow: 'sm',
      cell: (row) => row.nights,
    },
    {
      key: 'room',
      header: t('common:fields.room'),
      align: 'center',
      hideBelow: 'md',
      cell: (row) => row.roomStays[0].roomNumber ?? '—',
    },
    {
      key: 'type',
      header: t('reservations:columns.roomType'),
      hideBelow: 'lg',
      cell: (row) => row.roomStays[0].roomTypeName,
    },
    { key: 'total', header: t('common:fields.amount'), align: 'right', cell: (row) => formatMoney(row.grandTotal) },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => <Badge tone={L.reservationStatus.tone(row.status)}>{L.reservationStatus.label(row.status)}</Badge>,
    },
  ];

  return (
    <>
      <PageHeader
        title={guest.fullName}
        breadcrumb={
          <Link to="/guests" className="inline-flex items-center gap-1 hover:text-ink">
            <ArrowLeft className="size-3.5" />
            {t('list.title')}
          </Link>
        }
        description={`${guest.nationality} · ${t('detail.registeredOn', { date: formatDate(guest.createdAt) })}`}
      />

      {guest.blacklisted ? (
        <div className="mb-4 flex items-start gap-3 rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-sm text-danger-ink">
          <ShieldBan className="mt-0.5 size-4.5 shrink-0" />
          <div>
            <p className="font-medium">{t('detail.blacklistedTitle')}</p>
            <p className="mt-0.5">{guest.blacklistReason}</p>
          </div>
        </div>
      ) : null}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat label={t('detail.totalStays')} value={guest.totalStays} tone="brand" />
        <MiniStat label={t('detail.totalNights')} value={guest.totalNights} tone="info" />
        <MiniStat label={t('columns.totalSpend')} value={formatMoney(guest.totalSpend, 'TRY', true)} tone="success" />
        <MiniStat
          label={t('detail.loyaltyPoints')}
          value={guest.loyaltyPoints}
          tone="warning"
          icon={<Sparkles className="size-4" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title={t('detail.profile')} />
          <div className="p-5">
            <div className="flex items-center gap-3">
              <Avatar name={guest.fullName} size="lg" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-medium text-ink">{guest.fullName}</p>
                  {guest.vip ? <Crown className="size-4 text-gold" /> : null}
                </div>
                <Badge tone={L.loyaltyTier.tone(guest.loyaltyTier)} size="sm" className="mt-1">
                  {L.loyaltyTier.label(guest.loyaltyTier)}
                </Badge>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <a href={`mailto:${guest.email}`} className="flex items-center gap-2 text-ink-muted hover:text-brand">
                <Mail className="size-4" />
                <span className="truncate">{guest.email}</span>
              </a>
              <a href={`tel:${guest.phone}`} className="flex items-center gap-2 text-ink-muted hover:text-brand">
                <Phone className="size-4" />
                {guest.phone}
              </a>
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <DataList
                columns={1}
                items={[
                  {
                    label: t('columns.identity'),
                    value: `${guest.identityType === 'tc' ? t('detail.nationalId') : t('detail.passport')} · ${maskIdentity(guest.identityNumber)}`,
                  },
                  { label: t('detail.birthDate'), value: formatDate(guest.birthDate) },
                  { label: t('detail.cityCountry'), value: [guest.city, guest.country].filter(Boolean).join(', ') },
                  { label: t('columns.lastStay'), value: formatDate(guest.lastStayDate) },
                  {
                    label: t('stats.marketingConsent'),
                    value: guest.marketingConsent ? t('common:fields.yes') : t('common:fields.no'),
                  },
                ]}
              />
            </div>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title={t('detail.preferences')}
              icon={<Heart className="size-4.5" />}
              description={t('detail.preferencesDescription')}
            />
            <div className="space-y-4 p-5">
              {guest.preferences.length ? (
                <div className="flex flex-wrap gap-2">
                  {guest.preferences.map((preference) => (
                    <Badge key={preference} tone="brand">
                      {preference}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-subtle">{t('detail.noPreferences')}</p>
              )}

              {guest.allergies ? (
                <div className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger-ink">
                  <span className="font-medium">{t('detail.allergies')}: </span>
                  {guest.allergies}
                </div>
              ) : null}

              {guest.notes ? (
                <div className="rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink-muted">{guest.notes}</div>
              ) : null}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title={t('detail.stayHistory')}
              description={t('detail.reservationCount', { count: history?.length ?? 0 })}
            />
            <DataTable
              columns={columns}
              rows={history ?? []}
              rowKey={(row) => row.id}
              dense
              emptyTitle={t('detail.noHistory')}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
