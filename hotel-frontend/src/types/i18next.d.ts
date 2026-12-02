/**
 * Literal key typing is off: many keys are built from data (enum codes, nav,
 * report catalog). `npm run i18n:check` guards key drift instead.
 */
import 'i18next';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    returnNull: false;
  }
}
