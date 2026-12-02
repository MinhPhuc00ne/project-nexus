import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TableProps extends React.ComponentProps<'table'> {
  containerClassName?: string;
  regionLabel?: string;
}

export type TableHeaderProps = React.ComponentProps<'thead'>;
export type TableBodyProps = React.ComponentProps<'tbody'>;
export type TableRowProps = React.ComponentProps<'tr'>;
export type TableHeadProps = React.ComponentProps<'th'>;
export type TableCellProps = React.ComponentProps<'td'>;

export function Table({ className, containerClassName, regionLabel, ref, ...props }: TableProps) {
  return (
    <div
      tabIndex={0}
      role={regionLabel ? 'region' : undefined}
      aria-label={regionLabel}
      className={cn(
        'w-full overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
        containerClassName,
      )}
    >
      <table
        ref={ref}
        className={cn('w-full caption-bottom border-collapse text-sm', className)}
        {...props}
      />
    </div>
  );
}

export function TableHeader({ className, ref, ...props }: TableHeaderProps) {
  return (
    <thead
      ref={ref}
      className={cn(
        'border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/60 [&_tr]:border-b-0',
        className,
      )}
      {...props}
    />
  );
}

export function TableBody({ className, ref, ...props }: TableBodyProps) {
  return <tbody ref={ref} className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

export function TableRow({ className, ref, ...props }: TableRowProps) {
  return (
    <tr
      ref={ref}
      className={cn(
        'border-b border-[var(--border-default)] transition-colors hover:bg-[var(--bg-elevated)]/50',
        className,
      )}
      {...props}
    />
  );
}

export function TableHead({ className, scope = 'col', ref, ...props }: TableHeadProps) {
  return (
    <th
      ref={ref}
      scope={scope}
      className={cn(
        'h-11 px-4 text-left align-middle text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]',
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ref, ...props }: TableCellProps) {
  return (
    <td
      ref={ref}
      className={cn('px-4 py-3 align-middle text-[var(--text-primary)]', className)}
      {...props}
    />
  );
}
