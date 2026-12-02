import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.ComponentProps<'select'> {
  error?: boolean;
  options?: SelectOption[];
  placeholder?: string;
  containerClassName?: string;
}

const BASE_SELECT_CLASSES =
  'h-10 min-h-11 w-full appearance-none rounded-md border bg-[var(--bg-surface)] py-2 pl-3 pr-9 text-sm text-[var(--text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10';

const DEFAULT_BORDER_CLASSES =
  'border-[var(--border-default)] focus-visible:outline-[var(--color-primary)]';

const ERROR_BORDER_CLASSES =
  'border-[var(--color-danger)] focus-visible:outline-[var(--color-danger)]';

export function Select({
  className,
  containerClassName,
  error,
  options,
  placeholder,
  children,
  ref,
  ...props
}: SelectProps) {
  const hasError = Boolean(
    error || props['aria-invalid'] === true || props['aria-invalid'] === 'true',
  );

  return (
    <div className={cn('relative w-full', containerClassName)}>
      <select
        ref={ref}
        aria-invalid={hasError ? true : props['aria-invalid']}
        className={cn(
          BASE_SELECT_CLASSES,
          hasError ? ERROR_BORDER_CLASSES : DEFAULT_BORDER_CLASSES,
          className,
        )}
        {...props}
      >
        {placeholder !== undefined && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options
          ? options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))
          : children}
      </select>
      <ChevronDown
        size={16}
        strokeWidth={1.75}
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
      />
    </div>
  );
}
