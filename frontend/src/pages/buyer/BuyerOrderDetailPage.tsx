import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import {
  Package,
  ChevronLeft,
  Truck,
  CheckCircle,
  Clock,
  CreditCard,
  ShieldCheck,
  ExternalLink,
  Banknote,
  AlertCircle,
} from 'lucide-react';
import { Button, Card, CardContent, EmptyState, Skeleton } from '@/components/ui';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import {
  getBuyerOrderDetailApi,
  payOrderApi,
  confirmDeliveryOrderApi,
  isCodOrder,
  type BuyerOrder,
} from '@/features/orders/services/orders';
import OrderTimeline from '../../components/orders/OrderTimeline';
import OrderAddressCard from '../../components/orders/OrderAddressCard';
import OrderItemsSummary from '../../components/orders/OrderItemsSummary';
import OrderReviewModal from '../../components/orders/OrderReviewModal';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '../../lib/apiErrors';

const statusMap = {
  PENDING_PAYMENT: {
    labelKey: 'orderDetailPage.status.pendingPayment',
    color: 'text-amber-800 dark:text-amber-300',
    bg: 'bg-amber-500/12',
    border: 'border-amber-500/30',
    icon: Clock,
  },
  PAID: {
    labelKey: 'orderDetailPage.status.paid',
    color: 'text-emerald-800 dark:text-emerald-300',
    bg: 'bg-emerald-500/12',
    border: 'border-emerald-500/30',
    icon: CheckCircle,
  },
  PREPARING: {
    labelKey: 'orderDetailPage.status.preparing',
    color: 'text-blue-800 dark:text-blue-300',
    bg: 'bg-blue-500/12',
    border: 'border-blue-500/30',
    icon: Package,
  },
  SHIPPING: {
    labelKey: 'orderDetailPage.status.shipping',
    color: 'text-indigo-800 dark:text-indigo-300',
    bg: 'bg-indigo-500/12',
    border: 'border-indigo-500/30',
    icon: Truck,
  },
  DELIVERED: {
    labelKey: 'orderDetailPage.status.delivered',
    color: 'text-emerald-800 dark:text-emerald-300',
    bg: 'bg-emerald-500/12',
    border: 'border-emerald-500/30',
    icon: CheckCircle,
  },
  CONFIRMED: {
    labelKey: 'orderDetailPage.status.completed',
    color: 'text-teal-800 dark:text-teal-300',
    bg: 'bg-teal-500/12',
    border: 'border-teal-500/30',
    icon: CheckCircle,
  },
  COMPLETED: {
    labelKey: 'orderDetailPage.status.completed',
    color: 'text-teal-800 dark:text-teal-300',
    bg: 'bg-teal-500/12',
    border: 'border-teal-500/30',
    icon: CheckCircle,
  },
  CANCELLED: {
    labelKey: 'orderDetailPage.status.cancelled',
    color: 'text-red-800 dark:text-red-300',
    bg: 'bg-red-500/12',
    border: 'border-red-500/30',
    icon: Clock,
  },
} as const;

