import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import type { NavBadges } from '@/types';
import { cn } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { useUi } from '@/store/ui';
import { BRAND_ICON, NAVIGATION, type NavSection } from '@/app/navigation';

function SectionLink({
  section,
  collapsed,
  badge,
  onNavigate,
}: {
  section: NavSection;
  collapsed: boolean;
  badge?: number;
  onNavigate: () => void;
}) {
  const { t } = useTranslation('nav');
  const location = useLocation();
  const can = useAuth((state) => state.can);
  const Icon = section.icon;
  const label = t(section.labelKey);

  const visibleItems = section.items?.filter((item) => !item.permission || can(item.permission)) ?? [];
  const prefixes = section.match === undefined ? [] : [section.match].flat();
  const isActive = prefixes.length
    ? prefixes.some((prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`))
    : location.pathname === section.to;

  const [open, setOpen] = useState(isActive);
  // Expand when navigation lands inside this section; leave manual toggles alone otherwise.
  const [wasActive, setWasActive] = useState(isActive);
  if (isActive !== wasActive) {
    setWasActive(isActive);
    if (isActive) setOpen(true);
  }

  const rowClass = cn(
    'group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
    isActive ? 'bg-white/10 text-white font-medium' : 'text-sidebar-ink hover:bg-sidebar-hover hover:text-white',
  );

  if (!section.items?.length) {
    return (
      <NavLink to={section.to ?? '/'} onClick={onNavigate} className={rowClass} title={collapsed ? label : undefined}>
        <Icon className="size-4.5 shrink-0" />
        {!collapsed ? (
          <>
            <span className="flex-1 truncate">{label}</span>
            {badge ? (
              <span className="rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-semibold text-white tabular">
                {badge}
              </span>
            ) : null}
          </>
        ) : null}
      </NavLink>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={rowClass}
        title={collapsed ? label : undefined}
      >
        <Icon className="size-4.5 shrink-0" />
        {!collapsed ? (
          <>
            <span className="flex-1 truncate text-left">{label}</span>
            {badge ? (
              <span className="rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-semibold text-white tabular">
                {badge}
              </span>
            ) : null}
            <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} />
          </>
        ) : null}
      </button>

      {open && !collapsed ? (
        <div className="mt-0.5 ml-4 space-y-0.5 border-l border-white/10 pl-3">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={prefixes.includes(item.to)}
              onClick={onNavigate}
              className={({ isActive: active }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                  active
                    ? 'text-white font-medium bg-white/8'
                    : 'text-sidebar-ink hover:text-white hover:bg-sidebar-hover',
                )
              }
            >
              <span className="flex-1 truncate">{t(item.labelKey)}</span>
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Sidebar({ badges }: { badges?: NavBadges }) {
  const { t } = useTranslation('nav');
  const can = useAuth((state) => state.can);
  const { sidebarCollapsed, setSidebarCollapsed, mobileNavOpen, setMobileNavOpen } = useUi();
  const BrandIcon = BRAND_ICON;

  const content = (
    <div className="flex h-full flex-col bg-sidebar">
      <div
        className={cn(
          'flex items-center gap-2.5 px-4 h-16 shrink-0 border-b border-white/10',
          sidebarCollapsed && 'justify-center px-2',
        )}
      >
        <span className="inline-flex size-9 items-center justify-center rounded-lg bg-brand text-white shrink-0">
          <BrandIcon className="size-5" />
        </span>
        {!sidebarCollapsed ? (
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white leading-tight truncate">{t('brand.propertyName')}</p>
            <p className="text-[11px] text-sidebar-ink">{t('brand.suite')}</p>
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="ml-auto text-sidebar-ink hover:text-white lg:hidden"
          aria-label={t('sidebar.closeMenu')}
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {NAVIGATION.map((group) => {
          const sections = group.sections.filter((section) => !section.permission || can(section.permission));
          if (!sections.length) return null;
          return (
            <div key={group.groupKey}>
              {!sidebarCollapsed ? (
                <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-sidebar-ink/60">
                  {t(group.groupKey)}
                </p>
              ) : null}
              <div className="space-y-0.5">
                {sections.map((section) => (
                  <SectionLink
                    key={section.labelKey}
                    section={section}
                    collapsed={sidebarCollapsed}
                    badge={section.badge ? badges?.[section.badge] : undefined}
                    onNavigate={() => setMobileNavOpen(false)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        className="hidden lg:flex items-center gap-3 border-t border-white/10 px-4 py-3 text-sm text-sidebar-ink hover:text-white"
      >
        {sidebarCollapsed ? <PanelLeftOpen className="size-4.5" /> : <PanelLeftClose className="size-4.5" />}
        {!sidebarCollapsed ? <span>{t('sidebar.collapse')}</span> : null}
      </button>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          'hidden lg:flex shrink-0 border-r border-white/5 transition-[width] duration-200',
          sidebarCollapsed ? 'w-[68px]' : 'w-[264px]',
        )}
      >
        {content}
      </aside>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/50" onClick={() => setMobileNavOpen(false)} aria-hidden />
          <div className="absolute left-0 top-0 h-full w-[280px] shadow-pop">{content}</div>
        </div>
      ) : null}
    </>
  );
}
