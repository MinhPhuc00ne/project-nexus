import { Inbox, Search } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Badge as ShadcnBadge, type BadgeVariant } from '../../ui/badge';
import { Button as ShadcnButton } from '../../ui/button';
import { Card } from '../../ui/card';
import { EmptyState as ShadcnEmptyState } from '../../ui/empty-state';
import { Input } from '../../ui/input';

export function Panel({
  title,
  subtitle,
  icon,
  action,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        'min-w-0 rounded-2xl border-[var(--border-default)] bg-[var(--bg-surface)] p-5 text-[var(--text-primary)] shadow-sm sm:p-6',
        className,
      )}
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {icon && (
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              {icon}
            </span>
          )}
          <div>
            <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-lg">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }) {
  const colors = {
    primary: 'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]',
    secondary:
      'border border-[var(--border-default)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/18 dark:bg-[var(--color-primary)]/15 dark:hover:bg-[var(--color-primary)]/25',
    danger:
      'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950/75',
  };

  return (
    <ShadcnButton
      variant={variant === 'danger' ? 'ghost' : variant === 'secondary' ? 'secondary' : 'default'}
      className={cn(
        'h-auto min-h-11 rounded-lg px-3.5 py-2.5 text-xs font-semibold focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed sm:min-h-10',
        colors[variant],
        className,
      )}
      {...props}
    >
      {children}
    </ShadcnButton>
  );
}

const TONE_TO_VARIANT: Record<'blue' | 'green' | 'red' | 'amber' | 'gray', BadgeVariant> = {
  blue: 'primary',
  green: 'success',
  red: 'danger',
  amber: 'warning',
  gray: 'default',
};

export function Badge({
  children,
  tone = 'blue',
}: {
  children: ReactNode;
  tone?: 'blue' | 'green' | 'red' | 'amber' | 'gray';
}) {
  return (
    <ShadcnBadge
      variant={TONE_TO_VARIANT[tone]}
      className="rounded-md px-2 py-1 text-[10px] font-bold tabular-nums"
    >
      {children}
    </ShadcnBadge>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const { t } = useTranslation('admin');
  const resolvedPlaceholder = placeholder ?? t('shared.searchPlaceholder');
  return (
    <Input
      leftIcon={<Search size={16} aria-hidden="true" />}
      className="bg-[var(--bg-elevated)] text-xs"
      aria-label={resolvedPlaceholder}
      placeholder={resolvedPlaceholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export function EmptyState({ text }: { text?: string }) {
  const { t } = useTranslation('admin');
  return (
    <ShadcnEmptyState
      icon={<Inbox size={28} strokeWidth={1.5} aria-hidden="true" />}
      title={text ?? t('shared.emptyDefault')}
      className="border-0 bg-transparent py-10"
    />
  );
}
