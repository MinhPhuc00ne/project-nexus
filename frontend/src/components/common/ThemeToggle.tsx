import { useRef, type KeyboardEvent } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme, type ThemePreference } from '../../contexts/ThemeContext';
import { cn } from '../../lib/utils';

export interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  labelKey: 'theme.light' | 'theme.dark' | 'theme.system';
  ariaKey: 'theme.switchToLight' | 'theme.switchToDark' | 'theme.switchToSystem';
}> = [
  { value: 'light', labelKey: 'theme.light', ariaKey: 'theme.switchToLight' },
  { value: 'dark', labelKey: 'theme.dark', ariaKey: 'theme.switchToDark' },
  { value: 'system', labelKey: 'theme.system', ariaKey: 'theme.switchToSystem' },
];

const NEXT_THEME_MAP: Record<ThemePreference, ThemePreference> = {
  light: 'dark',
  dark: 'system',
  system: 'light',
};

function renderThemeIcon(preference: ThemePreference) {
  if (preference === 'dark') {
    return <Moon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
  }
  if (preference === 'system') {
    return <Monitor className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
  }
  return <Sun className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
}

export default function ThemeToggle({ compact = false, className = '' }: ThemeToggleProps) {
  const { t } = useTranslation('common');
  const { theme, setTheme } = useTheme();
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  if (compact) {
    const currentLabel = t(`theme.${theme}`);
    const nextTheme = NEXT_THEME_MAP[theme];
    const ariaLabel = t('theme.switchAria', { theme: currentLabel });

    return (
      <button
        type="button"
        onClick={() => setTheme(nextTheme)}
        aria-label={ariaLabel}
        title={ariaLabel}
        data-testid="theme-toggle"
        className={cn(
          'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10 sm:min-w-10',
          className,
        )}
      >
        {renderThemeIcon(theme)}
        <span className="sr-only sm:not-sr-only">{currentLabel}</span>
      </button>
    );
  }

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let targetIndex = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      targetIndex = (index + 1) % THEME_OPTIONS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      targetIndex = (index - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = THEME_OPTIONS.length - 1;
    }

    if (targetIndex >= 0) {
      event.preventDefault();
      const targetOption = THEME_OPTIONS[targetIndex];
      setTheme(targetOption.value);
      optionRefs.current[targetIndex]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={t('theme.label')}
      data-testid="theme-toggle"
      className={cn(
        'inline-flex items-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-1',
        className,
      )}
    >
      {THEME_OPTIONS.map((option, index) => {
        const selected = theme === option.value;
        return (
          <button
            key={option.value}
            ref={(node) => {
              optionRefs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={t(option.ariaKey)}
            tabIndex={selected ? 0 : -1}
            onClick={() => setTheme(option.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            className={cn(
              'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9 sm:min-w-9',
              selected
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            {renderThemeIcon(option.value)}
            <span>{t(option.labelKey)}</span>
          </button>
        );
      })}
    </div>
  );
}
