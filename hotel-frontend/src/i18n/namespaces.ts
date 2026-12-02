/** One namespace per module, mapped to src/locales/<lang>/<namespace>.json. */
export const NAMESPACES = [
  'common',
  'nav',
  'enums',
  'auth',
  'dashboard',
  'frontdesk',
  'reservations',
  'rooms',
  'rates',
  'guests',
  'housekeeping',
  'maintenance',
  'pos',
  'billing',
  'accounting',
  'hr',
  'inventory',
  'channels',
  'reports',
  'settings',
] as const;

export type Namespace = (typeof NAMESPACES)[number];

/** Loaded up front; everything else is fetched when a page needs it. */
export const DEFAULT_NAMESPACE = 'common';
export const PRELOADED_NAMESPACES: Namespace[] = ['common', 'nav', 'enums'];
