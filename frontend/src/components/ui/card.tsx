import * as React from 'react';
import { cn } from '@/lib/utils';

export type CardProps = React.ComponentProps<'div'>;
export type CardTitleProps = React.ComponentProps<'h3'>;
export type CardDescriptionProps = React.ComponentProps<'p'>;

export function Card({ className, ref, ...props }: CardProps) {
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ref, ...props }: CardProps) {
  return <div ref={ref} className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />;
}

export function CardTitle({ className, ref, ...props }: CardTitleProps) {
  return (
    <h3
      ref={ref}
      className={cn(
        'font-semibold leading-none tracking-tight text-[var(--text-primary)]',
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({ className, ref, ...props }: CardDescriptionProps) {
  return (
    <p ref={ref} className={cn('text-sm text-[var(--text-secondary)]', className)} {...props} />
  );
}

export function CardContent({ className, ref, ...props }: CardProps) {
  return <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />;
}

export function CardFooter({ className, ref, ...props }: CardProps) {
  return <div ref={ref} className={cn('flex items-center p-6 pt-0', className)} {...props} />;
}
