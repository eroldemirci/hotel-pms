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
  if (status === 'anonymous') return <Navigate to="/login" replace />;
  return <AppShell />;
}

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

function NotFound() {
  const { t } = useTranslation('common');
  return <EmptyState title={t('states.notFound')} description={t('states.notFoundDescription')} />;
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: <RequireAuth />,
    children: [
      { index: true, element: <DashboardPage /> },

      {
        element: <RequirePermission permission="frontdesk:checkin" />,
        children: [
          { path: 'front-desk', element: <FrontDeskPage /> },
          { path: 'front-desk/room-rack', element: <RoomRackPage /> },
          { path: 'front-desk/night-audit', element: <NightAuditPage /> },
        ],
      },

      {
        element: <RequirePermission permission="reservation:view" />,
        children: [
          { path: 'reservations', element: <ReservationListPage /> },
          { path: 'reservations/tape-chart', element: <TapeChartPage /> },
          { path: 'reservations/new', element: <NewReservationPage /> },
          { path: 'reservations/:id', element: <ReservationDetailPage /> },
        ],
      },

      { element: <RequirePermission permission="room:view" />, children: [{ path: 'rooms', element: <RoomsPage /> }] },
      { element: <RequirePermission permission="rate:view" />, children: [{ path: 'rates', element: <RatesPage /> }] },

      {
        element: <RequirePermission permission="guest:view" />,
        children: [
          { path: 'guests', element: <GuestListPage /> },
          { path: 'guests/:id', element: <GuestDetailPage /> },
          { path: 'companies', element: <CompaniesPage /> },
        ],
      },

      { element: <RequirePermission permission="housekeeping:view" />, children: [{ path: 'housekeeping', element: <HousekeepingPage /> }] },
      { element: <RequirePermission permission="maintenance:view" />, children: [{ path: 'maintenance', element: <MaintenancePage /> }] },
      { element: <RequirePermission permission="pos:view" />, children: [{ path: 'pos', element: <PosPage /> }] },

      {
        element: <RequirePermission permission="billing:view" />,
        children: [
          { path: 'billing/folios', element: <FoliosPage /> },
          { path: 'billing/payments', element: <PaymentsPage /> },
          { path: 'billing/invoices', element: <InvoicesPage /> },
          { path: 'billing/cashier', element: <CashierPage /> },
        ],
      },

      {
        element: <RequirePermission permission="accounting:view" />,
        children: [
          { path: 'accounting/journal', element: <JournalPage /> },
          { path: 'accounting/expenses', element: <ExpensesPage /> },
          { path: 'accounting/chart-of-accounts', element: <ChartOfAccountsPage /> },
          { path: 'accounting/statements', element: <FinancialStatementsPage /> },
        ],
      },

      {
        element: <RequirePermission permission="hr:view" />,
        children: [
          { path: 'staff', element: <EmployeesPage /> },
          { path: 'staff/shifts', element: <ShiftsPage /> },
          { path: 'staff/attendance', element: <AttendancePage /> },
          { path: 'staff/leave', element: <LeavesPage /> },
          { path: 'staff/payroll', element: <PayrollPage /> },
          { path: 'staff/development', element: <DevelopmentPage /> },
        ],
      },

      { element: <RequirePermission permission="inventory:view" />, children: [{ path: 'inventory', element: <InventoryPage /> }] },
      { element: <RequirePermission permission="channel:view" />, children: [{ path: 'channels', element: <ChannelsPage /> }] },
      { element: <RequirePermission permission="report:view" />, children: [{ path: 'reports', element: <ReportsPage /> }] },
      { element: <RequirePermission permission="settings:view" />, children: [{ path: 'settings', element: <SettingsPage /> }] },

      { path: '*', element: <NotFound /> },
    ],
  },
]);
