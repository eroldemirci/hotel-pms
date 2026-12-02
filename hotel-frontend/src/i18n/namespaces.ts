/**
 * Ceviri dosyalari modul bazinda ayrilir. Her namespace src/locales/<dil>/<namespace>.json
 * dosyasina karsilik gelir ve ilgili sayfa acildiginda tembel yuklenir.
 */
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

/** Uygulama acilisinda hazir bulunmasi gereken namespace'ler. */
export const DEFAULT_NAMESPACE = 'common';
export const PRELOADED_NAMESPACES: Namespace[] = ['common', 'nav', 'enums'];
