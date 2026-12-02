import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ShoppingBag, ArrowRight, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { formatShortCode, isUuid } from '@/lib/formatters';
import { checkPaymentStatusApi } from '@/features/orders/services/orders';

export default function PaymentSuccessPage(): ReactNode {
  const { t } = useTranslation('commerce');
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const rawOrderCode = searchParams.get('orderCode');
  const orderCode =
    rawOrderCode && isUuid(rawOrderCode) ? formatShortCode(rawOrderCode, 'ORD') : rawOrderCode;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    checkPaymentStatusApi(orderId)
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[var(--bg-canvas)] px-4 py-12 text-[var(--text-primary)]">
      <Card className="w-full max-w-md">
        <CardContent className="space-y-6 p-8 text-center">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-emerald-500/15 text-[var(--color-success)]">
            <CheckCircle2 size={44} aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
              {t('paymentSuccess.title')}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {orderCode
                ? t('paymentSuccess.descWithCode', { code: orderCode })
                : t('paymentSuccess.descDefault')}
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--color-success)]/35 bg-emerald-500/10 p-4 text-left text-xs text-emerald-800 dark:text-emerald-300">
            <p className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <ShieldCheck
                size={15}
                className="shrink-0 text-[var(--color-success)]"
                aria-hidden="true"
              />
              <span>{t('paymentSuccess.escrowTitle')}</span>
            </p>
            <p className="text-[11px] opacity-90">
              {loading ? t('paymentSuccess.syncing') : t('paymentSuccess.sellerNotified')}
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Link
              to={orderId ? `/buyer/orders/${encodeURIComponent(orderId)}` : '/buyer/orders'}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
            >
              <span>
                {orderId ? t('paymentSuccess.viewOrderDetail') : t('paymentSuccess.ordersList')}
              </span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link
              to="/"
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-5 py-2.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] sm:min-h-10"
            >
              <ShoppingBag size={14} aria-hidden="true" />
              <span>{t('paymentSuccess.continueShopping')}</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
