import * as React from 'react';
import { cn } from '@/lib/utils';

export type SkeletonVariant = 'text' | 'circular' | 'rectangular' | 'card';

export interface SkeletonProps extends React.ComponentProps<'div'> {
  variant?: SkeletonVariant;
  lines?: number;
}

const VARIANT_CLASSES: Record<SkeletonVariant, string> = {
  text: 'h-4 w-full rounded-md',
  circular: 'size-10 rounded-full',
  rectangular: 'h-24 w-full rounded-lg',
  card: 'h-40 w-full rounded-xl',
};

const BASE_SKELETON_CLASSES = 'animate-pulse bg-[var(--bg-muted)] motion-reduce:animate-none';

export function Skeleton({
  className,
  variant = 'rectangular',
  lines = 1,
  ref,
  ...props
}: SkeletonProps) {
  if (lines > 1) {
    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={cn('flex flex-col space-y-2', className)}
        {...props}
      >
        {Array.from({ length: lines }, (_, index) => (
          <div
            key={index}
            className={cn(
              BASE_SKELETON_CLASSES,
              VARIANT_CLASSES[variant],
              index === lines - 1 && 'w-3/4',
            )}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(BASE_SKELETON_CLASSES, VARIANT_CLASSES[variant], className)}
      {...props}
    />
  );
}
