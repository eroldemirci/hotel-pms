import type { AuditLogEntry, AuthSession, LoginPayload, Paginated, Permission, Role, User } from '@/types';
import { paginate, matchesSearch } from '@/lib/utils';
import { endpoints } from '../endpoints';
import { request, tokenStore } from '../http';
import { db } from '../mock/db';
import { mock } from './core';

function sessionFor(user: User): AuthSession {
  const role = db.roles.find((r) => r.id === user.roleId)!;
  return {
    accessToken: `mock.access.${user.id}`,
    refreshToken: `mock.refresh.${user.id}`,
    expiresIn: 3600,
    user,
    permissions: role.permissions as Permission[],
  };
}

export const authApi = {
  login: (payload: LoginPayload) =>
    request<AuthSession>(
      { method: 'POST', url: endpoints.auth.login, data: payload },
      () =>
        mock(() => {
          const user = db.users.find((u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()) ?? db.demoUser;
          if (user.status === 'suspended') {
            throw { status: 403, code: 'account_suspended' };
          }
          const session = sessionFor(user);
          tokenStore.set(session.accessToken, session.refreshToken);
          localStorage.setItem('hpms.property_id', db.property.id);
          return session;
        }, 520),
    ),

  me: () =>
    request<AuthSession>({ method: 'GET', url: endpoints.auth.me }, () =>
      mock(() => {
        const token = tokenStore.get();
        const userId = token?.replace('mock.access.', '');
        const user = db.users.find((u) => u.id === userId);
        if (!user) throw { status: 401, code: 'unauthorized' };
        return sessionFor(user);
      }, 120),
    ),

  logout: () =>
    request<void>({ method: 'POST', url: endpoints.auth.logout }, () =>
      mock(() => {
        tokenStore.clear();
      }, 80),
    ),

  forgotPassword: (email: string) =>
    request<{ sent: boolean }>({ method: 'POST', url: endpoints.auth.forgotPassword, data: { email } }, () =>
      mock(() => ({ sent: true }), 450),
    ),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>({ method: 'POST', url: endpoints.auth.changePassword, data: payload }, () =>
      mock(() => ({ ok: true }), 400),
    ),
};

export const settingsApi = {
  users: (params: { search?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<User>>({ method: 'GET', url: endpoints.settings.users, params }, () =>
      mock(() => {
        const filtered = db.users.filter((user) => matchesSearch([user.fullName, user.email, user.roleName], params.search));
        return paginate(filtered, params.page, params.pageSize ?? 20);
      }),
    ),

  updateUser: (id: string, payload: Partial<User>) =>
    request<User>({ method: 'PATCH', url: endpoints.settings.userDetail(id), data: payload }, () =>
      mock(() => {
        const user = db.users.find((u) => u.id === id)!;
        Object.assign(user, payload, { updatedAt: new Date().toISOString() });
        return user;
      }, 320),
    ),

  roles: () => request<Role[]>({ method: 'GET', url: endpoints.settings.roles }, () => mock(() => db.roles)),

  updateRole: (id: string, permissions: Permission[]) =>
    request<Role>({ method: 'PATCH', url: endpoints.settings.roleDetail(id), data: { permissions } }, () =>
      mock(() => {
        const role = db.roles.find((r) => r.id === id)!;
        role.permissions = permissions;
        role.updatedAt = new Date().toISOString();
        return role;
      }, 320),
    ),

  auditLog: (params: { search?: string; page?: number; pageSize?: number } = {}) =>
    request<Paginated<AuditLogEntry>>({ method: 'GET', url: endpoints.settings.auditLog, params }, () =>
      mock(() => {
        const filtered = db.auditLog.filter((entry) =>
          matchesSearch([entry.userName, entry.action, entry.entity, entry.summary], params.search),
        );
        return paginate(filtered, params.page, params.pageSize ?? 25);
      }),
    ),
};
