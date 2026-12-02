import type { HomeBenefitProps } from './home.types';

export function HomeBenefit({ icon, title }: HomeBenefitProps) {
  return (
    <div className="flex min-h-[80px] items-center justify-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 text-center shadow-sm">
      <div className="text-orange-600 dark:text-orange-400">{icon}</div>
      <span className="text-xs font-bold text-[var(--text-primary)]">{title}</span>
    </div>
  );
}
