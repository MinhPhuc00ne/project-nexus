import { getIntlLocale } from '../../../i18n/config';
import useAdminNotifications from './useAdminNotifications';
import {
  Bell as BellOutlined,
  Check as CheckOutlined,
  RefreshCw as ReloadOutlined,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { dashboardChrome } from '../../dashboard/dashboardChrome';
import { Link } from 'react-router-dom';
import { resolveAdminNotificationTarget } from './adminNotificationNavigation';

export default function AdminNotifications({
  userId,
  isOpen,
  onToggle,
}: {
  userId: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { t, i18n } = useTranslation('admin');
  const locale = getIntlLocale(i18n.language);
  const state = useAdminNotifications(userId, isOpen);
  const busy = state.loading || Boolean(state.pending);
  return (
    <>
      <button
        type="button"
        className={dashboardChrome.notificationButton}
        aria-label={
          state.unreadCount !== null
            ? t('notifications.bellUnreadAria', { count: state.unreadCount })
            : t('notifications.bellAria')
        }
        aria-expanded={isOpen}
        aria-controls="admin-notifications"
        onClick={onToggle}
      >
        <BellOutlined className="text-[19px]" aria-hidden="true" />
        {state.unreadCount !== null && state.unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-[var(--color-primary)] px-1 text-center text-[9px] leading-4 tabular-nums text-white">
            {state.unreadCount > 99 ? '99+' : state.unreadCount}
          </span>
        )}
      </button>
      {isOpen && (
        <section
          id="admin-notifications"
          aria-label={t('notifications.panelAria')}
          aria-busy={busy}
          className="absolute right-0 top-[calc(100%+16px)] z-[60] w-[360px] max-w-[calc(100vw-28px)] overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] p-4">
            <strong className="text-sm text-[var(--text-primary)]">
              {t('notifications.title')}
            </strong>
            <button
              type="button"
              aria-label={t('notifications.refreshAria')}
              onClick={state.refresh}
              disabled={busy}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1 text-[var(--color-primary)] transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50 sm:min-h-8 sm:min-w-8"
            >
              <ReloadOutlined size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="border-b border-[var(--border-default)] px-4 py-3 text-xs leading-6 text-[var(--text-muted)]">
            {state.connected
              ? t('notifications.connectedHint')
              : t('notifications.disconnectedHint')}
          </p>
          {state.error && (
            <div
              role="alert"
              className="m-3 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300"
            >
              <p>{state.error}</p>
              <button
                type="button"
                onClick={state.refresh}
                disabled={busy}
                className="mt-2 font-semibold underline"
              >
                {t('notifications.retry')}
              </button>
            </div>
          )}
          {state.loading && (
            <p role="status" className="p-5 text-center text-xs text-[var(--text-muted)]">
              {t('notifications.loading')}
            </p>
          )}
          {!state.loading && state.data && (
            <>
              <div className="flex items-center justify-between gap-2 px-4 py-3 text-xs tabular-nums text-[var(--text-muted)]">
                <span>{t('notifications.totalCount', { count: state.data.total })}</span>
                <button
                  type="button"
                  onClick={() => void state.markRead()}
                  disabled={busy || !state.unreadCount}
                  className="min-h-11 text-[var(--color-primary)] hover:underline disabled:text-[var(--text-muted)] disabled:no-underline sm:min-h-8"
                >
                  {t('notifications.markAllRead')}
                </button>
              </div>
              {state.data.items.length === 0 ? (
                <p className="p-5 text-center text-xs text-[var(--text-muted)]">
                  {t('notifications.empty')}
                </p>
              ) : (
                <ul className="m-0 max-h-[360px] list-none overflow-y-auto p-0">
                  {state.data.items.map((item) => {
                    const target = resolveAdminNotificationTarget(item);
                    return (
                      <li
                        key={item.id}
                        className={`border-t border-[var(--border-default)] p-4 ${
                          item.isRead ? 'bg-[var(--bg-surface)]' : 'bg-[var(--color-primary)]/8'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {!item.isRead && (
                            <span
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
                              aria-label={t('management.unread')}
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-2">
                            <p className="break-words text-xs font-semibold text-[var(--text-primary)]">
                              {item.title}
                            </p>
                            <p className="whitespace-pre-wrap break-words text-xs text-[var(--text-secondary)]">
                              {item.content}
                            </p>
                            <time
                              dateTime={item.createdAt}
                              className="block text-[10px] tabular-nums text-[var(--text-muted)]"
                            >
                              {new Date(item.createdAt).toLocaleString(locale)}
                            </time>
                            {target && (
                              <Link
                                to={target}
                                onClick={() => {
                                  if (!item.isRead) void state.markRead(item.id);
                                  onToggle();
                                }}
                                className="block text-xs font-medium text-[var(--color-primary)] hover:underline"
                              >
                                {t('management.viewDetails')}
                              </Link>
                            )}
                            {!item.isRead && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void state.markRead(item.id)}
                                className="inline-flex min-h-11 items-center gap-1 text-xs text-[var(--color-primary)] hover:underline disabled:opacity-50 sm:min-h-8"
                              >
                                <CheckOutlined size={14} aria-hidden="true" />{' '}
                                {t('management.markRead')}
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {state.data.totalPages > 1 && (
                <nav
                  aria-label={t('notifications.paginationAria')}
                  className="flex items-center justify-between border-t border-[var(--border-default)] p-3 text-xs tabular-nums"
                >
                  <button
                    type="button"
                    disabled={busy || state.page <= 1}
                    onClick={() => state.changePage(state.page - 1)}
                    className="min-h-11 text-[var(--color-primary)] disabled:text-[var(--text-muted)] sm:min-h-8"
                  >
                    {t('notifications.prev')}
                  </button>
                  <span className="text-[var(--text-secondary)]">
                    {state.page} / {state.data.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={busy || state.page >= state.data.totalPages}
                    onClick={() => state.changePage(state.page + 1)}
                    className="min-h-11 text-[var(--color-primary)] disabled:text-[var(--text-muted)] sm:min-h-8"
                  >
                    {t('notifications.next')}
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
