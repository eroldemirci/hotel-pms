/**
 * API hatalarini ceviri anahtarina donusturur.
 * Servis katmani yalnizca `code` dondurur; kullaniciya gosterilecek metin burada belirlenir.
 */
export interface ApiErrorLike {
  status?: number;
  code?: string;
  message?: string;
}

export function errorCode(error: unknown): string {
  const code = (error as ApiErrorLike | null)?.code;
  return typeof code === 'string' && code ? code : 'generic';
}

/**
 * Hata kodunu cevirir; karsiligi yoksa modul ozel yedek metne duser.
 *
 * @param t     useTranslation ile alinan ceviri fonksiyonu
 * @param error yakalanan hata
 * @param fallback Kod bilinmiyorsa gosterilecek metin
 */
export function translateError(
  t: (key: string, options?: Record<string, unknown>) => string,
  error: unknown,
  fallback: string,
): string {
  const code = errorCode(error);
  return t(`common:errors.${code}`, { defaultValue: fallback });
}
