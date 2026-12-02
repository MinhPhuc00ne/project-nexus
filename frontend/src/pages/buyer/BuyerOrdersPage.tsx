import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Package, Search, ShoppingBag, AlertCircle } from 'lucide-react';
import { Button, EmptyState, Input, Skeleton } from '@/components/ui';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { formatCurrency } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import {
  getBuyerOrdersApi,
  payOrderApi,
  confirmDeliveryOrderApi,
  isCodOrder,
  type BuyerOrder,
} from '@/features/orders/services/orders';
import OrderCard, {
  type TabStatus,
  type DisplayOrder,
  statusConfig,
} from '../../components/orders/OrderCard';
import { toOrderTab } from '../../components/orders/orderStatus';

const tabs = [
  { key: 'ALL', labelKey: 'ordersPage.tabs.all' },
  { key: 'PENDING_PAYMENT', labelKey: 'ordersPage.tabs.pendingPayment' },
  { key: 'PAID', labelKey: 'ordersPage.tabs.paid' },
  { key: 'PREPARING', labelKey: 'ordersPage.tabs.preparing' },
  { key: 'SHIPPING', labelKey: 'ordersPage.tabs.shipping' },
  { key: 'DELIVERED', labelKey: 'ordersPage.tabs.delivered' },
  { key: 'COMPLETED', labelKey: 'ordersPage.tabs.completed' },
  { key: 'CANCELLED', labelKey: 'ordersPage.tabs.cancelled' },
] as const satisfies { key: TabStatus; labelKey: string }[];

