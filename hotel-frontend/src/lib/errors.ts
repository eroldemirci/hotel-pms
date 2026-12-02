import i18n from '@/i18n';

/** Services only return error codes; this is where they become user-facing text. */
export interface ApiErrorLike {
  status?: number;
  code?: string;
  message?: string;
}

export function errorCode(error: unknown): string {
  const code = (error as ApiErrorLike | null)?.code;
  return typeof code === 'string' && code ? code : 'generic';
}

/** Translates `error.code`, falling back to a module-specific message. */
export function translateError(error: unknown, fallback: string): string {
  return i18n.t(`common:errors.${errorCode(error)}`, { defaultValue: fallback });
}
