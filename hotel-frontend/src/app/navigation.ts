import type { LucideIcon } from 'lucide-react';
import {
  BedDouble, Blocks, Building2, CalendarRange, ChartColumnBig, ClipboardList,
  Coins, ConciergeBell, Contact, FileSpreadsheet, LayoutDashboard, Package,
  Settings, Share2, Sparkles, UsersRound, Wrench,
} from 'lucide-react';
import type { Permission } from '@/types';

export interface NavItem {
  /** nav namespace'indeki ceviri anahtari. */
  labelKey: string;
  to: string;
  /** Alt yollarin da aktif sayilmasi icin kullanilir. */
  match?: string;
  permission?: Permission;
  badge?: 'openWorkOrders' | 'pendingLeaves' | 'lowStock' | 'channelErrors';
}

export interface NavSection {
  labelKey: string;
  icon: LucideIcon;
  to?: string;
  match?: string;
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
        match: '/on-buro',
        permission: 'frontdesk:checkin',
        items: [
          { labelKey: 'items.frontDeskDaily', to: '/on-buro' },
          { labelKey: 'items.roomRack', to: '/on-buro/oda-plani' },
          { labelKey: 'items.nightAudit', to: '/on-buro/gece-denetimi' },
        ],
      },
      {
        labelKey: 'sections.reservations',
        icon: CalendarRange,
        match: '/rezervasyonlar',
        permission: 'reservation:view',
        items: [
          { labelKey: 'items.reservationList', to: '/rezervasyonlar' },
          { labelKey: 'items.tapeChart', to: '/rezervasyonlar/takvim' },
          { labelKey: 'items.newReservation', to: '/rezervasyonlar/yeni', permission: 'reservation:create' },
        ],
      },
      { labelKey: 'sections.rooms', icon: BedDouble, to: '/odalar', match: '/odalar', permission: 'room:view' },
      { labelKey: 'sections.housekeeping', icon: Sparkles, to: '/kat-hizmetleri', match: '/kat-hizmetleri', permission: 'housekeeping:view' },
      { labelKey: 'sections.maintenance', icon: Wrench, to: '/teknik-servis', match: '/teknik-servis', permission: 'maintenance:view', badge: 'openWorkOrders' },
    ],
  },
  {
    groupKey: 'groups.commercial',
    sections: [
      { labelKey: 'sections.rates', icon: Coins, to: '/fiyatlar', match: '/fiyatlar', permission: 'rate:view' },
      { labelKey: 'sections.channels', icon: Share2, to: '/kanallar', match: '/kanallar', permission: 'channel:view', badge: 'channelErrors' },
      {
        labelKey: 'sections.guestsAndCompanies',
        icon: Contact,
        match: '/misafirler',
        permission: 'guest:view',
        items: [
          { labelKey: 'items.guests', to: '/misafirler' },
          { labelKey: 'items.companies', to: '/firmalar' },
        ],
      },
      { labelKey: 'sections.pos', icon: Blocks, to: '/satis-noktalari', match: '/satis-noktalari', permission: 'pos:view' },
    ],
  },
  {
    groupKey: 'groups.finance',
    sections: [
      {
        labelKey: 'sections.accounting',
        icon: FileSpreadsheet,
        match: '/muhasebe',
        permission: 'billing:view',
        items: [
          { labelKey: 'items.folios', to: '/muhasebe/folyolar' },
          { labelKey: 'items.payments', to: '/muhasebe/tahsilatlar' },
          { labelKey: 'items.invoices', to: '/muhasebe/faturalar' },
          { labelKey: 'items.cashier', to: '/muhasebe/kasa' },
          { labelKey: 'items.journal', to: '/muhasebe/yevmiye', permission: 'accounting:view' },
          { labelKey: 'items.expenses', to: '/muhasebe/giderler', permission: 'accounting:view' },
          { labelKey: 'items.chartOfAccounts', to: '/muhasebe/hesap-plani', permission: 'accounting:view' },
          { labelKey: 'items.financialStatements', to: '/muhasebe/mali-tablolar', permission: 'accounting:view' },
        ],
      },
      { labelKey: 'sections.inventory', icon: Package, to: '/stok', match: '/stok', permission: 'inventory:view', badge: 'lowStock' },
    ],
  },
  {
    groupKey: 'groups.management',
    sections: [
      {
        labelKey: 'sections.hr',
        icon: UsersRound,
        match: '/personel',
        permission: 'hr:view',
        items: [
          { labelKey: 'items.employees', to: '/personel' },
          { labelKey: 'items.shifts', to: '/personel/vardiyalar' },
          { labelKey: 'items.attendance', to: '/personel/puantaj' },
          { labelKey: 'items.leaves', to: '/personel/izinler', badge: 'pendingLeaves' },
          { labelKey: 'items.payroll', to: '/personel/bordro', permission: 'hr:payroll' },
          { labelKey: 'items.development', to: '/personel/gelisim' },
        ],
      },
      { labelKey: 'sections.reports', icon: ChartColumnBig, to: '/raporlar', match: '/raporlar', permission: 'report:view' },
      { labelKey: 'sections.settings', icon: Settings, to: '/ayarlar', match: '/ayarlar', permission: 'settings:view' },
    ],
  },
];

export const BRAND_ICON = Building2;
export const TASK_ICON = ClipboardList;