export default function BuyerOrdersPage() {
  const { t, i18n } = useTranslation('buyer');
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const requestedStatus = searchParams.get('status')?.toUpperCase();
  const initialTab = tabs.find((tab) => tab.key === requestedStatus)?.key ?? 'ALL';
  const [activeTab, setActiveTab] = useState<TabStatus>(initialTab);
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [realOrders, setRealOrders] = useState<BuyerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const payingRef = useRef(false);
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(null);
  const [pendingConfirmOrderId, setPendingConfirmOrderId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getBuyerOrdersApi();
      if (Array.isArray(data)) {
        setRealOrders(data);
      }
    } catch (err) {
      console.warn('Failed to load orders from API:', err);
      setLoadError(toUserErrorMessage(err, t('ordersPage.loadError')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    const status = searchParams.get('status')?.toUpperCase();
    setActiveTab(tabs.find((tab) => tab.key === status)?.key ?? 'ALL');
    setSearch(searchParams.get('search') ?? '');
  }, [searchParams]);

  const selectTab = (tab: TabStatus) => {
    setActiveTab(tab);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (tab === 'ALL') next.delete('status');
      else next.set('status', tab.toLowerCase());
      return next;
    });
  };

  const handlePayNow = async (orderId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (payingRef.current || payingOrderId) return;
    payingRef.current = true;
    setPayingOrderId(orderId);
    try {
      const paymentInfo = await payOrderApi(orderId, 'PAYOS');
      if (paymentInfo.checkoutUrl) {
        window.open(paymentInfo.checkoutUrl, '_blank');
      }
    } catch (err) {
      console.error('Failed to initialize PayOS payment:', err);
      toast.error(toUserErrorMessage(err, t('ordersPage.paymentLinkError')));
    } finally {
      payingRef.current = false;
      setPayingOrderId(null);
    }
  };

  const handleRequestConfirmDelivery = (orderId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirmingOrderId) return;
    setPendingConfirmOrderId(orderId);
  };

  const handleConfirmDelivery = async () => {
    if (!pendingConfirmOrderId || confirmingOrderId) return;
    const orderId = pendingConfirmOrderId;
    setConfirmingOrderId(orderId);
    try {
      await confirmDeliveryOrderApi(orderId);
      toast.success(t('ordersPage.confirmDeliverySuccess'));
      setPendingConfirmOrderId(null);
      await fetchOrders();
    } catch (err: unknown) {
      console.error('Failed to confirm delivery:', err);
      toast.error(toUserErrorMessage(err, t('ordersPage.confirmDeliveryError')));
    } finally {
      setConfirmingOrderId(null);
    }
  };

  const displayOrders: DisplayOrder[] = (Array.isArray(realOrders) ? realOrders : []).map((o) => {
    const firstItem = o?.items?.[0];
    const title =
      firstItem?.product?.title ||
      t('ordersPage.orderTitleFallback', { number: o?.orderNumber ?? '' });
    const thumbnail =
      firstItem?.product?.thumbnail ||
      firstItem?.product?.images?.[0]?.imageUrl ||
      firstItem?.product?.images?.[0]?.url ||
      DEFAULT_IMAGE_FALLBACK;
    const rawStatus = (o?.status as string) || 'PENDING_PAYMENT';
    const mappedStatus = toOrderTab(rawStatus) as TabStatus;
    const validStatus: Exclude<TabStatus, 'ALL'> =
      mappedStatus in statusConfig
        ? (mappedStatus as Exclude<TabStatus, 'ALL'>)
        : 'PENDING_PAYMENT';

    return {
      id: o?.id ?? '',
      orderNumber: o?.orderNumber ?? '',
      shopName: o?.seller?.fullName || t('ordersPage.defaultShopName'),
      product: title,
      qty: (o?.items ?? []).reduce((s, it) => s + (it?.quantity ?? 0), 0),
      price: formatCurrency(Number(o?.totalAmount ?? 0), i18n.language),
      date: o?.createdAt
        ? new Date(o.createdAt).toLocaleDateString(getIntlLocale(i18n.language))
        : '',
      status: validStatus,
      img: thumbnail,
      itemsCount: o?.items?.length ?? 0,
      isCod: isCodOrder(o),
    };
  });

  const filtered = displayOrders.filter((o) => {
    const matchStatus = activeTab === 'ALL' || o.status === activeTab;
    const matchSearch =
      !search ||
      (o.id ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (o.orderNumber ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (o.product ?? '').toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)]">
            <Package size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
            <span>{t('ordersPage.title')}</span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t('ordersPage.subtitle')}</p>
        </div>
      </div>

      <div role="search">
        <Input
          type="search"
          aria-label={t('ordersPage.searchPlaceholder')}
          placeholder={t('ordersPage.searchPlaceholder')}
          leftIcon={<Search size={15} />}
          value={search}
          onChange={(e) => {
            const value = e.target.value;
            setSearch(value);
            setSearchParams(
              (current) => {
                const next = new URLSearchParams(current);
                if (value.trim()) next.set('search', value);
                else next.delete('search');
                return next;
              },
              { replace: true },
            );
          }}
        />
      </div>

      <div
        role="group"
        aria-label={t('ordersPage.tabsAria')}
        className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none"
      >
        {tabs.map((tab) => {
          const count =
            tab.key === 'ALL'
              ? displayOrders.length
              : displayOrders.filter((o) => o.status === tab.key).length;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => selectTab(tab.key)}
              className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9 ${
                isActive
                  ? 'bg-[var(--color-primary)] text-white shadow-sm'
                  : 'border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <span>{t(tab.labelKey)}</span>
              {count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/25 text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loadError && !loading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-danger)]/40 bg-red-500/12 p-4 text-xs text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void fetchOrders()}>
            {t('ordersPage.retry')}
          </Button>
        </div>
      )}

      {loading && (
        <div
          role="status"
          aria-busy="true"
          aria-label={t('ordersPage.loading')}
          className="space-y-3"
        >
          <span className="sr-only">{t('ordersPage.loading')}</span>
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-center justify-between">
                <Skeleton variant="text" className="h-3.5 w-32" />
                <Skeleton variant="text" className="h-5 w-24 rounded-full" />
              </div>
              <div className="flex items-center gap-4">
                <Skeleton variant="rectangular" className="size-14 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton variant="text" className="h-4 w-2/3" />
                  <Skeleton variant="text" className="h-3 w-1/3" />
                </div>
                <Skeleton variant="text" className="h-5 w-24" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !loadError && filtered.length === 0 && (
        <EmptyState
          icon={<ShoppingBag size={28} aria-hidden="true" />}
          title={t('ordersPage.emptyTitle')}
          description={search ? t('ordersPage.emptySearch') : t('ordersPage.emptyDefault')}
          action={
            search ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setSearchParams(
                    (current) => {
                      const next = new URLSearchParams(current);
                      next.delete('search');
                      return next;
                    },
                    { replace: true },
                  );
                }}
              >
                {t('ordersPage.clearSearch')}
              </Button>
            ) : (
              <Link
                to="/search"
                className="inline-flex min-h-11 items-center rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
              >
                {t('ordersPage.exploreProducts')}
              </Link>
            )
          }
        />
      )}

      {!loading && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              isPaying={payingOrderId === order.id}
              onPayNow={handlePayNow}
              onConfirmDelivery={handleRequestConfirmDelivery}
              isConfirming={confirmingOrderId === order.id}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingConfirmOrderId)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !confirmingOrderId) {
            setPendingConfirmOrderId(null);
          }
        }}
        title={t('ordersPage.confirmDeliveryTitle')}
        description={t('ordersPage.confirmDeliveryPrompt')}
        confirmLabel={t('ordersPage.confirmDeliveryAction')}
        loading={Boolean(confirmingOrderId)}
        onConfirm={handleConfirmDelivery}
      />
    </div>
  );
}
