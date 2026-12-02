import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { ArrowLeft, ArrowRight, BedDouble, Check, UserRound, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { BOOKING_SOURCES, PAYMENT_TYPES } from '@/types';
import { reservationsApi } from '@/api/services/reservations.service';
import { guestsApi, ratesApi } from '@/api/services/catalog.service';
import { dayIso } from '@/lib/dates';
import { invalidateBookingData, ratePlansQuery, roomTypesQuery } from '@/api/queries';
import { formatDate, formatMoney } from '@/lib/format';
import { useLabels } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { Badge, Card, CardHeader, PageHeader } from '@/components/ui/primitives';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/form';

/** Built per render so validation messages follow the active language. */
function buildSchema(t: TFunction<['reservations', 'common']>) {
  return z.object({
    checkIn: z.string().min(1, t('validation.checkInRequired')),
    checkOut: z.string().min(1, t('validation.checkOutRequired')),
    roomTypeId: z.string().min(1, t('validation.roomTypeRequired')),
    ratePlanId: z.string().min(1, t('validation.ratePlanRequired')),
    adults: z.coerce.number().min(1, t('validation.minOneAdult')),
    children: z.coerce.number().min(0),
    firstName: z.string().min(2, t('common:validation.minLength', { count: 2 })),
    lastName: z.string().min(2, t('common:validation.minLength', { count: 2 })),
    email: z.string().email(t('common:validation.invalidEmail')),
    phone: z.string().min(7, t('validation.phoneRequired')),
    nationality: z.string().min(2, t('validation.nationalityRequired')),
    source: z.string().min(1),
    paymentType: z.string().min(1),
    companyId: z.string().optional(),
    specialRequests: z.string().optional(),
  });
}

type FormValues = z.input<ReturnType<typeof buildSchema>>;

const STEP_ICONS = [BedDouble, UserRound, Wallet];
const STEP_KEYS = ['stay', 'guest', 'confirm'] as const;

export default function NewReservationPage() {
  const { t } = useTranslation(['reservations', 'common']);
  const L = useLabels();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);

  const schema = useMemo(() => buildSchema(t), [t]);
  const steps = STEP_KEYS.map((key, index) => ({ key, label: t(`wizard.steps.${key}`), icon: STEP_ICONS[index] }));

  const { data: roomTypes } = useQuery(roomTypesQuery);
  const { data: ratePlans } = useQuery(ratePlansQuery);
  const { data: companies } = useQuery({
    queryKey: ['companies', 'all'],
    queryFn: () => guestsApi.companies({ pageSize: 100 }),
  });
  const { data: calendar } = useQuery({
    queryKey: ['rateCalendar'],
    queryFn: () => ratesApi.calendar({ from: dayIso(0), days: 120 }),
  });
  const { data: availability } = useQuery({
    queryKey: ['availability', 'new'],
    queryFn: () => reservationsApi.availability(dayIso(0), 90),
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      checkIn: dayIso(1),
      checkOut: dayIso(3),
      roomTypeId: '',
      ratePlanId: '',
      adults: 2,
      children: 0,
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      nationality: '',
      source: 'direct',
      paymentType: 'pay_at_hotel',
      specialRequests: '',
    },
  });

  const values = useWatch({ control: form.control });
  const { checkIn, checkOut, roomTypeId, ratePlanId } = values;
  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    return Math.max(0, differenceInCalendarDays(parseISO(checkOut), parseISO(checkIn)));
  }, [checkIn, checkOut]);

  const quote = useMemo(() => {
    if (!calendar || !checkIn || !roomTypeId || !ratePlanId || nights <= 0) return null;
    const rows = Array.from({ length: nights }, (_, index) => {
      const date = new Date(Date.parse(checkIn) + index * 86_400_000).toISOString().slice(0, 10);
      const row = calendar.find((c) => c.date === date && c.roomTypeId === roomTypeId && c.ratePlanId === ratePlanId);
      return { date, price: row?.price ?? 0, closed: row?.closed ?? false };
    });
    const roomsTotal = rows.reduce((acc, row) => acc + row.price, 0);
    const tax = Math.round(roomsTotal * 0.12 * 100) / 100;
    return { rows, roomsTotal, tax, grandTotal: roomsTotal + tax, hasClosed: rows.some((row) => row.closed) };
  }, [calendar, roomTypeId, ratePlanId, checkIn, nights]);

  /** Tightest night in the range decides how many rooms can be sold. */
  const minAvailable = useMemo(() => {
    if (!availability || !checkIn || !checkOut || !roomTypeId || nights <= 0) return null;
    const relevant = availability.filter(
      (row) => row.roomTypeId === roomTypeId && row.date >= checkIn && row.date < checkOut,
    );
    if (!relevant.length) return null;
    return Math.min(...relevant.map((row) => row.available));
  }, [availability, roomTypeId, checkIn, checkOut, nights]);

  const selectedRoomType = roomTypes?.find((type) => type.id === roomTypeId);
  const selectedPlan = ratePlans?.find((plan) => plan.id === ratePlanId);

  const mutation = useMutation({
    mutationFn: (data: FormValues) =>
      reservationsApi.create({
        guest: {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone,
          nationality: data.nationality,
        },
        companyId: data.companyId || undefined,
        source: data.source as (typeof BOOKING_SOURCES)[number],
        paymentType: data.paymentType as (typeof PAYMENT_TYPES)[number],
        specialRequests: data.specialRequests,
        stays: [
          {
            roomTypeId: data.roomTypeId,
            ratePlanId: data.ratePlanId,
            checkIn: data.checkIn,
            checkOut: data.checkOut,
            adults: Number(data.adults),
            children: Number(data.children),
          },
        ],
      }),
    onSuccess: (reservation) => {
      toast.success(t('wizard.created', { code: reservation.code }));
      void invalidateBookingData(queryClient);
      navigate(`/reservations/${reservation.id}`);
    },
    onError: () => toast.error(t('wizard.createFailed')),
  });

  const goNext = async () => {
    const fields: (keyof FormValues)[][] = [
      ['checkIn', 'checkOut', 'roomTypeId', 'ratePlanId', 'adults', 'children'],
      ['firstName', 'lastName', 'email', 'phone', 'nationality'],
    ];
    const valid = await form.trigger(fields[step]);
    if (!valid) return;
    if (step === 0 && nights <= 0) {
      toast.error(t('common:validation.dateOrder'));
      return;
    }
    setStep((value) => Math.min(value + 1, steps.length - 1));
  };

  return (
    <>
      <PageHeader
        title={t('newReservation')}
        description={t('wizard.description')}
        breadcrumb={`${t('list.title')} / ${t('common:actions.new')}`}
      />

      <div className="mb-5 flex items-center gap-2">
        {steps.map((item, index) => (
          <div key={item.key} className="flex flex-1 items-center gap-2">
            <div
              className={cn(
                'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
                index === step
                  ? 'border-brand bg-brand-soft text-brand-ink'
                  : index < step
                    ? 'border-success/40 bg-success-soft text-success-ink'
                    : 'border-line text-ink-muted',
              )}
            >
              {index < step ? <Check className="size-4" /> : <item.icon className="size-4" />}
              <span className="hidden sm:inline">{item.label}</span>
            </div>
            {index < steps.length - 1 ? (
              <div className={cn('h-px flex-1', index < step ? 'bg-success' : 'bg-line')} />
            ) : null}
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          {step === 0 ? (
            <>
              <CardHeader title={t('wizard.stayTitle')} description={t('wizard.stayDescription')} />
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <Field label={t('columns.checkIn')} required error={form.formState.errors.checkIn?.message}>
                  <Input type="date" {...form.register('checkIn')} />
                </Field>
                <Field
                  label={t('columns.checkOut')}
                  required
                  error={form.formState.errors.checkOut?.message}
                  hint={nights > 0 ? `${nights} ${t('common:units.night', { count: nights })}` : undefined}
                >
                  <Input type="date" {...form.register('checkOut')} />
                </Field>
                <Field label={t('columns.roomType')} required error={form.formState.errors.roomTypeId?.message}>
                  <Select
                    {...form.register('roomTypeId')}
                    placeholder={t('validation.roomTypeRequired')}
                    options={(roomTypes ?? []).map((type) => ({
                      value: type.id,
                      label: `${type.name} (${t('wizard.maxOccupancy', { count: type.maxOccupancy })})`,
                    }))}
                  />
                </Field>
                <Field label={t('detail.ratePlan')} required error={form.formState.errors.ratePlanId?.message}>
                  <Select
                    {...form.register('ratePlanId')}
                    placeholder={t('validation.ratePlanRequired')}
                    options={(ratePlans ?? []).map((plan) => ({
                      value: plan.id,
                      label: `${plan.name} — ${L.boardType.label(plan.boardType)}`,
                    }))}
                  />
                </Field>
                <Field label={t('wizard.adults')} required error={form.formState.errors.adults?.message}>
                  <Input type="number" min={1} max={6} {...form.register('adults')} />
                </Field>
                <Field label={t('wizard.children')}>
                  <Input type="number" min={0} max={4} {...form.register('children')} />
                </Field>
              </div>

              {minAvailable !== null ? (
                <div
                  className="mx-5 mb-5 rounded-lg border px-3 py-2.5 text-sm"
                  style={{
                    borderColor:
                      minAvailable > 3 ? 'var(--c-success)' : minAvailable > 0 ? 'var(--c-warning)' : 'var(--c-danger)',
                  }}
                >
                  {minAvailable > 0
                    ? t('wizard.availabilityOk', { count: minAvailable })
                    : t('wizard.availabilityNone')}
                </div>
              ) : null}

              {selectedPlan && nights > 0 && nights < selectedPlan.minStay ? (
                <div className="mx-5 mb-5 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2.5 text-sm text-warning-ink">
                  {t('wizard.minStayWarning', { count: selectedPlan.minStay })}
                </div>
              ) : null}
            </>
          ) : null}

          {step === 1 ? (
            <>
              <CardHeader title={t('wizard.guestTitle')} description={t('wizard.guestDescription')} />
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <Field label={t('wizard.firstName')} required error={form.formState.errors.firstName?.message}>
                  <Input {...form.register('firstName')} />
                </Field>
                <Field label={t('wizard.lastName')} required error={form.formState.errors.lastName?.message}>
                  <Input {...form.register('lastName')} />
                </Field>
                <Field label={t('common:fields.email')} required error={form.formState.errors.email?.message}>
                  <Input type="email" {...form.register('email')} placeholder="misafir@example.com" />
                </Field>
                <Field label={t('common:fields.phone')} required error={form.formState.errors.phone?.message}>
                  <Input {...form.register('phone')} placeholder="+90 5xx xxx xx xx" />
                </Field>
                <Field label={t('wizard.nationality')} required error={form.formState.errors.nationality?.message}>
                  <Input {...form.register('nationality')} />
                </Field>
                <Field label={t('detail.companyAgency')} hint={t('wizard.companyHint')}>
                  <Select
                    {...form.register('companyId')}
                    placeholder={t('wizard.individualGuest')}
                    options={(companies?.items ?? []).map((company) => ({ value: company.id, label: company.name }))}
                  />
                </Field>
                <Field label={t('wizard.bookingChannel')}>
                  <Select {...form.register('source')} options={L.bookingSource.options} />
                </Field>
                <Field label={t('wizard.paymentType')}>
                  <Select {...form.register('paymentType')} options={L.paymentType.options} />
                </Field>
                <Field label={t('detail.specialRequests')} className="sm:col-span-2">
                  <Textarea
                    {...form.register('specialRequests')}
                    placeholder={t('wizard.specialRequestsPlaceholder')}
                  />
                </Field>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <CardHeader title={t('detail.tabs.summary')} description={t('wizard.confirmDescription')} />
              <div className="space-y-5 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-line p-4">
                    <p className="text-xs uppercase tracking-wide text-ink-subtle">{t('common:fields.guest')}</p>
                    <p className="mt-1 font-medium text-ink">
                      {values.firstName} {values.lastName}
                    </p>
                    <p className="text-sm text-ink-muted">{values.email}</p>
                    <p className="text-sm text-ink-muted">{values.phone}</p>
                  </div>
                  <div className="rounded-lg border border-line p-4">
                    <p className="text-xs uppercase tracking-wide text-ink-subtle">{t('columns.stay')}</p>
                    <p className="mt-1 font-medium text-ink">{selectedRoomType?.name}</p>
                    <p className="text-sm text-ink-muted">
                      {formatDate(values.checkIn)} - {formatDate(values.checkOut)} ({nights}{' '}
                      {t('common:units.night', { count: nights })})
                    </p>
                    <p className="text-sm text-ink-muted">
                      {values.adults} {t('common:units.adult', { count: Number(values.adults) })}
                      {Number(values.children) > 0
                        ? `, ${values.children} ${t('common:units.child', { count: Number(values.children) })}`
                        : ''}
                    </p>
                  </div>
                </div>

                {quote ? (
                  <div className="overflow-hidden rounded-lg border border-line">
                    <table className="w-full text-sm">
                      <thead className="bg-surface-2">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                            {t('columns.nights')}
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                            {t('common:fields.price')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {quote.rows.map((row) => (
                          <tr key={row.date} className="border-t border-line">
                            <td className="px-4 py-2 text-ink">{formatDate(row.date)}</td>
                            <td className="px-4 py-2 text-right tabular text-ink">{formatMoney(row.price)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          <div className="flex items-center justify-between border-t border-line px-5 py-4">
            <Button
              variant="outline"
              icon={<ArrowLeft className="size-4" />}
              onClick={() => setStep((value) => Math.max(0, value - 1))}
              disabled={step === 0}
            >
              {t('common:actions.back')}
            </Button>
            {step < steps.length - 1 ? (
              <Button iconRight={<ArrowRight className="size-4" />} onClick={goNext}>
                {t('wizard.continue')}
              </Button>
            ) : (
              <Button
                icon={<Check className="size-4" />}
                loading={mutation.isPending}
                onClick={form.handleSubmit((data) => mutation.mutate(data))}
              >
                {t('wizard.submit')}
              </Button>
            )}
          </div>
        </Card>

        <Card className="h-fit lg:sticky lg:top-20">
          <CardHeader title={t('wizard.priceSummary')} />
          <div className="space-y-3 p-5">
            {selectedRoomType ? (
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-ink">{selectedRoomType.name}</p>
                  <p className="text-xs text-ink-subtle">
                    {selectedRoomType.sizeSqm} m² · {t('wizard.maxOccupancy', { count: selectedRoomType.maxOccupancy })}
                  </p>
                </div>
                {selectedPlan ? (
                  <Badge tone={L.boardType.tone(selectedPlan.boardType)}>
                    {L.boardType.label(selectedPlan.boardType)}
                  </Badge>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-ink-subtle">{t('wizard.priceHint')}</p>
            )}

            {quote ? (
              <div className="space-y-2 border-t border-line pt-3">
                <div className="flex justify-between text-sm">
                  <span className="text-ink-muted">
                    {t('detail.roomCharge')} ({nights} {t('common:units.night', { count: nights })})
                  </span>
                  <span className="tabular text-ink">{formatMoney(quote.roomsTotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-ink-muted">{t('wizard.taxesLine')}</span>
                  <span className="tabular text-ink">{formatMoney(quote.tax)}</span>
                </div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                  <span className="text-ink">{t('common:fields.total')}</span>
                  <span className="tabular text-ink">{formatMoney(quote.grandTotal)}</span>
                </div>
                <p className="text-xs text-ink-subtle">
                  {t('detail.averageNightly')} {formatMoney(quote.roomsTotal / Math.max(1, nights))}
                </p>
              </div>
            ) : null}

            {selectedPlan ? (
              <div className="rounded-lg bg-surface-2 p-3 text-xs text-ink-muted">
                <p className="font-medium text-ink">{selectedPlan.name}</p>
                <p className="mt-1">{selectedPlan.description}</p>
                <p className="mt-1.5">
                  {selectedPlan.isRefundable ? t('wizard.refundable') : t('wizard.nonRefundable')}
                </p>
              </div>
            ) : null}
          </div>
        </Card>
      </div>
    </>
  );
}
