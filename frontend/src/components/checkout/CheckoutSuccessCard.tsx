import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Truck, QrCode, Clock, Banknote, CreditCard, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import {
  checkPaymentStatusApi,
  type BuyerOrder,
  type PayosPaymentInfo,
} from '@/features/orders/services/orders';
import PayosQrModal from './PayosQrModal';

export interface CheckoutSuccessCardProps {
  orders: BuyerOrder[];
  isCod: boolean;
  payosPayment: PayosPaymentInfo | null;
  grandTotal: number;
  showToast: (msg: string) => void;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  onPaymentCompleted?: () => void;
}

export const CheckoutSuccessCard: React.FC<CheckoutSuccessCardProps> = ({
  orders,
  isCod,
  payosPayment,
  grandTotal,
  showToast,
  primaryAction,
  secondaryAction,
  onPaymentCompleted,
}) => {
  const { t } = useTranslation('commerce');
  const [isPaid, setIsPaid] = useState(false);
  const targetOrderId = payosPayment?.orderId || orders[0]?.id;

  useEffect(() => {
    if (!targetOrderId || isCod || isPaid || !payosPayment) return;
    let isCancelled = false;

    const checkStatus = async () => {
      try {
        const res = await checkPaymentStatusApi(targetOrderId);
        if (!isCancelled && res.paid) {
          setIsPaid(true);
          showToast(t('checkout.payosSuccessToast'));
          if (onPaymentCompleted) onPaymentCompleted();
        }
      } catch {
        // Polling failure can be ignored silently to retry on next tick
      }
    };

    const intervalId = window.setInterval(() => {
      void checkStatus();
    }, 2500);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
    };
  }, [targetOrderId, isCod, isPaid, payosPayment, showToast, onPaymentCompleted, t]);

  const orderCodes = orders
    .map((o) => o.orderNumber || formatShortCode(o.id, 'ORD').replace(/^#/, ''))
    .filter(Boolean)
    .join(', ');

  const renderIcon = () => {
    if (isPaid) {
      return (
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-500/15 text-[var(--color-success)]">
          <CheckCircle2 size={36} aria-hidden="true" />
        </div>
      );
    }
    if (isCod) {
      return (
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-500/15 text-[var(--color-success)]">
          <Truck size={34} aria-hidden="true" />
        </div>
      );
    }
    if (payosPayment) {
      return (
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[var(--color-primary)]">
          <QrCode size={34} aria-hidden="true" />
        </div>
      );
    }
    return (
      <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[var(--color-primary)]">
        <Clock size={34} aria-hidden="true" />
      </div>
    );
  };

  const renderHeader = () => {
    if (isPaid) {
      return (
        <div>
          <h2 className="text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl">
            {t('checkout.paidTitle')}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
            {orderCodes
              ? t('checkout.paidDescWithCode', { codes: orderCodes })
              : t('checkout.paidDescDefault')}
          </p>
        </div>
      );
    }
    if (isCod) {
      return (
        <div>
          <h2 className="text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl">
            {t('checkout.codTitle')}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
            {orderCodes
              ? t('checkout.codDescWithCode', { codes: orderCodes })
              : t('checkout.codDescDefault')}
          </p>
        </div>
      );
    }
    if (payosPayment) {
      return (
        <div>
          <h2 className="text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl">
            {t('checkout.qrCreatedTitle')}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
            {orderCodes
              ? t('checkout.qrCreatedDescWithCode', { codes: orderCodes })
              : t('checkout.qrCreatedDescDefault')}
          </p>
        </div>
      );
    }
    return (
      <div>
        <h2 className="text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl">
          {t('checkout.orderCreatedTitle')}
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
          {orderCodes
            ? t('checkout.orderCreatedDescWithCode', { codes: orderCodes })
            : t('checkout.orderCreatedDescDefault')}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-6 text-center text-[var(--text-primary)]">
      {renderIcon()}
      {renderHeader()}

      {isCod ? (
        <div className="space-y-3 rounded-2xl border border-[var(--color-success)]/35 bg-emerald-500/10 p-4 text-left text-xs sm:p-5">
          <div className="flex items-center justify-between border-b border-[var(--color-success)]/25 pb-3">
            <div className="flex items-center gap-2">
              <Banknote className="text-[var(--color-success)]" size={20} aria-hidden="true" />
              <span className="font-bold text-[var(--text-primary)]">
                {t('checkout.codAmountDue')}
              </span>
            </div>
            <span className="text-base font-black text-[var(--color-primary)] tabular-nums sm:text-lg">
              {formatCurrency(Number(grandTotal || 0))}
            </span>
          </div>

          <div className="space-y-2 pt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            <div className="flex items-start gap-2">
              <span className="font-bold text-[var(--color-success)]" aria-hidden="true">
                •
              </span>
              <span>
                <strong className="text-[var(--text-primary)]">
                  {t('checkout.codBulletMethod')}
                </strong>{' '}
                {t('checkout.codBulletMethodDesc')}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-bold text-[var(--color-success)]" aria-hidden="true">
                •
              </span>
              <span>
                <strong className="text-[var(--text-primary)]">
                  {t('checkout.codBulletPrepare')}
                </strong>{' '}
                {t('checkout.codBulletPrepareDesc')}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-bold text-[var(--color-success)]" aria-hidden="true">
                •
              </span>
              <span>
                <strong className="text-[var(--text-primary)]">
                  {t('checkout.codBulletInspect')}
                </strong>{' '}
                {t('checkout.codBulletInspectDesc')}
              </span>
            </div>
          </div>
        </div>
      ) : isPaid ? (
        <div className="space-y-3 rounded-2xl border border-[var(--color-success)]/35 bg-emerald-500/10 p-5 text-left text-xs">
          <div className="flex items-center justify-between border-b border-[var(--color-success)]/25 pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="text-[var(--color-success)]" size={20} aria-hidden="true" />
              <span className="font-bold text-[var(--text-primary)]">
                {t('checkout.payosMethod247')}
              </span>
            </div>
            <Badge variant="success" size="md">
              {t('checkout.paidBadge')}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">{t('checkout.amountPaid')}</span>
            <span className="text-base font-black text-[var(--color-success)] tabular-nums">
              {formatCurrency(Number(grandTotal || 0))}
            </span>
          </div>
          <div className="space-y-1.5 pt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            <p>• {t('checkout.paidBulletEscrow')}</p>
            <p>• {t('checkout.paidBulletShipping')}</p>
          </div>
        </div>
      ) : payosPayment ? (
        <PayosQrModal payment={payosPayment} onCopySuccess={showToast} />
      ) : (
        <div className="space-y-3 rounded-2xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-5 text-left text-xs">
          <div className="flex items-center justify-between border-b border-[var(--color-primary)]/20 pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="text-[var(--color-primary)]" size={20} aria-hidden="true" />
              <span className="font-bold text-[var(--text-primary)]">
                {t('checkout.payosMethodLabel')}
              </span>
            </div>
            <Badge variant="warning" size="md">
              {t('checkout.pendingPaymentBadge')}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">{t('checkout.orderTotalAmount')}</span>
            <span className="text-base font-extrabold text-[var(--color-primary)] tabular-nums">
              {formatCurrency(Number(grandTotal || 0))}
            </span>
          </div>
          <p className="pt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {t('checkout.pendingPaymentNote')}
          </p>
        </div>
      )}

      {(primaryAction || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {primaryAction}
          {secondaryAction}
        </div>
      )}
    </div>
  );
};

export default CheckoutSuccessCard;
