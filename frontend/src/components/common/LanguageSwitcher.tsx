import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { SUPPORTED_LANGUAGES, normalizeLanguage, type SupportedLanguage } from '../../i18n/config';

export interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
}

/**
 * Allows users to switch the active UI language without altering the current URL.
 */
export default function LanguageSwitcher({
  compact = false,
  className = '',
}: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation('common');
  const activeLang = normalizeLanguage(i18n.resolvedLanguage || i18n.language);

  const handleChange = (nextLang: SupportedLanguage) => {
    if (nextLang !== activeLang) {
      void i18n.changeLanguage(nextLang);
    }
  };

  if (SUPPORTED_LANGUAGES.length <= 2) {
    const nextOption =
      SUPPORTED_LANGUAGES.find((item) => item.code !== activeLang) ?? SUPPORTED_LANGUAGES[0];

    return (
      <button
        type="button"
        onClick={() => handleChange(nextOption.code)}
        aria-label={t('language.switchAria')}
        title={t('language.switchAria')}
        data-testid="language-switcher"
        className={cn(
          'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9 sm:min-w-9',
          className,
        )}
      >
        <Languages className="size-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
        <span>
          {compact
            ? activeLang.toUpperCase()
            : `${activeLang.toUpperCase()} / ${nextOption.shortLabel}`}
        </span>
      </button>
    );
  }

  return (
    <label
      className={cn(
        'inline-flex min-h-11 items-center gap-1.5 text-xs text-[var(--text-primary)] sm:min-h-9',
        className,
      )}
    >
      <Languages className="size-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
      <select
        aria-label={t('language.switchAria')}
        value={activeLang}
        onChange={(event) => handleChange(normalizeLanguage(event.target.value))}
        data-testid="language-switcher"
        className="min-h-11 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-semibold text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.shortLabel} - {lang.label}
          </option>
        ))}
      </select>
    </label>
  );
}
