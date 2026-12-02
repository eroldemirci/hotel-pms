import { useTranslation } from 'react-i18next';
import { Check, Languages } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LANGUAGES } from '@/i18n/languages';
import { Dropdown } from '@/components/ui/overlay';
import { SegmentedControl } from '@/components/ui/form';

/** Topbar icindeki acilir dil menusu. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const active = LANGUAGES.find((language) => language.code === i18n.resolvedLanguage) ?? LANGUAGES[0];

  return (
    <Dropdown
      className="w-44"
      trigger={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          title={t('language.change')}
          aria-label={t('language.change')}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-ink-muted transition-colors hover:bg-surface-2',
            className,
          )}
        >
          <Languages className="size-4.5" />
          <span className="text-xs font-medium uppercase">{active.code}</span>
        </button>
      )}
    >
      {(close) => (
        <>
          <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
            {t('language.label')}
          </p>
          {LANGUAGES.map((language) => (
            <button
              key={language.code}
              type="button"
              onClick={() => {
                void i18n.changeLanguage(language.code);
                close();
              }}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-surface-2"
            >
              <span>{language.name}</span>
              {language.code === active.code ? <Check className="size-4 text-brand" /> : null}
            </button>
          ))}
        </>
      )}
    </Dropdown>
  );
}

/** Giris ekrani ve ayarlar sayfasi icin yan yana dil secimi. */
export function LanguageSegmented({ className }: { className?: string }) {
  const { i18n } = useTranslation();
  const active = LANGUAGES.find((language) => language.code === i18n.resolvedLanguage)?.code ?? LANGUAGES[0].code;

  return (
    <SegmentedControl
      className={className}
      size="sm"
      value={active}
      onChange={(value) => void i18n.changeLanguage(value)}
      options={LANGUAGES.map((language) => ({ value: language.code, label: language.name }))}
    />
  );
}
