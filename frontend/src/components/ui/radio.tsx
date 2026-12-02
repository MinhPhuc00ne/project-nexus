import * as React from 'react';
import { useId } from 'react';
import { cn } from '@/lib/utils';

export interface RadioProps extends Omit<React.ComponentProps<'input'>, 'type'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: boolean;
  containerClassName?: string;
}

export function Radio({
  id,
  label,
  description,
  error = false,
  disabled = false,
  className,
  containerClassName,
  ref,
  ...props
}: RadioProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const hasError = Boolean(
    error || props['aria-invalid'] === true || props['aria-invalid'] === 'true',
  );
  const describedBy =
    [props['aria-describedby'], descriptionId].filter(Boolean).join(' ') || undefined;

  const inputElement = (
    <input
      ref={ref}
      id={inputId}
      type="radio"
      disabled={disabled}
      className={cn(
        'size-5 shrink-0 cursor-pointer border border-[var(--border-strong)] bg-[var(--bg-surface)] accent-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50',
        hasError && 'border-[var(--color-danger)] focus-visible:outline-[var(--color-danger)]',
        className,
      )}
      {...props}
      aria-invalid={hasError ? true : props['aria-invalid']}
      aria-describedby={describedBy}
    />
  );

  if (label === undefined && description === undefined) {
    return (
      <label
        htmlFor={inputId}
        className={cn(
          'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center sm:min-h-10 sm:min-w-10',
          disabled && 'cursor-not-allowed opacity-60',
          containerClassName,
        )}
      >
        {inputElement}
      </label>
    );
  }

  return (
    <div className={cn('flex flex-col', containerClassName)}>
      <label
        htmlFor={inputId}
        className={cn(
          'inline-flex min-h-11 cursor-pointer items-center gap-3 select-none',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span className="inline-flex size-6 shrink-0 items-center justify-center">
          {inputElement}
        </span>
        {label !== undefined && (
          <span className="text-sm font-medium text-[var(--text-primary)]">{label}</span>
        )}
      </label>
      {description !== undefined && (
        <span id={descriptionId} className="-mt-1.5 pl-9 text-xs text-[var(--text-secondary)]">
          {description}
        </span>
      )}
    </div>
  );
}
