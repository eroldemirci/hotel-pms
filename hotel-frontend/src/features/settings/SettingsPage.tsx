import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Building2, History, Save, ShieldCheck, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import {
  CURRENCIES,
  type AuditLogEntry,
  type Currency,
  type Permission,
  type Property,
  type Role,
  type User,
} from '@/types';
import { settingsApi } from '@/api/services/auth.service';
import { propertyApi } from '@/api/services/catalog.service';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Avatar, Badge, Card, CardHeader, PageHeader, Skeleton } from '@/components/ui/primitives';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Drawer, Tabs } from '@/components/ui/overlay';
import { Button } from '@/components/ui/Button';
import { Checkbox, Field, Input, SearchInput, Select, Switch } from '@/components/ui/form';
import { propertyQuery } from '@/api/queries';

const PERMISSION_GROUPS = [
  'dashboard',
  'reservation',
  'frontdesk',
  'room',
  'rate',
  'guest',
  'housekeeping',
  'maintenance',
  'pos',
  'billing',
  'accounting',
  'hr',
  'inventory',
  'channel',
  'report',
  'settings',
  'user',
] as const;

type EditableField = keyof Pick<
  Property,
  | 'name'
  | 'legalName'
  | 'taxNumber'
  | 'phone'
  | 'email'
  | 'city'
  | 'address'
  | 'checkInTime'
  | 'checkOutTime'
  | 'nightAuditTime'
  | 'currency'
>;

