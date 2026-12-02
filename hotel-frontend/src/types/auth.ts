import type { AuditFields, DateTime, ID } from './common';

/**
 * "module:action" strings. Returned by /auth/me rather than embedded in the JWT
 * to keep the token small.
 */
export const PERMISSIONS = [
  'dashboard:view',
  'reservation:view',
  'reservation:create',
  'reservation:update',
  'reservation:cancel',
  'frontdesk:checkin',
  'frontdesk:checkout',
  'frontdesk:roommove',
  'room:view',
  'room:update',
  'rate:view',
  'rate:update',
  'guest:view',
  'guest:update',
  'guest:merge',
  'housekeeping:view',
  'housekeeping:update',
  'maintenance:view',
  'maintenance:update',
  'pos:view',
  'pos:operate',
  'billing:view',
  'billing:post',
  'billing:refund',
  'billing:void',
  'accounting:view',
  'accounting:post',
  'accounting:close',
  'hr:view',
  'hr:update',
  'hr:payroll',
  'inventory:view',
  'inventory:update',
  'channel:view',
  'channel:update',
  'report:view',
  'report:export',
  'settings:view',
  'settings:update',
  'user:view',
  'user:update',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_KEYS = [
  'owner',
  'general_manager',
  'front_office_manager',
  'receptionist',
  'housekeeping_supervisor',
  'housekeeper',
  'technician',
  'accountant',
  'hr_manager',
  'pos_cashier',
  'revenue_manager',
  'storekeeper',
] as const;
export type RoleKey = (typeof ROLE_KEYS)[number];

export interface Role extends AuditFields {
  id: ID;
  key: RoleKey | string;
  name: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
  userCount: number;
}

export interface User extends AuditFields {
  id: ID;
  employeeId?: ID;
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  roleId: ID;
  roleName: string;
  departmentId?: ID;
  propertyIds: ID[];
  status: 'active' | 'invited' | 'suspended';
  lastLoginAt?: DateTime;
  twoFactorEnabled: boolean;
  locale: 'tr' | 'en';
}

export interface LoginPayload {
  email: string;
  password: string;
  remember?: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
  permissions: Permission[];
}

export interface AuditLogEntry {
  id: ID;
  at: DateTime;
  userId: ID;
  userName: string;
  action: string;
  entity: string;
  entityId: ID;
  summary: string;
  ip?: string;
}
