import * as React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface EmptyStateProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  ref,
  ...props
}: EmptyStateProps) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] px-6 py-10 text-center',
        className,
      )}
      {...props}
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
        {icon ?? <Inbox className="size-6" strokeWidth={1.75} aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {description !== undefined && description !== null && (
        <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">{description}</p>
      )}
      {action !== undefined && action !== null && <div className="mt-5">{action}</div>}
    </div>
  );
}
