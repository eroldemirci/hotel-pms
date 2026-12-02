import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Bell, CalendarDays, LogOut, Menu, Moon, Search, Sun, UserCog } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDate, formatRelative } from '@/lib/format';
import { useDebouncedValue } from '@/lib/hooks';
import { useAuth } from '@/store/auth';
import { useUi } from '@/store/ui';
import type { SearchHit } from '@/types';
import { notificationsApi, searchApi } from '@/api/services/summary.service';
import { propertyQuery } from '@/api/queries';
import { Avatar, Badge } from '@/components/ui/primitives';
import { Dropdown, DropdownItem, Modal } from '@/components/ui/overlay';
import { IconButton } from '@/components/ui/Button';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

const MIN_SEARCH_LENGTH = 2;

function hitRoute(hit: SearchHit) {
  switch (hit.type) {
    case 'reservation':
      return `/reservations/${hit.id}`;
    case 'guest':
      return `/guests/${hit.id}`;
    case 'room':
      return '/rooms';
    case 'employee':
      return '/staff';
  }
}

function SearchPanel({ onSelect }: { onSelect: (to: string) => void }) {
  const { t } = useTranslation();
  const [term, setTerm] = useState('');
  const query = useDebouncedValue(term.trim());
  const enabled = query.length >= MIN_SEARCH_LENGTH;

  const { data: hits = [], isFetching } = useQuery({
    queryKey: ['search', query],
    queryFn: () => searchApi.global(query),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  const describe = (hit: SearchHit) => {
    switch (hit.type) {
      case 'reservation':
        return {
          group: t('topbar.groups.reservation'),
          title: hit.title,
          subtitle: `${formatDate(hit.meta.checkIn ?? '')} - ${formatDate(hit.meta.checkOut ?? '')}`,
        };
      case 'guest':
        return { group: t('topbar.groups.guest'), title: hit.title, subtitle: hit.meta.email ?? '' };
      case 'room':
        return {
          group: t('topbar.groups.room'),
          title: `${t('fields.room')} ${hit.title}`,
          subtitle: hit.meta.roomType ?? '',
        };
      case 'employee':
        return { group: t('topbar.groups.employee'), title: hit.title, subtitle: hit.meta.position ?? '' };
    }
  };

  const visible = enabled ? hits : [];

  return (
    <>
      <input
        autoFocus
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder={t('topbar.quickSearchPlaceholder')}
        className="w-full rounded-lg border border-line bg-surface px-3 h-11 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
      />
      <div className={cn('mt-3 max-h-80 overflow-y-auto transition-opacity', isFetching && 'opacity-60')}>
        {visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-subtle">
            {term.trim().length < MIN_SEARCH_LENGTH
              ? t('topbar.quickSearchHint')
              : isFetching
                ? t('states.loading')
                : t('states.noResults')}
          </p>
        ) : (
          <div className="space-y-1">
            {visible.map((hit) => {
              const view = describe(hit);
              return (
                <button
                  key={`${hit.type}-${hit.id}`}
                  type="button"
                  onClick={() => onSelect(hitRoute(hit))}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
                >
                  <Badge tone="brand" size="sm">
                    {view.group}
                  </Badge>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink">{view.title}</span>
                    <span className="block truncate text-xs text-ink-subtle">{view.subtitle}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

function CommandPalette() {
  const { t } = useTranslation();
  const { commandOpen, setCommandOpen } = useUi();
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setCommandOpen]);

  return (
    <Modal
      open={commandOpen}
      onClose={() => setCommandOpen(false)}
      title={t('topbar.quickSearch')}
      description={t('topbar.quickSearchDescription')}
      size="md"
    >
      <SearchPanel
        onSelect={(to) => {
          navigate(to);
          setCommandOpen(false);
        }}
      />
    </Modal>
  );
}

export function Topbar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { theme, toggleTheme, setMobileNavOpen, setCommandOpen } = useUi();
  const navigate = useNavigate();
  const { data: property } = useQuery(propertyQuery);
  const { data: notifications = [] } = useQuery({ queryKey: ['notifications'], queryFn: notificationsApi.list });
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={() => setMobileNavOpen(true)}
        className="inline-flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-2 lg:hidden"
        aria-label={t('nav:sidebar.openMenu')}
      >
        <Menu className="size-5" />
      </button>

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="flex h-9 flex-1 max-w-md items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 text-sm text-ink-subtle transition-colors hover:border-line-strong"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">{t('topbar.searchPlaceholder')}</span>
        <kbd className="hidden rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-subtle sm:block">
          Ctrl K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-2">
        <div className="hidden items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-1.5 md:flex">
          <CalendarDays className="size-4 text-brand" />
          <div className="leading-tight">
            <p className="text-[10px] uppercase tracking-wide text-ink-subtle">{t('topbar.businessDate')}</p>
            <p className="text-xs font-medium text-ink">{formatDate(property?.businessDate)}</p>
          </div>
        </div>

        <Dropdown
          trigger={({ toggle }) => (
            <button
              type="button"
              onClick={toggle}
              className="relative inline-flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-2"
              aria-label={t('topbar.notifications')}
            >
              <Bell className="size-5" />
              {unread > 0 ? (
                <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-danger ring-2 ring-surface" />
              ) : null}
            </button>
          )}
          className="w-80"
        >
          {(close) => (
            <div>
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                {t('topbar.notifications')}
              </p>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-3 py-6 text-center text-sm text-ink-subtle">{t('topbar.noNotifications')}</p>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => {
                        if (notification.href) navigate(notification.href);
                        close();
                      }}
                      className={cn(
                        'block w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-2',
                        !notification.read && 'bg-brand-soft/40',
                      )}
                    >
                      <p className="text-sm font-medium text-ink">{notification.title}</p>
                      <p className="text-xs text-ink-muted mt-0.5">{notification.body}</p>
                      <p className="text-[11px] text-ink-subtle mt-1">{formatRelative(notification.createdAt)}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </Dropdown>

        <LanguageSwitcher />

        <IconButton label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')} size="sm" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
        </IconButton>

        <Dropdown
          trigger={({ toggle }) => (
            <button
              type="button"
              onClick={toggle}
              className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-surface-2"
            >
              <Avatar name={user?.fullName ?? t('topbar.user')} size="sm" />
              <span className="hidden text-left sm:block">
                <span className="block text-sm font-medium leading-tight text-ink">{user?.fullName}</span>
                <span className="block text-[11px] text-ink-subtle">{user?.roleName}</span>
              </span>
            </button>
          )}
        >
          {(close) => (
            <>
              <DropdownItem
                icon={<UserCog className="size-4" />}
                onClick={() => {
                  navigate('/settings');
                  close();
                }}
              >
                {t('topbar.accountSettings')}
              </DropdownItem>
              <DropdownItem
                danger
                icon={<LogOut className="size-4" />}
                onClick={() => {
                  void logout();
                  close();
                }}
              >
                {t('topbar.logout')}
              </DropdownItem>
            </>
          )}
        </Dropdown>
      </div>

      <CommandPalette />
    </header>
  );
}