export default function BuyerOrderDetailPage() {
  const { t, i18n } = useTranslation('buyer');
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const [order, setOrder] = useState<BuyerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const payingRef = useRef(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [showConfirmDeliveryDialog, setShowConfirmDeliveryDialog] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(() => searchParams.get('review') === '1');

  useEffect(() => {
    setShowReviewModal(searchParams.get('review') === '1' && order?.status === 'CONFIRMED');
  }, [order?.status, searchParams]);

  const fetchOrderDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getBuyerOrderDetailApi(id);
      setOrder(data);
    } catch (err: unknown) {
      setError(toUserErrorMessage(err, t('orderDetailPage.loadError')));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    void fetchOrderDetail();
  }, [fetchOrderDetail]);

  const handlePayNow = async () => {
    if (!order || payingRef.current || isPaying) return;
    payingRef.current = true;
    setIsPaying(true);
    try {
      const paymentInfo = await payOrderApi(order.id, 'PAYOS');
      if (paymentInfo.checkoutUrl) {
        window.open(paymentInfo.checkoutUrl, '_blank');
      }
    } catch (err) {
      toast.error(toUserErrorMessage(err, t('orderDetailPage.paymentLinkError')));
    } finally {
      payingRef.current = false;
      setIsPaying(false);
    }
  };

  const handleConfirmDelivery = async () => {
    if (!order || isConfirming) return;
    setIsConfirming(true);
    try {
      await confirmDeliveryOrderApi(order.id);
      toast.success(t('ordersPage.confirmDeliverySuccess'));
      setShowConfirmDeliveryDialog(false);
      await fetchOrderDetail();
    } catch (err: unknown) {
      console.error('Failed to confirm delivery:', err);
      toast.error(toUserErrorMessage(err, t('orderDetailPage.confirmDeliveryError')));
    } finally {
      setIsConfirming(false);
    }
  };

  const currentAddress = (order?.shippingAddressSnapshot ||
    order?.shippingAddress ||
    {}) as NonNullable<BuyerOrder['shippingAddress']>;

  const isCod = isCodOrder(order);
  const statusConfig =
    (order?.status && statusMap[order.status as keyof typeof statusMap]) ||
    statusMap.PENDING_PAYMENT;
  const StatusIcon = statusConfig.icon;

  if (loading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={t('orderDetailPage.loading')}
        className="space-y-6"
      >
        <span className="sr-only">{t('orderDetailPage.loading')}</span>
        <div className="space-y-2">
          <Skeleton variant="text" className="h-4 w-32" />
          <Skeleton variant="text" className="h-7 w-64" />
          <Skeleton variant="text" className="h-3.5 w-48" />
        </div>
        <Skeleton variant="card" className="h-32 rounded-xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton variant="card" className="h-72 rounded-xl lg:col-span-8" />
          <div className="space-y-6 lg:col-span-4">
            <Skeleton variant="card" className="h-44 rounded-xl" />
            <Skeleton variant="card" className="h-44 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-md py-8">
        <EmptyState
          icon={<AlertCircle size={28} className="text-[var(--color-danger)]" aria-hidden="true" />}
          title={error || t('orderDetailPage.notFound')}
          action={
            <Link
              to="/buyer/orders"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              <span>{t('orderDetailPage.backToOrders')}</span>
            </Link>
          }
        />
      </div>
    );
  }

  const displayOrderNumber =
    order.orderNumber || formatShortCode(order.id, 'ORD').replace(/^#/, '');

  return (
    <div className="space-y-6 text-[var(--text-primary)]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/buyer/orders"
            className="mb-2 inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--color-primary)] sm:min-h-8"
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>{t('orderDetailPage.backToOrders')}</span>
          </Link>
          <h1 className="flex flex-wrap items-center gap-2 text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
            <span>
              {t('orderDetailPage.title', {
                number: displayOrderNumber,
              })}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusConfig.color} ${statusConfig.bg} ${statusConfig.border}`}
            >
              <StatusIcon size={12} aria-hidden="true" />
              {t(statusConfig.labelKey)}
            </span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
            {t('orderDetailPage.orderedAt', {
              date: new Date(order.createdAt).toLocaleString(getIntlLocale(i18n.language)),
            })}
          </p>
        </div>

        {order.status === 'PENDING_PAYMENT' &&
          (isCod ? (
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--color-success)]/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-800 shadow-sm dark:text-emerald-300">
              <Banknote size={15} className="text-[var(--color-success)]" aria-hidden="true" />
              <span>{t('orderDetailPage.codLabel')}</span>
            </div>
          ) : (
            <Button
              type="button"
              loading={isPaying}
              disabled={isPaying}
              onClick={() => void handlePayNow()}
              className="shrink-0 font-bold"
            >
              {!isPaying && <CreditCard size={14} aria-hidden="true" />}
              <span>
                {isPaying
                  ? t('orderDetailPage.connectingPayos')
                  : t('orderDetailPage.payWithPayos')}
              </span>
              {!isPaying && <ExternalLink size={12} aria-hidden="true" />}
            </Button>
          ))}
      </div>

      {order.status === 'DELIVERED' && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-success)]/40 bg-emerald-500/10 p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-success)] text-white shadow-sm">
              <CheckCircle size={22} aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[var(--text-primary)]">
                {t('orderDetailPage.deliveredBannerTitle')}
              </h4>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t('orderDetailPage.deliveredBannerDesc')}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              to={`/buyer/disputes?orderId=${order.id}`}
              className="inline-flex min-h-11 items-center rounded-xl border border-amber-500/35 bg-amber-500/12 px-4 py-2 text-xs font-bold text-amber-800 shadow-sm transition hover:bg-amber-500/20 dark:text-amber-300 sm:min-h-10"
            >
              {t('orderDetailPage.disputeOrReturn')}
            </Link>
            <Button
              type="button"
              loading={isConfirming}
              disabled={isConfirming}
              onClick={() => setShowConfirmDeliveryDialog(true)}
              className="bg-[var(--color-success)] font-bold text-white hover:opacity-90"
            >
              {!isConfirming && <CheckCircle size={14} aria-hidden="true" />}
              <span>
                {isConfirming
                  ? t('orderDetailPage.processing')
                  : t('orderDetailPage.confirmReceived')}
              </span>
            </Button>
          </div>
        </div>
      )}

      {order.status === 'CONFIRMED' && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary)]/10 p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white shadow-sm">
              <CheckCircle size={22} aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[var(--text-primary)]">
                {t('orderDetailPage.completedBannerTitle')}
              </h4>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t('orderDetailPage.completedBannerDesc')}
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={() => {
              setShowReviewModal(true);
              setSearchParams((current) => {
                const next = new URLSearchParams(current);
                next.set('review', '1');
                return next;
              });
            }}
            className="shrink-0 font-bold"
          >
            {t('orderDetailPage.rateProducts')}
          </Button>
        </div>
      )}

      <OrderReviewModal
        isOpen={showReviewModal}
        onClose={() => {
          setShowReviewModal(false);
          setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.delete('review');
            return next;
          });
        }}
        order={order}
        onSuccess={() => void fetchOrderDetail()}
      />

      <OrderTimeline
        status={order.status}
        createdAt={order.createdAt}
        updatedAt={order.updatedAt}
        isCod={isCod}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <OrderItemsSummary order={order} />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <OrderAddressCard address={currentAddress} />

          <Card>
            <CardContent className="space-y-3 p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                {isCod ? (
                  <Banknote size={16} className="text-[var(--color-success)]" aria-hidden="true" />
                ) : (
                  <CreditCard
                    size={16}
                    className="text-[var(--color-primary)]"
                    aria-hidden="true"
                  />
                )}
                <span>{t('orderDetailPage.paymentMethodTitle')}</span>
              </h3>
              {isCod ? (
                <div className="space-y-1.5 rounded-xl border border-[var(--color-success)]/35 bg-emerald-500/10 p-3 text-xs">
                  <div className="flex justify-between font-bold text-[var(--text-primary)]">
                    <span>{t('orderDetailPage.methodLabel')}</span>
                    <span className="font-extrabold text-[var(--color-success)]">
                      {t('orderDetailPage.codLabel')}
                    </span>
                  </div>
                  {['DELIVERED', 'CONFIRMED', 'COMPLETED'].includes(order.status) ? (
                    <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                      <span>{t('orderDetailPage.statusLabel')}</span>
                      <span className="font-semibold text-[var(--color-success)] tabular-nums">
                        {t('orderDetailPage.paidCash', {
                          amount: formatCurrency(Number(order.totalAmount), i18n.language),
                        })}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                        <span>{t('orderDetailPage.codAmountDue')}</span>
                        <span className="font-extrabold text-[var(--color-primary)] tabular-nums">
                          {formatCurrency(Number(order.totalAmount), i18n.language)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                        <span>{t('orderDetailPage.statusLabel')}</span>
                        <span className="font-semibold text-[var(--color-warning)]">
                          {t('orderDetailPage.awaitingDeliveryPayment')}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 text-xs">
                  <div className="flex justify-between font-bold text-[var(--text-primary)]">
                    <span>{t('orderDetailPage.methodLabel')}</span>
                    <span className="text-[var(--color-primary)]">
                      {t('orderDetailPage.payosMethod')}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>{t('orderDetailPage.statusLabel')}</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {order.status !== 'PENDING_PAYMENT'
                        ? t('orderDetailPage.paidPayos')
                        : t('orderDetailPage.status.pendingPayment')}
                    </span>
                  </div>
                </div>
              )}

              {isCod ? (
                <div className="flex items-start gap-2 rounded-xl border border-[var(--color-success)]/35 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-800 dark:text-emerald-300">
                  <Truck
                    size={16}
                    className="mt-0.5 shrink-0 text-[var(--color-success)]"
                    aria-hidden="true"
                  />
                  <span>{t('orderDetailPage.codInspectionNote')}</span>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-2.5 text-[11px] text-[var(--text-secondary)]">
                  <ShieldCheck
                    size={16}
                    className="mt-0.5 shrink-0 text-[var(--color-primary)]"
                    aria-hidden="true"
                  />
                  <span>{t('orderDetailPage.escrowProtectionNote')}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={showConfirmDeliveryDialog}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isConfirming) {
            setShowConfirmDeliveryDialog(false);
          }
        }}
        title={t('orderDetailPage.confirmDeliveryTitle')}
        description={t('orderDetailPage.confirmDeliveryPrompt')}
        confirmLabel={t('orderDetailPage.confirmDeliveryAction')}
        loading={isConfirming}
        onConfirm={handleConfirmDelivery}
      />
    </div>
  );
}
