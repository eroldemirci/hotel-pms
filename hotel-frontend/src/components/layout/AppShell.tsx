import { Suspense, useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import { db } from '@/api/mock/db';
import { Skeleton } from '@/components/ui/primitives';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppShell() {
  // Menu rozetleri operasyonun anlik durumunu yansitir.
  const badges = useMemo(
    () => ({
      openWorkOrders: db.workOrders.filter((wo) => ['open', 'assigned', 'in_progress'].includes(wo.status)).length,
      pendingLeaves: db.leaveRequests.filter((leave) => leave.status === 'pending').length,
      lowStock: db.inventoryItems.filter((item) => item.quantity < item.minQuantity).length,
      channelErrors: db.salesChannels.filter((channel) => channel.syncStatus === 'error').length,
    }),
    [],
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas">
      <Sidebar badges={badges} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 sm:py-6">
            <Suspense
              fallback={
                <div className="space-y-4">
                  <Skeleton className="h-10 w-64" />
                  <Skeleton className="h-64 w-full" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
