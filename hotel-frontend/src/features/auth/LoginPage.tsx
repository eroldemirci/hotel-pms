import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Building2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/store/auth';
import { summaryApi } from '@/api/services/summary.service';
import { Button } from '@/components/ui/Button';
import { Checkbox, Field, Input } from '@/components/ui/form';
import { LanguageSegmented } from '@/components/common/LanguageSwitcher';

const DEMO_ACCOUNTS = [
  { key: 'generalManager', email: 'selin.aydin@kestrelbay.example' },
  { key: 'frontOfficeManager', email: 'kerem.dogan@kestrelbay.example' },
  { key: 'receptionist', email: 'merve.celik@kestrelbay.example' },
  { key: 'housekeepingSupervisor', email: 'ayse.yildiz@kestrelbay.example' },
  { key: 'accountant', email: 'burcu.sahin@kestrelbay.example' },
  { key: 'hrManager', email: 'tolga.arslan@kestrelbay.example' },
];

export default function LoginPage() {
  const { t } = useTranslation(['auth', 'common']);
  const { login, status, errorCode } = useAuth();
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState('demo1234');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const { data: stats } = useQuery({ queryKey: ['highlights'], queryFn: summaryApi.highlights });

  if (status === 'authenticated') return <Navigate to="/" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await login({ email, password, remember });
      toast.success(t('loginSuccess'));
    } catch {
      /* error is surfaced through the auth store */
    }
  };

  const highlights = [
    { value: stats?.rooms ?? '-', label: t('highlights.rooms') },
    { value: stats?.employees ?? '-', label: t('highlights.employees') },
    { value: stats?.connectedChannels ?? '-', label: t('highlights.connectedChannels') },
  ];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-sidebar p-12 lg:flex lg:flex-col lg:justify-between">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(13,110,99,0.55), transparent 45%), radial-gradient(circle at 80% 70%, rgba(176,125,32,0.35), transparent 45%)',
          }}
          aria-hidden
        />
        <div className="relative">
          <span className="inline-flex size-12 items-center justify-center rounded-xl bg-brand text-white">
            <Building2 className="size-6" />
          </span>
          <h1 className="mt-8 max-w-md text-3xl font-semibold leading-tight text-white">{t('hero.title')}</h1>
          <p className="mt-4 max-w-md text-sidebar-ink">{t('hero.description')}</p>
        </div>

        <div className="relative grid grid-cols-3 gap-4">
          {highlights.map((item) => (
            <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-2xl font-semibold text-white tabular">{item.value}</p>
              <p className="text-xs text-sidebar-ink">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center justify-between">
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand text-white lg:hidden">
              <Building2 className="size-5" />
            </span>
            <LanguageSegmented className="ml-auto" />
          </div>

          <h2 className="text-xl font-semibold text-ink">{t('signIn')}</h2>
          <p className="mt-1 text-sm text-ink-muted">{t('signInDescription')}</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Field label={t('common:fields.email')} htmlFor="email" required>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </Field>

            <Field label={t('password')} htmlFor="password" required>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-ink-subtle hover:text-ink"
                  aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>

            <div className="flex items-center justify-between">
              <Checkbox
                label={t('rememberMe')}
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              <button type="button" className="text-sm text-brand hover:underline">
                {t('forgotPassword')}
              </button>
            </div>

            {errorCode ? (
              <p className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger-ink">
                {t(`errors.${errorCode}`, { defaultValue: t('errors.login_failed') })}
              </p>
            ) : null}

            <Button type="submit" block size="lg" loading={status === 'loading'}>
              {t('signInAction')}
            </Button>
          </form>

          <div className="mt-8 rounded-xl border border-line bg-surface p-4">
            <p className="flex items-center gap-2 text-xs font-medium text-ink">
              <ShieldCheck className="size-4 text-brand" />
              {t('demoAccountsTitle')}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => setEmail(account.email)}
                  className={
                    email === account.email
                      ? 'rounded-lg border border-brand bg-brand-soft px-2.5 py-1.5 text-left text-xs font-medium text-brand-ink'
                      : 'rounded-lg border border-line px-2.5 py-1.5 text-left text-xs text-ink-muted hover:border-line-strong hover:text-ink'
                  }
                >
                  {t(`demoAccounts.${account.key}`)}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-ink-subtle">{t('demoAccountsNote')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
