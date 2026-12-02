import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Tests load English eagerly instead of going through the lazy backend, so
// components render synchronously and assertions can use real copy.
const modules = import.meta.glob<Record<string, unknown>>('../locales/en/*.json', { eager: true, import: 'default' });

const resources = {
  en: Object.fromEntries(
    Object.entries(modules).map(([path, messages]) => [path.match(/([\w-]+)\.json$/)![1], messages]),
  ),
};

void i18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: false,
  resources,
  defaultNS: 'common',
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

export default i18n;
