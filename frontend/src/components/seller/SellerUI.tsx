import { cn } from '../../lib/utils';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ChevronRight as RightOutlined,
  Database as DatabaseOutlined,
  Inbox as InboxOutlined,
  ShieldCheck as SafetyCertificateOutlined,
} from 'lucide-react';
export function SellerButton({
  children,
  secondary = false,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { secondary?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-[7px] rounded-[7px] border border-solid px-3.5 py-2 text-[11px]! font-[550] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9',
        secondary
          ? 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--color-primary)]'
          : 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white hover:border-[var(--color-primary-hover)] hover:bg-[var(--color-primary-hover)] hover:shadow-xs',
        className,
      )}
      data-seller="button button-secondary"
      {...props}
    >
      {children}
    </button>
  );
}
export function SellerLink({
  to,
  children,
  secondary = false,
}: {
  to: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-[7px] rounded-[7px] border border-solid px-3.5 py-2 text-[11px]! font-[550] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9',
        secondary
          ? 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--color-primary)]'
          : 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white hover:border-[var(--color-primary-hover)] hover:bg-[var(--color-primary-hover)] hover:shadow-xs',
      )}
      data-seller="button button-secondary"
      to={to}
    >
      {children}
    </Link>
  );
}
export function Badge({
  children,
  tone = 'blue',
}: {
  children: ReactNode;
  tone?: 'blue' | 'green' | 'amber' | 'gray' | 'red';
}) {
  const colors = {
    blue: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/50 dark:text-blue-300',
    green:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300',
    amber:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
    gray: 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
    red: 'border-red-200 bg-red-50 text-red-700 dark:border-red-800/70 dark:bg-red-950/50 dark:text-red-300',
  };
  return (
    <span
      className={cn(
        `inline-flex w-fit items-center gap-1 rounded-[5px] border border-solid px-[7px] py-[3px] text-[9px] font-[550] leading-[1.4] tabular-nums ${colors[tone]}`,
      )}
      data-seller="badge"
    >
      {children}
    </span>
  );
}
export function Panel({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        `min-w-0 rounded-[12px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5.5 text-[var(--text-primary)] [&>[data-seller~=text-button]]:mt-4.5 [&>[data-seller~=button]]:mt-4.5 min-[1600px]:p-[25px] max-[1050px]:p-4.5 max-[540px]:p-[17px] ${className}`,
      )}
      data-seller="panel"
    >
      <div
        className="mb-5 flex items-start justify-between gap-[15px] [&_h2]:m-0 [&_h2]:text-[13px] [&_h2]:font-[650] [&_h2]:tracking-[-0.15px] [&_h2]:text-[var(--text-primary)] [&_p]:[margin:3px_0_0] [&_p]:text-[10px] [&_p]:leading-[1.65] [&_p]:text-[var(--text-muted)] [&>svg]:shrink-0 [&>svg]:text-[var(--text-muted)]! max-[760px]:gap-2.5 max-[540px]:[&_h2]:text-[12px] max-[540px]:[&_p]:text-[9px] max-[540px]:[&>[data-seller~=text-button]]:shrink-0 max-[540px]:[&>[data-seller~=text-button]]:text-[9px]"
        data-seller="panel-heading"
      >
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  const { t } = useTranslation('seller');
  return (
    <header className="space-y-3">
      <nav
        className="flex flex-wrap items-center gap-2 text-[10px] text-[var(--text-muted)] [&>a]:text-[var(--text-muted)] [&>a:hover]:text-[var(--color-primary)] [&>span]:text-[var(--text-secondary)]"
        data-seller="breadcrumb"
        aria-label={t('ui.breadcrumbAria')}
      >
        <Link to="/seller">{t('ui.sellerCenter')}</Link>
        <RightOutlined className="text-[13px]" aria-hidden="true" />
        <span>{title}</span>
      </nav>
      <div
        className="flex items-center justify-between gap-5 [&_h1]:[margin:0_0_6px] [&_h1]:text-[23px] [&_h1]:leading-[1.4] [&_h1]:font-bold [&_h1]:tracking-[-0.75px] [&_h1]:text-[var(--text-primary)] [&_p]:m-0 [&_p]:text-[11px] [&_p]:leading-[1.8] [&_p]:text-[var(--text-muted)] max-[1050px]:flex-col max-[1050px]:items-start max-[1050px]:gap-[13px] max-[1050px]:[&_h1]:text-[22px] max-[760px]:[&_h1]:text-[22px] max-[540px]:[&_h1]:text-[21px]"
        data-seller="page-heading"
      >
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-[9px]" data-seller="actions">
          {actions}
        </div>
      </div>
    </header>
  );
}
/**
 * Says where a panel's figures come from.
 */
