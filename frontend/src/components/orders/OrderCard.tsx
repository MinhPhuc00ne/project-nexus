import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ChevronRight,
  CreditCard,
  ExternalLink,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  Clock,
  Banknote,
} from 'lucide-react';
import { Button, Card } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { formatShortCode } from '@/lib/formatters';

export type TabStatus =
  | 'ALL'
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PREPARING'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED';

export const statusConfig: Record<
  Exclude<TabStatus, 'ALL'>,
  { label: string; icon: React.ReactNode; cls: string; dot: string }
> = {
  PENDING_PAYMENT: {
    label: 'Pending payment',
    icon: <Clock size={11} aria-hidden="true" />,
    cls: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30',
    dot: 'bg-amber-500',
  },
  PAID: {
    label: 'Paid',
    icon: <CheckCircle size={11} aria-hidden="true" />,
    cls: 'bg-sky-500/12 text-sky-800 dark:text-sky-300 border-sky-500/30',
    dot: 'bg-sky-500',
  },
  PREPARING: {
    label: 'Preparing',
    icon: <Package size={11} aria-hidden="true" />,
    cls: 'bg-indigo-500/12 text-indigo-800 dark:text-indigo-300 border-indigo-500/30',
    dot: 'bg-indigo-500',
  },
  SHIPPING: {
    label: 'Shipping',
    icon: <Truck size={11} aria-hidden="true" />,
    cls: 'bg-blue-500/12 text-blue-800 dark:text-blue-300 border-blue-500/30',
    dot: 'bg-blue-500',
  },
  DELIVERED: {
    label: 'Delivered',
    icon: <CheckCircle size={11} aria-hidden="true" />,
    cls: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-500',
  },
  CONFIRMED: {
    label: 'Completed',
    icon: <CheckCircle size={11} aria-hidden="true" />,
    cls: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-500',
  },
  COMPLETED: {
    label: 'Completed',
    icon: <CheckCircle size={11} aria-hidden="true" />,
    cls: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-500',
  },
  CANCELLED: {
    label: 'Cancelled',
    icon: <XCircle size={11} aria-hidden="true" />,
    cls: 'bg-red-500/12 text-red-800 dark:text-red-300 border-red-500/30',
    dot: 'bg-red-500',
  },
};

export interface DisplayOrder {
  id: string;
  orderNumber: string;
  shopName: string;
  product: string;
  qty: number;
  price: string;
  date: string;
  status: Exclude<TabStatus, 'ALL'>;
  img: string;
  itemsCount: number;
  isCod?: boolean;
}

interface OrderCardProps {
  order: DisplayOrder;
  isPaying: boolean;
  onPayNow: (orderId: string, e: React.MouseEvent) => void;
  onConfirmDelivery?: (orderId: string, e: React.MouseEvent) => void;
  isConfirming?: boolean;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  isPaying,
  onPayNow,
  onConfirmDelivery,
  isConfirming,
}) => {
  const { t } = useTranslation('commerce');
  const s = statusConfig[order.status] || statusConfig.PENDING_PAYMENT;
  const statusLabel =
    order.status === 'COMPLETED'
      ? t('orders.card.completed')
      : t(`orders.status.${order.status}`, { defaultValue: s.label });
  const displayCode = order.orderNumber || formatShortCode(order.id, 'ORD').replace(/^#/, '');

  return (
    <Card className="overflow-hidden transition hover:border-[var(--border-strong)] hover:shadow-md">
      <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/60 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`size-2 shrink-0 rounded-full ${s.dot} animate-pulse motion-reduce:animate-none`}
            aria-hidden="true"
          />
          <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--text-secondary)]">
            {order.shopName}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold ${s.cls}`}
        >
          {s.icon}
          {statusLabel}
        </span>
      </div>

      <Link
        to={`/buyer/orders/${order.id}`}
        className="group flex items-center gap-4 px-4 py-4 transition hover:bg-[var(--bg-elevated)]/40"
      >
        <SafeImage
          src={order.img}
          fallbackSrc={DEFAULT_IMAGE_FALLBACK}
          alt={order.product}
          aspectRatio="square"
          loading="lazy"
          containerClassName="size-14 shrink-0 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]"
          className="h-full w-full object-contain p-0.5"
        />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-xs font-bold text-[var(--text-primary)] transition group-hover:text-[var(--color-primary)]">
            {order.product}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
            {t('orders.card.orderCodeMeta', {
              code: displayCode,
              date: order.date,
              qty: order.qty,
            })}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 text-right">
          <span className="text-sm font-extrabold text-[var(--color-primary)] tabular-nums">
            {order.price}
          </span>
          <ChevronRight
            size={14}
            className="text-[var(--text-muted)] transition group-hover:text-[var(--color-primary)]"
            aria-hidden="true"
          />
        </div>
      </Link>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]/40 px-4 py-2.5">
        {order.status === 'PENDING_PAYMENT' &&
          (order.isCod ? (
            <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--color-success)]/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 sm:min-h-8">
              <Banknote size={13} className="text-[var(--color-success)]" aria-hidden="true" />
              <span>{t('orders.card.codLabel')}</span>
            </span>
          ) : (
            <Button
              type="button"
              size="sm"
              loading={isPaying}
              disabled={isPaying}
              onClick={(e) => onPayNow(order.id, e)}
              className="font-bold"
            >
              {!isPaying && <CreditCard size={12} aria-hidden="true" />}
              <span>
                {isPaying ? t('orders.card.openingPayos') : t('orders.card.payWithPayos')}
              </span>
              {!isPaying && <ExternalLink size={11} aria-hidden="true" />}
            </Button>
          ))}

        {order.status === 'DELIVERED' && (
          <>
            <Link
              to={`/buyer/disputes?orderId=${order.id}`}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300 sm:min-h-8"
            >
              <span>{t('orders.card.disputeOrReturn')}</span>
            </Link>
            <Button
              type="button"
              size="sm"
              loading={isConfirming}
              disabled={isConfirming}
              onClick={(e) => onConfirmDelivery?.(order.id, e)}
              className="bg-[var(--color-success)] font-bold text-white hover:opacity-90"
            >
              {!isConfirming && <CheckCircle size={12} aria-hidden="true" />}
              <span>
                {isConfirming ? t('orders.card.confirming') : t('orders.card.confirmReceived')}
              </span>
            </Button>
          </>
        )}

        {order.status === 'CONFIRMED' && (
          <Link
            to={`/buyer/orders/${order.id}?review=1`}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300 sm:min-h-8"
          >
            <span>{t('orders.card.reviewProduct')}</span>
          </Link>
        )}

        <Link
          to={`/buyer/orders/${order.id}`}
          className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-[var(--color-primary)]/35 bg-[var(--color-primary)]/10 px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] transition hover:bg-[var(--color-primary)]/20 sm:min-h-8"
        >
          <span>{t('orders.card.viewDetails')}</span>
          <ChevronRight size={11} aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
};

export default OrderCard;
