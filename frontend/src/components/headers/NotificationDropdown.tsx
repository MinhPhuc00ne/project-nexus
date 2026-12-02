import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../i18n/config';
import {
  Bell,
  CheckCheck,
  Settings,
  ArrowRight,
  Clock,
  Sparkles,
  ShoppingBag,
  Gavel,
  ShieldAlert,
} from 'lucide-react';
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '@/features/notifications/services/notifications';
import { getStoredToken, getStoredUser } from '@/features/auth/services/auth';
import { createNotificationConnection } from '@/features/notifications/services/notificationSocket';
import { getBuyerOrdersApi } from '@/features/orders/services/orders';
import type { UserNotification } from '@/features/notifications/types/notification.types';
import NotificationPreferencesModal from '../notifications/NotificationPreferencesModal';
import { Badge, Button, EmptyState, Skeleton } from '../ui';
import { ROUTES } from '../../routes/paths';
import {
  getNotificationOrderReference,
  resolveNotificationTargetUrl,
} from '../../utils/notificationNavigation';

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose?: () => void;
  onCountChange?: (count: number) => void;
}

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  isOpen,
  onClose,
  onCountChange,
}) => {
  const { t, i18n } = useTranslation('common');
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [showPrefsModal, setShowPrefsModal] = useState(false);
  const token = getStoredToken();
  const onCountChangeRef = useRef(onCountChange);

  useEffect(() => {
    onCountChangeRef.current = onCountChange;
  }, [onCountChange]);

  const loadNotifications = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await getNotifications({ page: 1, limit: 10 });
      if (res && Array.isArray(res.items)) {
        setNotifications(res.items);
        if (onCountChange && typeof res.unreadCount === 'number') {
          onCountChange(res.unreadCount);
        }
      }
    } catch (err) {
      console.warn('Failed to load notifications dropdown:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && token) {
      void loadNotifications();
    }
  }, [isOpen, token]);

  useEffect(() => {
    const userId = getStoredUser()?.id;
    if (!token || !userId) return;

    const connection = createNotificationConnection();
    const appliesToCurrentUser = (eventUserId: string) => eventUserId === userId;

    connection.socket.on('notification:connected', (event) => {
      if (appliesToCurrentUser(event.userId)) onCountChangeRef.current?.(event.unreadCount);
    });
    connection.socket.on('notification:unread_count', (event) => {
      if (appliesToCurrentUser(event.userId)) onCountChangeRef.current?.(event.unreadCount);
    });
    connection.socket.on('notification:new', (notification) => {
      if (!appliesToCurrentUser(notification.userId)) return;
      setNotifications((current) =>
        [notification, ...current.filter((item) => item.id !== notification.id)].slice(0, 10),
      );
      if (typeof notification.unreadCount === 'number') {
        onCountChangeRef.current?.(notification.unreadCount);
      }
    });
    connection.connect();
    return () => connection.disconnect();
  }, [token]);

  if (!isOpen) return null;

  const handleMarkOne = async (item: UserNotification) => {
    if (item.isRead) return;
    try {
      await markNotificationRead(item.id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n,
        ),
      );
      if (onCountChange) {
        onCountChange(
          Math.max(0, notifications.filter((n) => !n.isRead && n.id !== item.id).length),
        );
      }
    } catch (err) {
      console.warn('Failed to mark read:', err);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      if (onCountChange) onCountChange(0);
    } catch (err) {
      console.warn('Failed to mark all read:', err);
    }
  };

  const handleNotificationClick = async (item: UserNotification) => {
    void handleMarkOne(item);
    let buyerOrders: Awaited<ReturnType<typeof getBuyerOrdersApi>> | undefined;
    if (getNotificationOrderReference(item)) {
      try {
        buyerOrders = await getBuyerOrdersApi();
      } catch (error) {
        console.warn('Unable to resolve abbreviated order reference:', error);
      }
    }
    const destination = resolveNotificationTargetUrl(item, buyerOrders);
    if (destination.startsWith('/') && !destination.startsWith('//')) {
      navigate(destination);
    } else {
      try {
        const parsed = new URL(destination, window.location.href);
        if (parsed.origin === window.location.origin) {
          navigate(parsed.pathname + parsed.search + parsed.hash);
        } else {
          window.location.assign(destination);
        }
      } catch {
        window.location.assign(destination);
      }
    }
    onClose?.();
  };

  const getIconForType = (type: string) => {
    const upper = (type || '').toUpperCase();
    if (upper.includes('AUCTION') || upper.includes('BID')) {
      return (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-500/12 text-violet-700 dark:text-violet-300">
          <Gavel size={14} aria-hidden="true" />
        </div>
      );
    }
    if (upper.includes('ORDER')) {
      return (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-500/12 text-blue-700 dark:text-blue-300">
          <ShoppingBag size={14} aria-hidden="true" />
        </div>
      );
    }
    if (upper.includes('REPUTATION') || upper.includes('TRUST')) {
      return (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300">
          <Sparkles size={14} aria-hidden="true" />
        </div>
      );
    }
    if (upper.includes('DISPUTE') || upper.includes('REPORT')) {
      return (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-rose-500/12 text-rose-700 dark:text-rose-300">
          <ShieldAlert size={14} aria-hidden="true" />
        </div>
      );
    }
    return (
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
        <Bell size={14} aria-hidden="true" />
      </div>
    );
  };

  const formatTime = (timeStr: string) => {
    try {
      const d = new Date(timeStr);
      const locale = getIntlLocale(i18n.language);
      return (
        d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) +
        ' ' +
        d.toLocaleDateString(locale)
      );
    } catch {
      return timeStr;
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <>
      <div className="animate-home-popover-enter motion-reduce:animate-none absolute right-0 top-[calc(100%+8px)] z-[1100] w-[360px] max-w-[calc(100vw-1rem)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 py-3">
          <div className="flex items-center gap-2">
            <h4 className="m-0 text-sm font-bold text-[var(--text-primary)]">
              {t('header.notificationsTitle')}
            </h4>
            {unreadCount > 0 && (
              <Badge variant="danger" size="sm" className="tabular-nums">
                {t('header.newCount', { count: unreadCount })}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleMarkAll}
                className="h-auto min-h-11 px-2 py-1 text-[11px] font-semibold text-[var(--color-primary)] sm:min-h-8"
                title={t('header.markAllRead')}
              >
                <CheckCheck size={13} aria-hidden="true" />
                <span>{t('header.markAllReadShort')}</span>
              </Button>
            )}

            <button
              type="button"
              onClick={() => setShowPrefsModal(true)}
              aria-label={t('header.notificationPrefsTitle')}
              title={t('header.notificationPrefsTitle')}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
            >
              <Settings size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="max-h-[320px] divide-y divide-[var(--border-default)] overflow-y-auto">
          {!token && (
            <div className="p-6 text-center text-xs text-[var(--text-secondary)]">
              <p className="mb-3 font-semibold text-[var(--text-primary)]">
                {t('header.loginToViewNotifications')}
              </p>
              <Link
                to={ROUTES.LOGIN}
                onClick={onClose}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9"
              >
                {t('header.loginNow')}
              </Link>
            </div>
          )}
          {token && loading && (
            <div
              role="status"
              aria-label={t('header.loadingNotifications')}
              className="space-y-3 p-4"
            >
              <Skeleton variant="text" lines={3} />
              <span className="sr-only">{t('header.loadingNotifications')}</span>
            </div>
          )}
          {token &&
            !loading &&
            notifications.length > 0 &&
            notifications.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleNotificationClick(item)}
                className={`group flex min-h-11 w-full cursor-pointer gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] ${
                  !item.isRead ? 'bg-[var(--color-primary)]/6' : ''
                }`}
              >
                {getIconForType(item.type)}

                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex items-center justify-between gap-1">
                    <h5
                      className={`truncate text-xs ${
                        !item.isRead
                          ? 'font-bold text-[var(--text-primary)]'
                          : 'font-medium text-[var(--text-secondary)]'
                      }`}
                    >
                      {item.title}
                    </h5>
                    {!item.isRead && (
                      <span
                        className="size-1.5 shrink-0 rounded-full bg-[var(--color-danger)]"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <p className="mb-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {item.content}
                  </p>

                  <div className="flex items-center justify-between gap-1 text-[10px] text-[var(--text-muted)]">
                    <span className="flex items-center gap-1 tabular-nums">
                      <Clock size={10} aria-hidden="true" />
                      <span>{formatTime(item.createdAt)}</span>
                    </span>
                    <span className="flex items-center gap-0.5 text-[10px] font-semibold text-[var(--color-primary)] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <span>{t('header.open')}</span>
                      <ArrowRight size={10} aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          {token && !loading && notifications.length === 0 && (
            <EmptyState
              icon={<Bell size={20} aria-hidden="true" />}
              title={t('header.noNotifications')}
              className="border-0 bg-transparent px-4 py-8"
            />
          )}
        </div>

        {/* Footer */}
        {token && (
          <div className="border-t border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 py-2.5 text-center">
            <Link
              to={ROUTES.BUYER_NOTIFICATIONS}
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 text-xs font-bold text-[var(--color-primary)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8"
            >
              <span>{t('header.viewAllNotificationsAndSettings')}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      <NotificationPreferencesModal
        isOpen={showPrefsModal}
        onClose={() => setShowPrefsModal(false)}
      />
    </>
  );
};

export default NotificationDropdown;
