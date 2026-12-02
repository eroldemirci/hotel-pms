/**
 * i18next tip ayarlari.
 *
 * Anahtarlarin bir kismi veriden uretilir (enum kodlari, navigasyon tanimlari,
 * rapor katalogu), bu yuzden literal anahtar tipi zorlanmaz. Anahtar butunlugu
 * `npm run i18n:check` ile dogrulanir: tr/en/ru dosyalari arasindaki eksik
 * veya fazla anahtarlar raporlanir.
 */
import 'i18next';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    /** t() her zaman string dondurur; null kontrolu gerekmez. */
    returnNull: false;
  }
}
