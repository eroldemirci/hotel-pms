import { lazy } from 'react';
import { Navigate, Outlet, createBrowserRouter } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react';
import type { Permission } from '@/types';
import { useAuth } from '@/store/auth';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState, Skeleton } from '@/components/ui/primitives';
import LoginPage from '@/features/auth/LoginPage';

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'));
const FrontDeskPage = lazy(() => import('@/features/frontdesk/FrontDeskPage'));
const RoomRackPage = lazy(() => import('@/features/frontdesk/RoomRackPage'));
const NightAuditPage = lazy(() => import('@/features/frontdesk/NightAuditPage'));
const ReservationListPage = lazy(() => import('@/features/reservations/ReservationListPage'));
const TapeChartPage = lazy(() => import('@/features/reservations/TapeChartPage'));
const NewReservationPage = lazy(() => import('@/features/reservations/NewReservationPage'));
const ReservationDetailPage = lazy(() => import('@/features/reservations/ReservationDetailPage'));
const RoomsPage = lazy(() => import('@/features/rooms/RoomsPage'));
const RatesPage = lazy(() => import('@/features/rates/RatesPage'));
const GuestListPage = lazy(() => import('@/features/guests/GuestListPage'));
const GuestDetailPage = lazy(() => import('@/features/guests/GuestDetailPage'));
const CompaniesPage = lazy(() => import('@/features/guests/CompaniesPage'));
const HousekeepingPage = lazy(() => import('@/features/housekeeping/HousekeepingPage'));
const MaintenancePage = lazy(() => import('@/features/maintenance/MaintenancePage'));
const PosPage = lazy(() => import('@/features/pos/PosPage'));
const FoliosPage = lazy(() => import('@/features/billing/FoliosPage'));
const PaymentsPage = lazy(() => import('@/features/billing/PaymentsPage'));
const InvoicesPage = lazy(() => import('@/features/billing/InvoicesPage'));
const CashierPage = lazy(() => import('@/features/billing/CashierPage'));
const JournalPage = lazy(() => import('@/features/accounting/JournalPage'));
const ExpensesPage = lazy(() => import('@/features/accounting/ExpensesPage'));
const ChartOfAccountsPage = lazy(() => import('@/features/accounting/ChartOfAccountsPage'));
const FinancialStatementsPage = lazy(() => import('@/features/accounting/FinancialStatementsPage'));
const EmployeesPage = lazy(() => import('@/features/hr/EmployeesPage'));
const ShiftsPage = lazy(() => import('@/features/hr/ShiftsPage'));
const AttendancePage = lazy(() => import('@/features/hr/AttendancePage'));
const LeavesPage = lazy(() => import('@/features/hr/LeavesPage'));
const PayrollPage = lazy(() => import('@/features/hr/PayrollPage'));
const DevelopmentPage = lazy(() => import('@/features/hr/DevelopmentPage'));
const InventoryPage = lazy(() => import('@/features/inventory/InventoryPage'));
const ChannelsPage = lazy(() => import('@/features/channels/ChannelsPage'));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));

function RequireAuth() {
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
  if (status === 'anonymous') return <Navigate to="/giris" replace />;
  return <AppShell />;
}

/** Izin kontrolu. Yetkisi olmayan kullaniciya bos ekran yerine aciklayici mesaj gosterilir. */
function RequirePermission({ permission }: { permission: Permission }) {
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

/** Bulunamayan adresler icin ceviri destekli bos durum. */
function NotFound() {
  const { t } = useTranslation('common');
  return <EmptyState title={t('states.notFound')} description={t('states.notFoundDescription')} />;
}

export const router = createBrowserRouter([
  { path: '/giris', element: <LoginPage /> },
  {
    path: '/',
    element: <RequireAuth />,
    children: [
      { index: true, element: <DashboardPage /> },

      {
        element: <RequirePermission permission="frontdesk:checkin" />,
        children: [
          { path: 'on-buro', element: <FrontDeskPage /> },
          { path: 'on-buro/oda-plani', element: <RoomRackPage /> },
          { path: 'on-buro/gece-denetimi', element: <NightAuditPage /> },
        ],
      },

      {
        element: <RequirePermission permission="reservation:view" />,
        children: [
          { path: 'rezervasyonlar', element: <ReservationListPage /> },
          { path: 'rezervasyonlar/takvim', element: <TapeChartPage /> },
          { path: 'rezervasyonlar/yeni', element: <NewReservationPage /> },
          { path: 'rezervasyonlar/:id', element: <ReservationDetailPage /> },
        ],
      },

      { element: <RequirePermission permission="room:view" />, children: [{ path: 'odalar', element: <RoomsPage /> }] },
      { element: <RequirePermission permission="rate:view" />, children: [{ path: 'fiyatlar', element: <RatesPage /> }] },

      {
        element: <RequirePermission permission="guest:view" />,
        children: [
          { path: 'misafirler', element: <GuestListPage /> },
          { path: 'misafirler/:id', element: <GuestDetailPage /> },
          { path: 'firmalar', element: <CompaniesPage /> },
        ],
      },

      { element: <RequirePermission permission="housekeeping:view" />, children: [{ path: 'kat-hizmetleri', element: <HousekeepingPage /> }] },
      { element: <RequirePermission permission="maintenance:view" />, children: [{ path: 'teknik-servis', element: <MaintenancePage /> }] },
      { element: <RequirePermission permission="pos:view" />, children: [{ path: 'satis-noktalari', element: <PosPage /> }] },

      {
        element: <RequirePermission permission="billing:view" />,
        children: [
          { path: 'muhasebe/folyolar', element: <FoliosPage /> },
          { path: 'muhasebe/tahsilatlar', element: <PaymentsPage /> },
          { path: 'muhasebe/faturalar', element: <InvoicesPage /> },
          { path: 'muhasebe/kasa', element: <CashierPage /> },
        ],
      },

      {
        element: <RequirePermission permission="accounting:view" />,
        children: [
          { path: 'muhasebe/yevmiye', element: <JournalPage /> },
          { path: 'muhasebe/giderler', element: <ExpensesPage /> },
          { path: 'muhasebe/hesap-plani', element: <ChartOfAccountsPage /> },
          { path: 'muhasebe/mali-tablolar', element: <FinancialStatementsPage /> },
        ],
      },

      {
        element: <RequirePermission permission="hr:view" />,
        children: [
          { path: 'personel', element: <EmployeesPage /> },
          { path: 'personel/vardiyalar', element: <ShiftsPage /> },
          { path: 'personel/puantaj', element: <AttendancePage /> },
          { path: 'personel/izinler', element: <LeavesPage /> },
          { path: 'personel/bordro', element: <PayrollPage /> },
          { path: 'personel/gelisim', element: <DevelopmentPage /> },
        ],
      },

      { element: <RequirePermission permission="inventory:view" />, children: [{ path: 'stok', element: <InventoryPage /> }] },
      { element: <RequirePermission permission="channel:view" />, children: [{ path: 'kanallar', element: <ChannelsPage /> }] },
      { element: <RequirePermission permission="report:view" />, children: [{ path: 'raporlar', element: <ReportsPage /> }] },
      { element: <RequirePermission permission="settings:view" />, children: [{ path: 'ayarlar', element: <SettingsPage /> }] },

      { path: '*', element: <NotFound /> },
    ],
  },
]);
