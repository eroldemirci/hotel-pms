import type { LucideIcon } from 'lucide-react';
import {
  BedDouble,
  Blocks,
  Building2,
  CalendarRange,
  ChartColumnBig,
  ClipboardList,
  Coins,
  ConciergeBell,
  Contact,
  FileSpreadsheet,
  LayoutDashboard,
  Package,
  Settings,
  Share2,
  Sparkles,
  UsersRound,
  Wrench,
} from 'lucide-react';
import type { Permission } from '@/types';

export interface NavItem {
  /** Key in the `nav` namespace. */
  labelKey: string;
  to: string;
  /** Also highlight the item on nested routes. */
  match?: string;
  permission?: Permission;
  badge?: 'openWorkOrders' | 'pendingLeaves' | 'lowStock' | 'channelErrors';
}

export interface NavSection {
  labelKey: string;
  icon: LucideIcon;
  to?: string;
  /** Path prefix(es) that mark the section active. */
  match?: string | string[];
  permission?: Permission;
  badge?: NavItem['badge'];
  items?: NavItem[];
}

export const NAVIGATION: { groupKey: string; sections: NavSection[] }[] = [
  {
    groupKey: 'groups.operations',
    sections: [
      { labelKey: 'sections.dashboard', icon: LayoutDashboard, to: '/', permission: 'dashboard:view' },
      {
        labelKey: 'sections.frontDesk',
        icon: ConciergeBell,
        match: '/front-desk',
        permission: 'frontdesk:checkin',
        items: [
          { labelKey: 'items.frontDeskDaily', to: '/front-desk' },
          { labelKey: 'items.roomRack', to: '/front-desk/room-rack' },
          { labelKey: 'items.nightAudit', to: '/front-desk/night-audit' },
        ],
      },
      {
        labelKey: 'sections.reservations',
        icon: CalendarRange,
        match: '/reservations',
        permission: 'reservation:view',
        items: [
          { labelKey: 'items.reservationList', to: '/reservations' },
          { labelKey: 'items.tapeChart', to: '/reservations/tape-chart' },
          { labelKey: 'items.newReservation', to: '/reservations/new', permission: 'reservation:create' },
        ],
      },
      { labelKey: 'sections.rooms', icon: BedDouble, to: '/rooms', match: '/rooms', permission: 'room:view' },
      {
        labelKey: 'sections.housekeeping',
        icon: Sparkles,
        to: '/housekeeping',
        match: '/housekeeping',
        permission: 'housekeeping:view',
      },
      {
        labelKey: 'sections.maintenance',
        icon: Wrench,
        to: '/maintenance',
        match: '/maintenance',
        permission: 'maintenance:view',
        badge: 'openWorkOrders',
      },
    ],
  },
  {
    groupKey: 'groups.commercial',
    sections: [
      { labelKey: 'sections.rates', icon: Coins, to: '/rates', match: '/rates', permission: 'rate:view' },
      {
        labelKey: 'sections.channels',
        icon: Share2,
        to: '/channels',
        match: '/channels',
        permission: 'channel:view',
        badge: 'channelErrors',
      },
      {
        labelKey: 'sections.guestsAndCompanies',
        icon: Contact,
        match: '/guests',
        permission: 'guest:view',
        items: [
          { labelKey: 'items.guests', to: '/guests' },
          { labelKey: 'items.companies', to: '/companies' },
        ],
      },
      { labelKey: 'sections.pos', icon: Blocks, to: '/pos', match: '/pos', permission: 'pos:view' },
    ],
  },
  {
    groupKey: 'groups.finance',
    sections: [
      {
        labelKey: 'sections.accounting',
        icon: FileSpreadsheet,
        match: ['/billing', '/accounting'],
        permission: 'billing:view',
        items: [
          { labelKey: 'items.folios', to: '/billing/folios' },
          { labelKey: 'items.payments', to: '/billing/payments' },
          { labelKey: 'items.invoices', to: '/billing/invoices' },
          { labelKey: 'items.cashier', to: '/billing/cashier' },
          { labelKey: 'items.journal', to: '/accounting/journal', permission: 'accounting:view' },
          { labelKey: 'items.expenses', to: '/accounting/expenses', permission: 'accounting:view' },
          { labelKey: 'items.chartOfAccounts', to: '/accounting/chart-of-accounts', permission: 'accounting:view' },
          { labelKey: 'items.financialStatements', to: '/accounting/statements', permission: 'accounting:view' },
        ],
      },
      {
        labelKey: 'sections.inventory',
        icon: Package,
        to: '/inventory',
        match: '/inventory',
        permission: 'inventory:view',
        badge: 'lowStock',
      },
    ],
  },
  {
    groupKey: 'groups.management',
    sections: [
      {
        labelKey: 'sections.hr',
        icon: UsersRound,
        match: '/staff',
        permission: 'hr:view',
        items: [
          { labelKey: 'items.employees', to: '/staff' },
          { labelKey: 'items.shifts', to: '/staff/shifts' },
          { labelKey: 'items.attendance', to: '/staff/attendance' },
          { labelKey: 'items.leaves', to: '/staff/leave', badge: 'pendingLeaves' },
          { labelKey: 'items.payroll', to: '/staff/payroll', permission: 'hr:payroll' },
          { labelKey: 'items.development', to: '/staff/development' },
        ],
      },
      {
        labelKey: 'sections.reports',
        icon: ChartColumnBig,
        to: '/reports',
        match: '/reports',
        permission: 'report:view',
      },
      {
        labelKey: 'sections.settings',
        icon: Settings,
        to: '/settings',
        match: '/settings',
        permission: 'settings:view',
      },
    ],
  },
];

export const BRAND_ICON = Building2;
export const TASK_ICON = ClipboardList;
