import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';
import ChatAvatar from '../../components/chat/ChatAvatar';
import { formatShortCode } from '@/lib/formatters';
import { Gavel, Inbox, Search, ShieldCheck, Truck, X } from 'lucide-react';
import type { SupportTicket, TicketStatus } from './StaffTicketConversationView';

export interface StaffTicketQueueSidebarProps {
  tickets: SupportTicket[] | null;
  visibleTickets: SupportTicket[];
  activeTicketId: string | null;
  onSelectTicket: (id: string) => void;
  activeFilter: 'all' | TicketStatus;
  onFilterChange: (filter: 'all' | TicketStatus) => void;
  searchText: string;
  onSearchChange: (text: string) => void;
  chattingCount: number;
  waitingCount: number;
}

export default function StaffTicketQueueSidebar({
  tickets,
  visibleTickets,
  activeTicketId,
  onSelectTicket,
  activeFilter,
  onFilterChange,
  searchText,
  onSearchChange,
  chattingCount,
  waitingCount,
}: StaffTicketQueueSidebarProps): JSX.Element {
  const { t } = useTranslation('staff');
  const formatQueueRole = (role: string): string => {
    if (role === 'SELLER') return t('inbox.queue.roles.SELLER');
    if (role === 'BUYER') return t('inbox.queue.roles.BUYER');
    if (role === 'SELLER VERIFIED') return t('inbox.queue.roles.SELLER_VERIFIED');
    if (role === 'VIP GOLD') return t('inbox.queue.roles.VIP_GOLD');
    return role;
  };
  const resolvedCount = tickets?.filter((t) => t.status === 'resolved').length ?? 0;

  return (
    <div className="support-queue-panel flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xs">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-default)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
            <Inbox size={15} aria-hidden="true" />
          </div>
          <h2 className="m-0 text-[13px] font-bold text-[var(--text-primary)]">
            {t('inbox.queue.title')}
          </h2>
        </div>
        <span className="inline-flex items-center rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--text-secondary)]">
          {tickets === null ? '–' : t('inbox.queue.ticketCount', { count: tickets.length })}
        </span>
      </div>

      {/* Filter Segmented Control */}
      <div className="px-3 pt-2 pb-1.5">
        <div
          className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1"
          role="group"
          aria-label={t('inbox.queue.filterAria')}
        >
          <button
            type="button"
            className={`min-h-11 flex-1 cursor-pointer rounded-md px-1 py-1 text-center text-[10.5px] font-medium tabular-nums transition-all sm:min-h-8 ${
              activeFilter === 'all'
                ? 'bg-[var(--bg-surface)] font-semibold text-[var(--color-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            onClick={() => onFilterChange('all')}
          >
            {t('inbox.queue.all')}
            {tickets !== null && ` (${tickets.length})`}
          </button>
          <button
            type="button"
            className={`min-h-11 flex-1 cursor-pointer rounded-md px-1 py-1 text-center text-[10.5px] font-medium tabular-nums transition-all sm:min-h-8 ${
              activeFilter === 'chatting'
                ? 'bg-[var(--bg-surface)] font-semibold text-[var(--color-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            onClick={() => onFilterChange('chatting')}
          >
            {t('inbox.queue.chatting')}
            {tickets !== null && ` (${chattingCount})`}
          </button>
          <button
            type="button"
            className={`min-h-11 flex-1 cursor-pointer rounded-md px-1 py-1 text-center text-[10.5px] font-medium tabular-nums transition-all sm:min-h-8 ${
              activeFilter === 'waiting'
                ? 'bg-[var(--bg-surface)] font-semibold text-amber-600 shadow-xs dark:text-amber-300'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            onClick={() => onFilterChange('waiting')}
          >
            {t('inbox.queue.waiting')}
            {tickets !== null && ` (${waitingCount})`}
          </button>
          <button
            type="button"
            className={`min-h-11 flex-1 cursor-pointer rounded-md px-1 py-1 text-center text-[10.5px] font-medium tabular-nums transition-all sm:min-h-8 ${
              activeFilter === 'resolved'
                ? 'bg-[var(--bg-surface)] font-semibold text-emerald-600 shadow-xs dark:text-emerald-300'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            onClick={() => onFilterChange('resolved')}
          >
            {t('inbox.queue.resolved')}
            {tickets !== null && ` (${resolvedCount})`}
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="px-3 pb-2 pt-0.5">
        <div className="relative flex items-center">
          <Search
            size={13}
            className="pointer-events-none absolute left-2.5 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            value={searchText}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label={t('inbox.queue.searchAria')}
            placeholder={t('inbox.queue.searchPlaceholder')}
            className="min-h-11 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)]/70 py-1.5 pl-8 pr-8 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all focus:border-[var(--color-primary)] focus:bg-[var(--bg-surface)] focus:ring-2 focus:ring-[var(--color-primary)]/15 sm:min-h-9"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-1.5 inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] sm:min-h-7 sm:min-w-7"
              aria-label={t('inbox.queue.clearSearchAria')}
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Ticket List */}
      <div className="custom-scrollbar flex-1 min-h-0 overflow-y-auto px-2 py-1 space-y-1.5">
        {visibleTickets.length ? (
          visibleTickets.map((ticket) => {
            const isSelected = activeTicketId === ticket.id;
            return (
              <button
                key={ticket.id}
                type="button"
                aria-pressed={isSelected}
                className={`support-queue-item group relative block w-full rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'is-selected border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 shadow-xs'
                    : 'border-transparent bg-[var(--bg-surface)] hover:border-[var(--border-default)] hover:bg-[var(--bg-elevated)]/70'
                }`}
                onClick={() => onSelectTicket(ticket.id)}
              >
                {/* Active Indicator Bar */}
                {isSelected && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-md bg-[var(--color-primary)]" />
                )}

                {/* Top Row: Avatar + Name + Role + Time */}
                <div className="flex items-center gap-2">
                  <div className="relative shrink-0">
                    <ChatAvatar src={ticket.avatarUrl} name={ticket.customer} size={34} />
                    {ticket.status === 'chatting' && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-surface)] bg-[var(--color-primary)]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <b className="truncate text-[12px] font-semibold text-[var(--text-primary)]">
                        {ticket.customer}
                      </b>
                      <small className="shrink-0 text-[10px] font-medium tabular-nums text-[var(--text-muted)]">
                        {ticket.time}
                      </small>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono text-[9.5px] tabular-nums text-[var(--text-muted)]">
                        {formatShortCode(ticket.id, 'TKT')}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.2 text-[8.5px] font-bold ${
                          ticket.role === 'VIP GOLD'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : ticket.role === 'SELLER VERIFIED' || ticket.role === 'SELLER'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {formatQueueRole(ticket.role)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Message Preview */}
                <p className="mt-1.5 line-clamp-1 text-[11px] font-normal text-[var(--text-secondary)]">
                  {ticket.preview || t('inbox.queue.noMessagesYet')}
                </p>

                {/* Bottom Row: Category + Status */}
                <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-medium text-[var(--text-secondary)]">
                    {ticket.category === 'Auction 3D' ? (
                      <>
                        <Gavel
                          size={11}
                          className="text-purple-600 dark:text-purple-400"
                          aria-hidden="true"
                        />{' '}
                        {t('inbox.queue.catAuction')}
                      </>
                    ) : ticket.category === 'Shipping' ? (
                      <>
                        <Truck
                          size={11}
                          className="text-sky-600 dark:text-sky-400"
                          aria-hidden="true"
                        />{' '}
                        {t('inbox.queue.catShipping')}
                      </>
                    ) : (
                      <>
                        <ShieldCheck
                          size={11}
                          className="text-[var(--color-primary)]"
                          aria-hidden="true"
                        />{' '}
                        {ticket.category === 'General'
                          ? t('inbox.queue.catGeneral')
                          : t('inbox.queue.catEscrow')}
                      </>
                    )}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 text-[9.5px] font-semibold ${
                      ticket.status === 'chatting'
                        ? 'text-[var(--color-primary)]'
                        : ticket.status === 'resolved'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {ticket.status === 'chatting'
                      ? t('inbox.queue.statusChatting')
                      : ticket.status === 'resolved'
                        ? t('inbox.queue.statusResolved')
                        : t('inbox.queue.statusWaiting')}
                  </span>
                </div>
              </button>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center text-[var(--text-muted)]">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)]">
              <Inbox size={20} aria-hidden="true" />
            </div>
            <p className="text-[12px] font-semibold text-[var(--text-primary)]">
              {tickets === null ? t('inbox.queue.loadingTitle') : t('inbox.queue.emptyTitle')}
            </p>
            <span className="text-[10px] text-[var(--text-muted)]">
              {tickets === null ? t('inbox.queue.loadingDesc') : t('inbox.queue.emptyDesc')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