export function ModuleNotice({ label }: { label: string }) {
  const { t } = useTranslation('seller');
  return (
    <div
      className="mx-0 my-[-6px] flex items-center gap-2 px-0.5 py-0 text-[10px] text-[var(--text-muted)] [&>svg]:shrink-0 [&>svg]:text-[var(--text-muted)]! max-[540px]:flex-wrap max-[540px]:items-start max-[540px]:gap-1.5 max-[540px]:text-[9px] max-[540px]:[&>span]:flex-1"
      data-seller="module-notice"
    >
      <DatabaseOutlined className="text-[16px]" aria-hidden="true" />
      <span>{t('ui.liveData', { label })}</span>
    </div>
  );
}
export function EmptyState({
  title,
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  const { t } = useTranslation('seller');
  return (
    <div
      className="flex min-h-[195px] flex-col items-center justify-center gap-2 px-4 py-[25px] text-center [&_h3]:m-0 [&_h3]:text-[12px] [&_h3]:font-semibold [&_h3]:text-[var(--text-primary)] [&_p]:[margin:0_0_8px] [&_p]:max-w-[310px] [&_p]:text-[10px] [&_p]:leading-[1.8] [&_p]:text-[var(--text-muted)]"
      data-seller="empty"
    >
      <div
        className="mb-[5px] grid h-[59px] w-[59px] place-items-center rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--color-primary)]"
        data-seller="empty-icon"
      >
        <InboxOutlined className="text-[28px]" aria-hidden="true" />
      </div>
      <h3>{title || t('ui.emptyTitle')}</h3>
      <p>{description || t('ui.emptyDesc')}</p>
      {action}
    </div>
  );
}
export function StatCard({
  label,
  value,
  detail,
  icon,
  note,
}: {
  label: string;
  value: ReactNode;
  detail: ReactNode;
  icon: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div
      className="min-w-0 rounded-[11px] border border-[var(--border-default)] bg-[var(--bg-surface)] [padding:19px_18px_0] [&:nth-child(2)_[data-seller~=stat-top]_i]:bg-cyan-50 [&:nth-child(2)_[data-seller~=stat-top]_i]:text-cyan-700 dark:[&:nth-child(2)_[data-seller~=stat-top]_i]:bg-cyan-950/50 dark:[&:nth-child(2)_[data-seller~=stat-top]_i]:text-cyan-300 [&:nth-child(3)_[data-seller~=stat-top]_i]:bg-amber-50 [&:nth-child(3)_[data-seller~=stat-top]_i]:text-amber-700 dark:[&:nth-child(3)_[data-seller~=stat-top]_i]:bg-amber-950/50 dark:[&:nth-child(3)_[data-seller~=stat-top]_i]:text-amber-300 [&:nth-child(4)_[data-seller~=stat-top]_i]:bg-violet-50 [&:nth-child(4)_[data-seller~=stat-top]_i]:text-violet-700 dark:[&:nth-child(4)_[data-seller~=stat-top]_i]:bg-violet-950/50 dark:[&:nth-child(4)_[data-seller~=stat-top]_i]:text-violet-300 [&>strong]:mt-4 [&>strong]:block [&>strong]:text-[23px] [&>strong]:leading-[1.3] [&>strong]:font-bold [&>strong]:tracking-[-0.7px] [&>strong]:tabular-nums [&>strong]:text-[var(--text-primary)] [&>strong]:[overflow-wrap:anywhere] min-[1600px]:[&>strong]:text-[28px] max-[1250px]:[padding:15px_13px_0] max-[1250px]:[&>strong]:text-[20px] max-[760px]:[&>strong]:text-[23px] max-[540px]:[padding:13px_12px_0] max-[540px]:[&>strong]:mt-[11px] max-[540px]:[&>strong]:text-[21px]"
      data-seller="stat"
    >
      <div
        className="flex min-h-8.5 items-center justify-between gap-1.5 text-[11px] text-[var(--text-secondary)] [&_i]:grid [&_i]:h-8 [&_i]:w-8 [&_i]:shrink-0 [&_i]:place-items-center [&_i]:rounded-[8px] [&_i]:bg-blue-50 [&_i]:text-[var(--color-primary)] dark:[&_i]:bg-blue-950/50 max-[540px]:text-[10px] max-[540px]:[&_i]:h-[27px] max-[540px]:[&_i]:w-[27px] max-[540px]:[&_i]:rounded-[7px] max-[540px]:[&_i>svg]:w-[17px]"
        data-seller="stat-top"
      >
        <span>{label}</span>
        <i>{icon}</i>
      </div>
      <strong>{value}</strong>
      <div
        className="[margin:7px_0_17px] min-h-4 text-[10px] tabular-nums text-[var(--text-muted)] [&>span]:flex [&>span]:items-center [&>span]:gap-[5px] max-[540px]:mb-3 max-[540px]:text-[9px]"
        data-seller="stat-detail"
      >
        {detail}
      </div>
      {note && (
        <div
          className="min-h-9.5 border-t border-[var(--border-default)] px-0 py-[11px] text-[9px] text-[var(--text-muted)] [&_a]:flex [&_a]:items-center [&_a]:justify-between [&_a]:text-[var(--text-secondary)] [&_a:hover]:text-[var(--color-primary)] max-[540px]:px-0 max-[540px]:py-[9px] max-[540px]:text-[8px]"
          data-seller="stat-note"
        >
          {note}
        </div>
      )}
    </div>
  );
}
export function PolicyCards() {
  const { t } = useTranslation('seller');
  return (
    <div
      className="grid [grid-template-columns:repeat(3,_minmax(0,_1fr))] gap-4.5 max-[1050px]:gap-3 max-[540px]:[grid-template-columns:1fr]"
      data-seller="policy-grid"
    >
      {[
        [t('ui.policies.escrowTitle'), t('ui.policies.escrowBody')],
        [t('ui.policies.packagingTitle'), t('ui.policies.packagingBody')],
        [t('ui.policies.reputationTitle'), t('ui.policies.reputationBody')],
      ].map(([title, body]) => (
        <div
          className="rounded-[11px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-[21px] [&>svg]:mb-3 [&>svg]:text-[var(--color-primary)]! [&_h3]:mb-[9px] [&_h3]:text-[12px] [&_h3]:font-semibold [&_h3]:text-[var(--text-primary)] [&_p]:m-0 [&_p]:text-[11px] [&_p]:leading-[1.9] [&_p]:text-[var(--text-secondary)] max-[1050px]:p-[17px] max-[760px]:[&_h3]:text-[11px] max-[760px]:[&_p]:text-[10px] max-[540px]:grid max-[540px]:[grid-template-columns:24px_1fr] max-[540px]:gap-x-3 max-[540px]:p-4.5 max-[540px]:[&>svg]:[grid-row:1/3] max-[540px]:[&>svg]:m-0 max-[540px]:[&_h3]:[margin:0_0_7px] max-[540px]:[&_h3]:text-[12px] max-[540px]:[&_p]:text-[10px]"
          data-seller="policy"
          key={title}
        >
          <SafetyCertificateOutlined className="text-[21px]" aria-hidden="true" />
          <h3>{title}</h3>
          <p>{body}</p>
        </div>
      ))}
    </div>
  );
}
export function exportCsv(filename: string, rows: (string | number)[][]) {
  const escape = (value: string | number) =>
    `"${String(value)
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replace(/"/g, '""')}"`;
  const blob = new Blob(['\uFEFF' + rows.map((row) => row.map(escape).join(',')).join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
