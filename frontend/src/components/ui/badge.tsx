import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export type BadgeVariant =
  'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'outline';

const badgeVariants = cva(
  'inline-flex shrink-0 items-center gap-1 rounded-full font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
        primary: 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
        secondary:
          'border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
        success: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
        warning: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
        danger: 'bg-red-500/12 text-red-700 dark:text-red-300',
        outline: 'border border-[var(--border-default)] bg-transparent text-[var(--text-primary)]',
      },
      size: {
        sm: 'px-2 py-0.5 text-[11px]',
        md: 'px-2.5 py-1 text-xs',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
    },
  },
);

export interface BadgeProps
  extends React.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant, size, ref, ...props }: BadgeProps) {
  return <span ref={ref} className={cn(badgeVariants({ variant, size, className }))} {...props} />;
}
