import * as React from 'react';
import { useId } from 'react';
import { cn } from '@/lib/utils';

export interface SwitchProps extends Omit<React.ComponentProps<'button'>, 'role' | 'onChange'> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  size?: 'sm' | 'md';
  containerClassName?: string;
}

export function Switch({
  id,
  checked,
  onCheckedChange,
  label,
  description,
  size = 'md',
  disabled = false,
  className,
  containerClassName,
  onClick,
  ref,
  ...props
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const descriptionId = description ? `${switchId}-description` : undefined;
  const describedBy =
    [props['aria-describedby'], descriptionId].filter(Boolean).join(' ') || undefined;

  const trackSize = size === 'sm' ? 'h-5 w-9' : 'h-6 w-11';
  const thumbSize = size === 'sm' ? 'size-4' : 'size-5';
  let thumbTranslate = 'translate-x-0.5';
  if (checked) {
    thumbTranslate = size === 'sm' ? 'translate-x-4' : 'translate-x-5';
  }

  const buttonElement = (
    <button
      ref={ref}
      id={switchId}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled) {
          onCheckedChange(!checked);
        }
      }}
      className={cn(
        'group relative inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10 sm:min-w-10',
        className,
      )}
      {...props}
      aria-describedby={describedBy}
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex items-center rounded-full border transition-colors',
          trackSize,
          checked
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
            : 'border-[var(--border-strong)] bg-[var(--bg-muted)]',
        )}
      >
        <span
          className={cn(
            'inline-block rounded-full bg-white shadow-xs transition-transform',
            thumbSize,
            thumbTranslate,
          )}
        />
      </span>
    </button>
  );

  if (label === undefined && description === undefined) {
    return buttonElement;
  }

  return (
    <div className={cn('inline-flex min-h-11 items-start gap-3', containerClassName)}>
      {buttonElement}
      <div className="flex flex-col pt-2 sm:pt-1.5">
        {label !== undefined && (
          <label
            htmlFor={switchId}
            className={cn(
              'cursor-pointer text-sm font-medium text-[var(--text-primary)] select-none',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            {label}
          </label>
        )}
        {description !== undefined && (
          <span id={descriptionId} className="text-xs text-[var(--text-secondary)]">
            {description}
          </span>
        )}
      </div>
    </div>
  );
}
