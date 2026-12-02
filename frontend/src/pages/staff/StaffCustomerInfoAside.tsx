import { useState, type JSX } from 'react';
import { useTranslation } from 'react-i18next';
import ChatAvatar from '../../components/chat/ChatAvatar';
import { formatShortCode } from '@/lib/formatters';
import { Copy, Check, ShieldCheck, Clock, Tag, UserCheck, AlertCircle } from 'lucide-react';
import type { SupportTicket } from './StaffTicketConversationView';

export interface StaffCustomerInfoAsideProps {
  activeTicket: SupportTicket | undefined;
}

export default function StaffCustomerInfoAside({
  activeTicket,
}: StaffCustomerInfoAsideProps): JSX.Element {
  const { t } = useTranslation('staff');
  const formatCustomerRole = (role: string): string => {
    if (role === 'SELLER') return t('inbox.queue.roles.SELLER');
    if (role === 'BUYER') return t('inbox.queue.roles.BUYER');
    if (role === 'SELLER VERIFIED') return t('inbox.queue.roles.SELLER_VERIFIED');
    if (role === 'VIP GOLD') return t('inbox.queue.roles.VIP_GOLD');
    return role;
  };
  const [copiedId, setCopiedId] = useState(false);

  function copyCustomerId() {
    if (!activeTicket?.customerId) return;
    void navigator.clipboard.writeText(activeTicket.customerId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  }

  return (
    <aside className="support-customer-aside custom-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto">
      {activeTicket ? (
        <>
          {/* Card 1: Customer Profile (100% Real Data from Active Ticket) */}
          <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 shadow-xs">
            <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-default)] pb-2.5">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                <UserCheck size={13} className="text-[var(--color-primary)]" aria-hidden="true" />{' '}
                {t('inbox.aside.profileTitle')}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                  activeTicket.role === 'VIP GOLD'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : activeTicket.role === 'SELLER VERIFIED' || activeTicket.role === 'SELLER'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {formatCustomerRole(activeTicket.role)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <ChatAvatar src={activeTicket.avatarUrl} name={activeTicket.customer} size={42} />
              <div className="min-w-0 flex-1">
                <b className="block truncate text-[13px] font-bold text-[var(--text-primary)]">
                  {activeTicket.customer}
                </b>
                <div className="mt-1 flex items-center gap-1">
                  <span className="truncate font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                    ID:{' '}
                    {activeTicket.customerId
                      ? formatShortCode(activeTicket.customerId, 'USR')
                      : t('inbox.aside.idEmpty')}
                  </span>
                  {activeTicket.customerId && (
                    <button
                      type="button"
                      onClick={copyCustomerId}
                      title={copiedId ? t('inbox.aside.copiedIdAria') : t('inbox.aside.copyIdAria')}
                      aria-label={
                        copiedId ? t('inbox.aside.copiedIdAria') : t('inbox.aside.copyIdAria')
                      }
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {copiedId ? (
                        <Check
                          size={11}
                          className="text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy size={11} aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Ticket Context & Related Data (100% Real Data from Active Ticket) */}
          <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 shadow-xs">
            <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-default)] pb-2.5">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                <Tag size={13} className="text-[var(--color-primary)]" aria-hidden="true" />{' '}
                {t('inbox.aside.relatedTitle')}
              </span>
            </div>

            <div className="space-y-2 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">{t('inbox.aside.categoryLabel')}</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {activeTicket.category === 'Shipping'
                    ? t('inbox.aside.catShipping')
                    : activeTicket.category === 'Escrow'
                      ? t('inbox.aside.catEscrow')
                      : activeTicket.category === 'Auction 3D'
                        ? t('inbox.aside.catAuction')
                        : t('inbox.aside.catGeneral')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">{t('inbox.aside.subjectLabel')}</span>
                <span
                  className="max-w-[140px] truncate font-semibold text-[var(--text-primary)]"
                  title={activeTicket.subject}
                >
                  {activeTicket.subject || t('inbox.aside.defaultSubject')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">{t('inbox.aside.statusLabel')}</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    activeTicket.status === 'waiting'
                      ? 'text-amber-600 dark:text-amber-400'
                      : activeTicket.status === 'resolved'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-[var(--color-primary)]'
                  }`}
                >
                  {activeTicket.status === 'waiting'
                    ? t('inbox.aside.statusWaiting')
                    : activeTicket.status === 'resolved'
                      ? t('inbox.aside.statusResolved')
                      : t('inbox.aside.statusChatting')}
                </span>
              </div>

              {typeof activeTicket.waitingTimeSeconds === 'number' && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">{t('inbox.aside.waitTimeLabel')}</span>
                  <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                    <Clock size={11} aria-hidden="true" />{' '}
                    {t('inbox.aside.waitMinutes', {
                      minutes: Math.floor(activeTicket.waitingTimeSeconds / 60),
                    })}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Card 3: Support Guidelines / Tips for Staff */}
          <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/70 to-indigo-50/40 p-3.5 shadow-xs dark:border-blue-900/50 dark:from-blue-950/35 dark:to-indigo-950/25">
            <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-bold text-blue-900 dark:text-blue-200">
              <ShieldCheck size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
              {t('inbox.aside.tipsTitle')}
            </div>
            <ul className="space-y-1.5 text-[10.5px] text-[var(--text-secondary)]">
              <li className="flex items-start gap-2">
                <span
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
                  aria-hidden="true"
                />
                <span>{t('inbox.aside.tip1')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
                  aria-hidden="true"
                />
                <span>{t('inbox.aside.tip2')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
                  aria-hidden="true"
                />
                <span>{t('inbox.aside.tip3')}</span>
              </li>
            </ul>
          </section>
        </>
      ) : (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 text-center shadow-xs">
          <AlertCircle size={28} className="mb-2 text-[var(--text-muted)]" aria-hidden="true" />
          <p className="text-[11px] font-medium text-[var(--text-secondary)]">
            {t('inbox.aside.emptyHint')}
          </p>
        </section>
      )}
    </aside>
  );
}
