import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import resourcesToBackend from 'i18next-resources-to-backend';
import { FALLBACK_LANGUAGE, LANGUAGE_CODES, getLanguage } from './languages';
import { DEFAULT_NAMESPACE, PRELOADED_NAMESPACES } from './namespaces';

export const LANGUAGE_STORAGE_KEY = 'hpms.language';

/**
 * Ceviri dosyalari Vite tarafindan ayri parcalara bolunur ve yalnizca
 * ihtiyac duyulan dil + namespace indirilir.
 */
const backend = resourcesToBackend(
  (language: string, namespace: string) => import(`../locales/${language}/${namespace}.json`),
);

void i18n
  .use(backend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: FALLBACK_LANGUAGE,
    supportedLngs: LANGUAGE_CODES,
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    defaultNS: DEFAULT_NAMESPACE,
    ns: PRELOADED_NAMESPACES,
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
    interpolation: { escapeValue: false },
    returnNull: false,
    react: { useSuspense: true },
  });

/** Secilen dil belge diline ve yon bilgisine yansitilir. */
function syncDocumentLanguage(language: string) {
  document.documentElement.lang = getLanguage(language).code;
}

i18n.on('languageChanged', syncDocumentLanguage);
if (i18n.language) syncDocumentLanguage(i18n.language);

export default i18n;
