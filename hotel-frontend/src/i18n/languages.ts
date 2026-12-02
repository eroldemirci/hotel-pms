import { enUS, ru, tr, type Locale } from 'date-fns/locale';

/** Desteklenen diller. Yeni dil eklemek icin bu liste ve src/locales altindaki klasor yeterlidir. */
export const LANGUAGES = [
  { code: 'tr', name: 'Türkçe', intlLocale: 'tr-TR', dateLocale: tr },
  { code: 'en', name: 'English', intlLocale: 'en-US', dateLocale: enUS },
  { code: 'ru', name: 'Русский', intlLocale: 'ru-RU', dateLocale: ru },
] as const satisfies readonly {
  code: string;
  name: string;
  intlLocale: string;
  dateLocale: Locale;
}[];

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code) as LanguageCode[];

export const FALLBACK_LANGUAGE: LanguageCode = 'tr';

export function getLanguage(code: string | undefined) {
  return LANGUAGES.find((language) => language.code === code) ?? LANGUAGES[0];
}
