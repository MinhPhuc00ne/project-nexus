import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.ComponentProps<'textarea'> {
  error?: boolean;
}

const BASE_TEXTAREA_CLASSES =
  'min-h-[88px] w-full resize-y rounded-md border bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

const DEFAULT_BORDER_CLASSES =
  'border-[var(--border-default)] focus-visible:outline-[var(--color-primary)]';

const ERROR_BORDER_CLASSES =
  'border-[var(--color-danger)] focus-visible:outline-[var(--color-danger)]';

export function Textarea({ className, rows = 3, error, ref, ...props }: TextareaProps) {
  const hasError = Boolean(
    error || props['aria-invalid'] === true || props['aria-invalid'] === 'true',
  );

  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={hasError ? true : props['aria-invalid']}
      className={cn(
        BASE_TEXTAREA_CLASSES,
        hasError ? ERROR_BORDER_CLASSES : DEFAULT_BORDER_CLASSES,
        className,
      )}
      {...props}
    />
  );
}
