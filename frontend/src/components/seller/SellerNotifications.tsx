import {
  Bell as BellOutlined,
  Check as CheckOutlined,
  RefreshCw as ReloadOutlined,
  Flame as FlameOutlined,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { dashboardChrome } from '../dashboard/dashboardChrome';
import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../i18n/config';
import useSellerNotifications from './useSellerNotifications';

export default function SellerNotifications({
  userId,
  isOpen,
  onToggle,
}: {
  userId: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { t, i18n } = useTranslation('seller');
  const navigate = useNavigate();
  const state = useSellerNotifications(userId, isOpen);
  const busy = state.loading || Boolean(state.pending);

  const openNotification = (
    notificationId: string,
    targetUrl?: string | null,
    type?: string,
    title?: string,
    content?: string,
    auctionId?: string | null,
  ): void => {
    void state.markRead(notificationId);
    const sellerAuctionPath = targetUrl?.match(/^\/auction\/([^/?#]+)/);
    const resolvedUrl = sellerAuctionPath ? `/seller/auctions/${sellerAuctionPath[1]}` : targetUrl;
    const notificationText = `${title ?? ''} ${content ?? ''}`.toLocaleLowerCase('vi-VN');
    const isReviewNotification =
      type?.toUpperCase().includes('REVIEW') ||
      notificationText.includes('đánh giá') ||
      notificationText.includes('review');
    const isTrendingNotification =
      notificationText.includes('xu hướng') || notificationText.includes('trending');

    let destination = '/seller/auctions';
    if (resolvedUrl?.startsWith('/seller/')) {
      destination =
        isTrendingNotification && !resolvedUrl.includes('tab=')
          ? '/seller/products?tab=trending'
          : resolvedUrl;
    } else if (isTrendingNotification) {
      destination = '/seller/products?tab=trending';
    } else if (type?.toUpperCase().includes('DISPUTE')) {
      destination = '/seller/disputes';
    } else if (isReviewNotification) {
      destination = '/seller/reviews';
    } else if (auctionId) {
      destination = `/seller/auctions/${encodeURIComponent(auctionId)}`;
    }

    navigate(destination);
  };

  return (
    <>
      <button
        type="button"
        className={dashboardChrome.notificationButton}
        aria-label={
          state.unreadCount !== null
            ? t('notifications.bellAriaUnread', { count: state.unreadCount })
            : t('notifications.bellAria')
        }
        aria-expanded={isOpen}
        aria-controls="seller-notifications"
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
          id="seller-notifications"
          aria-label={t('notifications.panelTitle')}
          aria-busy={busy}
          className="absolute right-0 top-[calc(100%+16px)] z-[60] w-[360px] max-w-[calc(100vw-28px)] overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] p-4">
            <strong className="text-sm text-[var(--text-primary)]">
              {t('notifications.panelTitle')}
            </strong>
            <button
              type="button"
              aria-label={t('notifications.refreshAria')}
              onClick={state.refresh}
              disabled={busy}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded p-1 text-[var(--color-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50 sm:min-h-8 sm:min-w-8"
            >
              <ReloadOutlined />
            </button>
          </div>
          {state.error && (
            <div
              role="alert"
              className="m-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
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
                  className="text-[var(--color-primary)] hover:underline disabled:text-[var(--text-muted)] disabled:no-underline"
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
                    const itemText = `${item.title} ${item.content}`.toLowerCase();
                    const isTrendingItem =
                      itemText.includes('xu hướng') || itemText.includes('trending');

                    return (
                      <li
                        key={item.id}
                        className={`border-t border-[var(--border-default)] p-4 ${
                          item.isRead
                            ? 'bg-[var(--bg-surface)]'
                            : 'bg-blue-50/70 dark:bg-blue-950/30'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {!item.isRead && (
                            <span
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
                              aria-label={t('notifications.unreadDotAria')}
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-2">
                            {isTrendingItem ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300">
                                  <FlameOutlined
                                    size={10}
                                    className="fill-orange-500 text-orange-500"
                                  />{' '}
                                  {t('notifications.trendingBadge')}
                                </span>
                                <p className="break-words text-xs font-semibold text-[var(--text-primary)]">
                                  {item.title}
                                </p>
                              </div>
                            ) : (
                              <p className="break-words text-xs font-semibold text-[var(--text-primary)]">
                                {item.title}
                              </p>
                            )}
                            <p className="whitespace-pre-wrap break-words text-xs text-[var(--text-secondary)]">
                              {item.content}
                            </p>
                            <time
                              dateTime={item.createdAt}
                              className="block text-[10px] tabular-nums text-[var(--text-muted)]"
                            >
                              {new Date(item.createdAt).toLocaleString(
                                getIntlLocale(i18n.language),
                              )}
                            </time>
                            {(item.targetUrl ||
                              item.auctionId ||
                              item.type.toUpperCase().includes('DISPUTE') ||
                              item.type?.toUpperCase().includes('REVIEW') ||
                              isTrendingItem ||
                              `${item.title} ${item.content}`
                                .toLocaleLowerCase('vi-VN')
                                .includes('đánh giá') ||
                              `${item.title} ${item.content}`.toLowerCase().includes('review')) && (
                              <button
                                type="button"
                                onClick={() =>
                                  openNotification(
                                    item.id,
                                    item.targetUrl,
                                    item.type,
                                    item.title,
                                    item.content,
                                    item.auctionId,
                                  )
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                              >
                                {isTrendingItem && t('notifications.viewTrending')}
                                {!isTrendingItem &&
                                  item.type.toUpperCase().includes('DISPUTE') &&
                                  t('notifications.viewDispute')}
                                {!isTrendingItem &&
                                  !item.type.toUpperCase().includes('DISPUTE') &&
                                  t('notifications.openContent')}
                              </button>
                            )}
                            {!item.isRead && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void state.markRead(item.id)}
                                className="inline-flex items-center gap-1 text-xs text-[var(--color-primary)] hover:underline disabled:opacity-50"
                              >
                                <CheckOutlined /> {t('notifications.markRead')}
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
                    className="min-h-11 px-2 text-[var(--color-primary)] disabled:text-[var(--text-muted)] sm:min-h-8"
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
                    className="min-h-11 px-2 text-[var(--color-primary)] disabled:text-[var(--text-muted)] sm:min-h-8"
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
