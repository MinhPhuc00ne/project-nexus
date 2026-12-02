import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.ComponentProps<'input'> {
  error?: boolean;
  leftIcon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  containerClassName?: string;
}

const BASE_INPUT_CLASSES =
  'flex h-10 min-h-11 w-full rounded-md border bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10';

const DEFAULT_BORDER_CLASSES =
  'border-[var(--border-default)] focus-visible:outline-[var(--color-primary)]';

const ERROR_BORDER_CLASSES =
  'border-[var(--color-danger)] focus-visible:outline-[var(--color-danger)]';

export function Input({
  className,
  containerClassName,
  type = 'text',
  error,
  leftIcon,
  rightAddon,
  ref,
  ...props
}: InputProps) {
  const hasError = Boolean(
    error || props['aria-invalid'] === true || props['aria-invalid'] === 'true',
  );

  const inputElement = (
    <input
      ref={ref}
      type={type}
      aria-invalid={hasError ? true : props['aria-invalid']}
      className={cn(
        BASE_INPUT_CLASSES,
        hasError ? ERROR_BORDER_CLASSES : DEFAULT_BORDER_CLASSES,
        leftIcon ? 'pl-10' : undefined,
        rightAddon ? 'pr-10' : undefined,
        className,
      )}
      {...props}
    />
  );

  if (leftIcon === undefined && rightAddon === undefined) {
    return inputElement;
  }

  return (
    <div className={cn('relative flex w-full items-center', containerClassName)}>
      {leftIcon !== undefined && (
        <span
          className="pointer-events-none absolute left-3 flex items-center text-[var(--text-muted)]"
          aria-hidden="true"
        >
          {leftIcon}
        </span>
      )}
      {inputElement}
      {rightAddon !== undefined && (
        <div className="absolute right-2 flex items-center">{rightAddon}</div>
      )}
    </div>
  );
}
