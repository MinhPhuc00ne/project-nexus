import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Bell,
  BellRing,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Gavel,
  Mail,
  Save,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, Skeleton, Switch } from '@/components/ui';
import { getIntlLocale } from '../../i18n/config';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '@/lib/apiErrors';
import {
  getNotificationPreferences,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  saveNotificationPreferences,
} from '@/features/notifications/services/notifications';
import { getBuyerOrdersApi } from '@/features/orders/services/orders';
import type {
  NotificationChannel,
  NotificationPreference,
  UserNotification,
} from '@/features/notifications/types/notification.types';
import {
  getNotificationOrderReference,
  resolveNotificationTargetUrl,
} from '../../utils/notificationNavigation';

export const BuyerNotificationsPage: React.FC = () => {
  const { t, i18n } = useTranslation('buyer');
  const navigate = useNavigate();
  const toast = useToast();
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<'list' | 'preferences'>('list');
  const [filterRead, setFilterRead] = useState<'ALL' | 'UNREAD'>('ALL');
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [markingAll, setMarkingAll] = useState<boolean>(false);
  const markingAllRef = useRef(false);

  // Preferences state
  const [preferences, setPreferences] = useState<NotificationPreference[]>([
    { channel: 'IN_APP', isEnabled: true },
    { channel: 'EMAIL', isEnabled: true },
    { channel: 'PUSH', isEnabled: false },
  ]);
  const [savingPrefs, setSavingPrefs] = useState<boolean>(false);
  const savingPrefsRef = useRef(false);
  const [loadingPrefs, setLoadingPrefs] = useState<boolean>(false);

  const fetchNotificationsList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getNotifications({
        page,
        limit: 10,
        isRead: filterRead === 'UNREAD' ? false : undefined,
      });
      if (res) {
        setNotifications(res.items || []);
        setTotalPages(res.totalPages || 1);
        setUnreadCount(res.unreadCount || 0);
      }
    } catch (err) {
      console.warn('Failed to fetch notifications:', err);
      toast.error(toUserErrorMessage(err, t('notificationsPage.loadFailed')));
    } finally {
      setLoading(false);
    }
  }, [page, filterRead, toast, t]);

  const fetchPrefs = useCallback(async () => {
    setLoadingPrefs(true);
    try {
      const res = await getNotificationPreferences();
      if (res?.preferences && Array.isArray(res.preferences)) {
        setPreferences(res.preferences);
      }
    } catch (err) {
      console.warn('Failed to load preferences:', err);
      toast.error(toUserErrorMessage(err, t('notificationsPage.prefsLoadFailed')));
    } finally {
      setLoadingPrefs(false);
    }
  }, [toast, t]);

  useEffect(() => {
    if (activeTab === 'list') {
      void fetchNotificationsList();
    } else {
      void fetchPrefs();
    }
  }, [activeTab, fetchNotificationsList, fetchPrefs]);

  const handleMarkOne = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.warn('Failed to mark as read:', err);
      toast.error(toUserErrorMessage(err, t('notificationsPage.markOneFailed')));
    }
  };

  const handleNotificationClick = async (item: UserNotification) => {
    if (!item.isRead) {
      await handleMarkOne(item.id);
    }
    let buyerOrders: Awaited<ReturnType<typeof getBuyerOrdersApi>> | undefined;
    if (getNotificationOrderReference(item)) {
      try {
        buyerOrders = await getBuyerOrdersApi();
      } catch (error) {
        console.warn('Unable to resolve abbreviated order reference:', error);
        toast.error(t('notificationsPage.orderLookupFailed'));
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
  };

  const handleMarkAll = async () => {
    if (markingAll || markingAllRef.current) return;
    markingAllRef.current = true;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success(t('notificationsPage.markedAllToast'));
    } catch (err) {
      console.warn('Failed to mark all as read:', err);
      toast.error(toUserErrorMessage(err, t('notificationsPage.markAllFailed')));
    } finally {
      markingAllRef.current = false;
      setMarkingAll(false);
    }
  };

  const handleSetPref = (channel: NotificationChannel, isEnabled: boolean) => {
    setPreferences((prev) => prev.map((p) => (p.channel === channel ? { ...p, isEnabled } : p)));
  };

  const handleSavePreferences = async () => {
    if (savingPrefs || savingPrefsRef.current) return;
    savingPrefsRef.current = true;
    setSavingPrefs(true);
    try {
      const res = await saveNotificationPreferences(preferences);
      toast.success(res.message || t('notificationsPage.prefsSavedToast'));
    } catch (err) {
      toast.error(toUserErrorMessage(err, t('notificationsPage.prefsSaveError')));
    } finally {
      savingPrefsRef.current = false;
      setSavingPrefs(false);
    }
  };

  const getIconForType = (type: string) => {
    const upper = (type || '').toUpperCase();
    if (upper.includes('AUCTION') || upper.includes('BID')) {
      return (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400">
          <Gavel size={18} aria-hidden="true" />
        </div>
      );
    }
    if (upper.includes('ORDER')) {
      return (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
          <ShoppingBag size={18} aria-hidden="true" />
        </div>
      );
    }
    if (upper.includes('REPUTATION') || upper.includes('TRUST')) {
      return (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
          <Sparkles size={18} aria-hidden="true" />
        </div>
      );
    }
    if (upper.includes('DISPUTE') || upper.includes('REPORT')) {
      return (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
          <ShieldAlert size={18} aria-hidden="true" />
        </div>
      );
    }
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
        <Bell size={18} aria-hidden="true" />
      </div>
    );
  };

  const formatTime = (timeStr: string) => {
    try {
      const d = new Date(timeStr);
      return d.toLocaleString(getIntlLocale(i18n.language), {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return timeStr;
    }
  };

  const channelItems = [
    {
      channel: 'IN_APP',
      titleKey: 'notificationsPage.inAppTitle',
      descKey: 'notificationsPage.inAppDesc',
      icon: <Bell size={20} aria-hidden="true" />,
      iconBgClass: 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
      defaultEnabled: true,
    },
    {
      channel: 'EMAIL',
      titleKey: 'notificationsPage.emailTitle',
      descKey: 'notificationsPage.emailDesc',
      icon: <Mail size={20} aria-hidden="true" />,
      iconBgClass: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
      defaultEnabled: true,
    },
    {
      channel: 'PUSH',
      titleKey: 'notificationsPage.pushTitle',
      descKey: 'notificationsPage.pushDesc',
      icon: <BellRing size={20} aria-hidden="true" />,
      iconBgClass: 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
      defaultEnabled: false,
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-black text-[var(--text-primary)]">
            <Bell size={20} className="text-[var(--color-primary)]" aria-hidden="true" />
            <span>{t('notificationsPage.title')}</span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t('notificationsPage.subtitle')}
          </p>
        </div>

        {activeTab === 'list' && unreadCount > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={markingAll}
            disabled={markingAll}
            onClick={() => void handleMarkAll()}
            className="border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/15"
          >
            {!markingAll && <CheckCheck size={14} aria-hidden="true" />}
            <span className="tabular-nums">
              {t('notificationsPage.markAllRead', { count: unreadCount })}
            </span>
          </Button>
        )}
      </div>

      {/* Tab switch */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-default)] pb-3">
        <button
          type="button"
          aria-pressed={activeTab === 'list'}
          onClick={() => setActiveTab('list')}
          className={`flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:min-h-9 ${
            activeTab === 'list'
              ? 'bg-[var(--color-primary)] text-white shadow-sm'
              : 'border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <Bell size={14} aria-hidden="true" />
          <span>{t('notificationsPage.tabList')}</span>
          {unreadCount > 0 && (
            <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          aria-pressed={activeTab === 'preferences'}
          onClick={() => setActiveTab('preferences')}
          className={`flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:min-h-9 ${
            activeTab === 'preferences'
              ? 'bg-[var(--color-primary)] text-white shadow-sm'
              : 'border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <Settings size={14} aria-hidden="true" />
          <span>{t('notificationsPage.tabPreferences')}</span>
        </button>
      </div>

      {/* TAB 1: NOTIFICATIONS LIST */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          {/* Subfilter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="flex items-center gap-1 font-semibold text-[var(--text-muted)]">
                <Filter size={12} aria-hidden="true" />
                <span>{t('notificationsPage.filterLabel')}</span>
              </span>
              <button
                type="button"
                aria-pressed={filterRead === 'ALL'}
                onClick={() => {
                  setFilterRead('ALL');
                  setPage(1);
                }}
                className={`min-h-11 rounded-lg px-3 py-1 font-bold transition sm:min-h-8 ${
                  filterRead === 'ALL'
                    ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                }`}
              >
                {t('notificationsPage.filterAll')}
              </button>
              <button
                type="button"
                aria-pressed={filterRead === 'UNREAD'}
                onClick={() => {
                  setFilterRead('UNREAD');
                  setPage(1);
                }}
                className={`min-h-11 rounded-lg px-3 py-1 font-bold tabular-nums transition sm:min-h-8 ${
                  filterRead === 'UNREAD'
                    ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                }`}
              >
                {t('notificationsPage.filterUnread', { count: unreadCount })}
              </button>
            </div>
          </div>

          {loading && (
            <Card
              role="status"
              aria-busy="true"
              aria-label={t('notificationsPage.loading')}
              className="divide-y divide-[var(--border-default)] overflow-hidden"
            >
              <span className="sr-only">{t('notificationsPage.loading')}</span>
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-start gap-4 p-4">
                  <Skeleton variant="rectangular" className="size-10 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton variant="text" className="h-4 w-2/3" />
                    <Skeleton variant="text" className="h-3 w-full" />
                    <Skeleton variant="text" className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </Card>
          )}

          {!loading && notifications.length === 0 && (
            <EmptyState
              icon={<Bell size={28} aria-hidden="true" />}
              title={
                filterRead === 'UNREAD'
                  ? t('notificationsPage.emptyUnreadTitle')
                  : t('notificationsPage.emptyAllTitle')
              }
              description={t('notificationsPage.emptyDesc')}
            />
          )}

          {!loading && notifications.length > 0 && (
            <Card className="divide-y divide-[var(--border-default)] overflow-hidden">
              {notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleNotificationClick(item)}
                  className={`group flex w-full items-start gap-4 p-4 text-left transition hover:bg-[var(--bg-elevated)]/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] ${
                    !item.isRead ? 'bg-orange-500/8' : ''
                  }`}
                >
                  {getIconForType(item.type)}

                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <h4
                        className={`text-xs ${
                          !item.isRead
                            ? 'font-bold text-[var(--text-primary)]'
                            : 'font-medium text-[var(--text-secondary)]'
                        }`}
                      >
                        {item.title}
                      </h4>
                      <div className="flex items-center gap-2">
                        {!item.isRead && (
                          <Badge variant="danger" size="sm">
                            {t('notificationsPage.unreadBadge')}
                          </Badge>
                        )}
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)] opacity-0 transition-opacity group-hover:opacity-100">
                          <span>{t('notificationsPage.openPage')}</span>
                          <ArrowRight size={12} aria-hidden="true" />
                        </span>
                      </div>
                    </div>

                    <p className="mb-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {item.content}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                      <span className="flex items-center gap-1 tabular-nums">
                        <Clock size={11} aria-hidden="true" />
                        <span>{formatTime(item.createdAt)}</span>
                      </span>
                      {item.channel && (
                        <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                          {t('notificationsPage.channelLabel', { channel: item.channel })}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </Card>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-2 pt-2">
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {t('notificationsPage.pageLabel', { page, totalPages })}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={page <= 1}
                  aria-label={t('notificationsPage.prevPage')}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={page >= totalPages}
                  aria-label={t('notificationsPage.nextPage')}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight size={16} aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PREFERENCES */}
      {activeTab === 'preferences' && (
        <Card className="max-w-2xl p-6">
          <h2 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
            {t('notificationsPage.prefsTitle')}
          </h2>
          <p className="mb-6 text-xs leading-relaxed text-[var(--text-secondary)]">
            {t('notificationsPage.prefsDesc')}
          </p>

          {loadingPrefs ? (
            <div
              role="status"
              aria-busy="true"
              aria-label={t('notificationsPage.loadingPrefs')}
              className="space-y-4"
            >
              <span className="sr-only">{t('notificationsPage.loadingPrefs')}</span>
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-default)] p-4"
                >
                  <div className="flex flex-1 items-start gap-3.5">
                    <Skeleton variant="rectangular" className="size-10 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton variant="text" className="h-3.5 w-1/3" />
                      <Skeleton variant="text" className="h-3 w-3/4" />
                    </div>
                  </div>
                  <Skeleton variant="rectangular" className="h-6 w-11 shrink-0 rounded-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {channelItems.map((item) => {
                const isChecked =
                  preferences.find((p) => p.channel === item.channel)?.isEnabled ??
                  item.defaultEnabled;
                const switchId = `${baseId}-${item.channel}`;

                return (
                  <div
                    key={item.channel}
                    className="flex items-start justify-between gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--color-primary)]/40 hover:bg-[var(--bg-elevated)]/40"
                  >
                    <label
                      htmlFor={switchId}
                      className="flex flex-1 cursor-pointer items-start gap-3.5"
                    >
                      <span className={`mt-0.5 shrink-0 rounded-xl p-2.5 ${item.iconBgClass}`}>
                        {item.icon}
                      </span>
                      <div>
                        <span className="block text-xs font-bold text-[var(--text-primary)]">
                          {t(item.titleKey)}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-relaxed text-[var(--text-secondary)]">
                          {t(item.descKey)}
                        </span>
                      </div>
                    </label>

                    <Switch
                      id={switchId}
                      checked={isChecked}
                      disabled={savingPrefs}
                      onCheckedChange={(checked) => handleSetPref(item.channel, checked)}
                      aria-label={t(item.titleKey)}
                    />
                  </div>
                );
              })}

              <div className="flex justify-end pt-4">
                <Button
                  type="button"
                  loading={savingPrefs}
                  disabled={savingPrefs}
                  onClick={() => void handleSavePreferences()}
                >
                  {!savingPrefs && <Save size={16} aria-hidden="true" />}
                  <span>
                    {savingPrefs
                      ? t('notificationsPage.savingPrefs')
                      : t('notificationsPage.savePrefs')}
                  </span>
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default BuyerNotificationsPage;