export default function SettingsPage() {
  const { t } = useTranslation(['settings', 'common']);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'property' | 'users' | 'roles' | 'audit'>('property');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [draftPermissions, setDraftPermissions] = useState<Permission[]>([]);

  const property = useQuery(propertyQuery);
  const users = useQuery({
    queryKey: ['users', page, search],
    queryFn: () => settingsApi.users({ page, pageSize: 20, search }),
    enabled: tab === 'users',
  });
  const roles = useQuery({ queryKey: ['roles'], queryFn: settingsApi.roles, enabled: tab === 'roles' });
  const audit = useQuery({
    queryKey: ['audit', page, search],
    queryFn: () => settingsApi.auditLog({ page, pageSize: 25, search }),
    enabled: tab === 'audit',
  });

  const [form, setForm] = useState<Partial<Pick<Property, EditableField>>>({});
  const propertyMutation = useMutation({
    mutationFn: () => propertyApi.update(form),
    onSuccess: () => {
      toast.success(t('property.saved'));
      void queryClient.invalidateQueries({ queryKey: propertyQuery.queryKey });
    },
  });

  const roleMutation = useMutation({
    mutationFn: () => settingsApi.updateRole(selectedRole!.id, draftPermissions),
    onSuccess: () => {
      toast.success(t('roles.saved'));
      setSelectedRole(null);
      void queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
  });

  const userMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: User['status'] }) => settingsApi.updateUser(id, { status }),
    onSuccess: () => {
      toast.success(t('users.statusUpdated'));
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const value = (key: EditableField) => form[key] ?? property.data?.[key] ?? '';
  const setValue = <K extends EditableField>(key: K, next: Property[K]) =>
    setForm((current) => ({ ...current, [key]: next }));

  const userColumns: Column<User>[] = [
    {
      key: 'user',
      header: t('users.user'),
      cell: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.fullName} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{row.fullName}</p>
            <p className="truncate text-xs text-ink-subtle">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: t('users.role'),
      cell: (row) => (
        <Badge tone="brand" size="sm">
          {row.roleName}
        </Badge>
      ),
    },
    {
      key: 'twofa',
      header: t('users.twoFactor'),
      align: 'center',
      hideBelow: 'lg',
      cell: (row) => (
        <Badge tone={row.twoFactorEnabled ? 'success' : 'neutral'} size="sm">
          {row.twoFactorEnabled ? t('users.enabled') : t('users.disabled')}
        </Badge>
      ),
    },
    {
      key: 'lastLogin',
      header: t('users.lastLogin'),
      align: 'right',
      hideBelow: 'md',
      cell: (row) => formatDateTime(row.lastLoginAt),
    },
    {
      key: 'status',
      header: t('common:fields.status'),
      cell: (row) => {
        const tone = { active: 'success', invited: 'info', suspended: 'danger' } as const;
        return (
          <Badge tone={tone[row.status]} dot>
            {t(`users.statuses.${row.status}`)}
          </Badge>
        );
      },
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      cell: (row) => (
        <Switch
          checked={row.status === 'active'}
          onChange={(next) => userMutation.mutate({ id: row.id, status: next ? 'active' : 'suspended' })}
        />
      ),
    },
  ];

  const auditColumns: Column<AuditLogEntry>[] = [
    { key: 'at', header: t('audit.time'), cell: (row) => formatDateTime(row.at) },
    { key: 'user', header: t('users.user'), cell: (row) => <span className="text-ink">{row.userName}</span> },
    {
      key: 'action',
      header: t('audit.action'),
      cell: (row) => (
        <Badge tone="neutral" size="sm">
          {row.action}
        </Badge>
      ),
    },
    {
      key: 'summary',
      header: t('common:fields.description'),
      hideBelow: 'md',
      cell: (row) => <span className="text-sm text-ink-muted">{row.summary}</span>,
    },
    {
      key: 'entity',
      header: t('audit.record'),
      hideBelow: 'xl',
      cell: (row) => <span className="text-xs text-ink-subtle">{row.entity}</span>,
    },
    {
      key: 'ip',
      header: 'IP',
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => <span className="text-xs tabular text-ink-subtle">{row.ip}</span>,
    },
  ];

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />

      <Tabs
        value={tab}
        onChange={(next) => {
          setTab(next);
          setPage(1);
          setSearch('');
        }}
        className="mb-4"
        items={[
          { value: 'property', label: t('tabs.property') },
          { value: 'users', label: t('tabs.users') },
          { value: 'roles', label: t('tabs.roles') },
          { value: 'audit', label: t('tabs.audit') },
        ]}
      />

      {tab === 'property' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              title={t('tabs.property')}
              icon={<Building2 className="size-4.5" />}
              description={t('property.description')}
            />
            {property.isLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <>
                <div className="grid gap-4 p-5 sm:grid-cols-2">
                  <Field label={t('property.name')}>
                    <Input value={value('name')} onChange={(event) => setValue('name', event.target.value)} />
                  </Field>
                  <Field label={t('property.legalName')}>
                    <Input value={value('legalName')} onChange={(event) => setValue('legalName', event.target.value)} />
                  </Field>
                  <Field label={t('property.taxNumber')}>
                    <Input value={value('taxNumber')} onChange={(event) => setValue('taxNumber', event.target.value)} />
                  </Field>
                  <Field label={t('common:fields.phone')}>
                    <Input value={value('phone')} onChange={(event) => setValue('phone', event.target.value)} />
                  </Field>
                  <Field label={t('common:fields.email')}>
                    <Input value={value('email')} onChange={(event) => setValue('email', event.target.value)} />
                  </Field>
                  <Field label={t('property.city')}>
                    <Input value={value('city')} onChange={(event) => setValue('city', event.target.value)} />
                  </Field>
                  <Field label={t('property.address')} className="sm:col-span-2">
                    <Input value={value('address')} onChange={(event) => setValue('address', event.target.value)} />
                  </Field>
                  <Field label={t('property.checkInTime')} hint={t('property.checkInHint')}>
                    <Input
                      type="time"
                      value={value('checkInTime')}
                      onChange={(event) => setValue('checkInTime', event.target.value)}
                    />
                  </Field>
                  <Field label={t('property.checkOutTime')} hint={t('property.checkOutHint')}>
                    <Input
                      type="time"
                      value={value('checkOutTime')}
                      onChange={(event) => setValue('checkOutTime', event.target.value)}
                    />
                  </Field>
                  <Field label={t('property.nightAuditTime')} hint={t('property.nightAuditHint')}>
                    <Input
                      type="time"
                      value={value('nightAuditTime')}
                      onChange={(event) => setValue('nightAuditTime', event.target.value)}
                    />
                  </Field>
                  <Field label={t('common:fields.currency')}>
                    <Select
                      value={value('currency')}
                      options={CURRENCIES.map((code) => ({ value: code, label: code }))}
                      onChange={(event) => setValue('currency', event.target.value as Currency)}
                    />
                  </Field>
                </div>
                <div className="flex justify-end border-t border-line px-5 py-4">
                  <Button
                    icon={<Save className="size-4" />}
                    loading={propertyMutation.isPending}
                    onClick={() => propertyMutation.mutate()}
                  >
                    {t('property.save')}
                  </Button>
                </div>
              </>
            )}
          </Card>

          <Card className="h-fit">
            <CardHeader title={t('property.systemInfo')} />
            <div className="space-y-3 p-5 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('property.businessDate')}</span>
                <span className="font-medium text-ink">{property.data?.businessDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('property.totalRooms')}</span>
                <span className="font-medium text-ink tabular">{property.data?.totalRooms}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('property.timezone')}</span>
                <span className="font-medium text-ink">{property.data?.timezone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('property.starRating')}</span>
                <span className="font-medium text-ink">{property.data?.starRating}</span>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'users' ? (
        <Card className="overflow-hidden">
          <CardHeader
            title={t('users.title')}
            icon={<UserCog className="size-4.5" />}
            description={t('users.description')}
          />
          <div className="border-b border-line p-4">
            <SearchInput
              className="sm:max-w-md"
              placeholder={t('users.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <DataTable
            columns={userColumns}
            rows={users.data?.items ?? []}
            loading={users.isLoading}
            rowKey={(row) => row.id}
          />
          {users.data ? (
            <Pagination
              page={users.data.page}
              totalPages={users.data.totalPages}
              total={users.data.total}
              pageSize={users.data.pageSize}
              onChange={setPage}
            />
          ) : null}
        </Card>
      ) : null}

      {tab === 'roles' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {roles.isLoading
            ? Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-40 w-full" />)
            : (roles.data ?? []).map((role) => (
                <Card key={role.id} className="flex flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{role.name}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">{role.description}</p>
                    </div>
                    {role.isSystem ? (
                      <Badge tone="gold" size="sm">
                        {t('roles.systemRole')}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="mt-3 flex items-center gap-3 text-xs text-ink-subtle">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="size-3.5" />
                      {t('roles.permissionCount', { count: role.permissions.length })}
                    </span>
                    <span>{t('roles.userCount', { count: role.userCount })}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3"
                    onClick={() => {
                      setSelectedRole(role);
                      setDraftPermissions([...role.permissions]);
                    }}
                  >
                    {t('roles.editPermissions')}
                  </Button>
                </Card>
              ))}
        </div>
      ) : null}

      {tab === 'audit' ? (
        <Card className="overflow-hidden">
          <CardHeader
            title={t('tabs.audit')}
            icon={<History className="size-4.5" />}
            description={t('audit.description')}
          />
          <div className="border-b border-line p-4">
            <SearchInput
              className="sm:max-w-md"
              placeholder={t('audit.searchPlaceholder')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <DataTable
            columns={auditColumns}
            rows={audit.data?.items ?? []}
            loading={audit.isLoading}
            rowKey={(row) => row.id}
            dense
          />
          {audit.data ? (
            <Pagination
              page={audit.data.page}
              totalPages={audit.data.totalPages}
              total={audit.data.total}
              pageSize={audit.data.pageSize}
              onChange={setPage}
            />
          ) : null}
        </Card>
      ) : null}

      <Drawer
        open={Boolean(selectedRole)}
        onClose={() => setSelectedRole(null)}
        title={selectedRole?.name ?? ''}
        description={selectedRole?.description}
        width="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedRole(null)}>
              {t('common:actions.cancel')}
            </Button>
            <Button loading={roleMutation.isPending} onClick={() => roleMutation.mutate()}>
              {t('roles.savePermissions')}
            </Button>
          </>
        }
      >
        {selectedRole ? (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted">{t('roles.permissionsHint')}</p>
            {PERMISSION_GROUPS.map((group) => {
              const groupPermissions = selectedRole.permissions
                .concat(draftPermissions)
                .filter((permission, index, array) => array.indexOf(permission) === index)
                .filter((permission) => permission.startsWith(`${group}:`));
              const allPermissions = Array.from(
                new Set([...selectedRole.permissions, ...draftPermissions].filter((p) => p.startsWith(`${group}:`))),
              );
              if (!allPermissions.length && !groupPermissions.length) return null;
              return (
                <Card key={group}>
                  <CardHeader title={t(`permissionGroups.${group}`)} />
                  <div className="grid gap-2 p-4 sm:grid-cols-2">
                    {allPermissions.map((permission) => {
                      const action = permission.split(':')[1];
                      return (
                        <Checkbox
                          key={permission}
                          label={t(`permissionActions.${action}`, { defaultValue: action })}
                          checked={draftPermissions.includes(permission)}
                          onChange={(event) =>
                            setDraftPermissions((current) =>
                              event.target.checked
                                ? [...current, permission]
                                : current.filter((item) => item !== permission),
                            )
                          }
                        />
                      );
                    })}
                  </div>
                </Card>
              );
            })}
            <p className={cn('text-xs', draftPermissions.length ? 'text-ink-subtle' : 'text-danger')}>
              {t('roles.selectedPermissions', { count: draftPermissions.length })}
            </p>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
