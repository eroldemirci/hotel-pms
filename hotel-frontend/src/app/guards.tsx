import { Navigate, Outlet, useRouteError } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RefreshCw, ShieldAlert, TriangleAlert } from 'lucide-react';
import type { Permission } from '@/types';
import { useAuth } from '@/store/auth';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/Button';

export function RequireAuth() {
  const status = useAuth((state) => state.status);

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="flex h-dvh items-center justify-center bg-canvas">
        <div className="w-64 space-y-3">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
    );
  }
  if (status === 'anonymous') return <Navigate to="/login" replace />;
  return <AppShell />;
}

export function RequirePermission({ permission }: { permission: Permission }) {
  const { t } = useTranslation('common');
  const can = useAuth((state) => state.can);
  if (!can(permission)) {
    return (
      <EmptyState
        icon={<ShieldAlert className="size-10" />}
        title={t('states.forbidden')}
        description={t('states.forbiddenDescription')}
      />
    );
  }
  return <Outlet />;
}

export function NotFound() {
  const { t } = useTranslation('common');
  return <EmptyState title={t('states.notFound')} description={t('states.notFoundDescription')} />;
}

/**
 * Catches render errors and failed lazy imports inside the shell, so the
 * sidebar stays usable. A stale chunk after a deploy is the common case here,
 * which is why the action is a full reload rather than a retry.
 */
export function RouteError() {
  const { t } = useTranslation('common');
  const error = useRouteError();

  if (import.meta.env.DEV) console.error(error);

  return (
    <EmptyState
      icon={<TriangleAlert className="size-10" />}
      title={t('states.error')}
      description={t('states.errorDescription')}
      action={
        <Button variant="outline" icon={<RefreshCw className="size-4" />} onClick={() => window.location.reload()}>
          {t('actions.refresh')}
        </Button>
      }
    />
  );
}
