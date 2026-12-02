import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { Button, Card, CardContent } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { formatCurrency } from '../../i18n/formatters';
import type { CartItem } from '@/features/cart/services/cart';

interface CheckoutOrderSummaryProps {
  items: CartItem[];
  rawSubtotal: number;
  shippingFee: number;
  grandTotal: number;
  isSubmitting: boolean;
  isCalculatingFee?: boolean;
  shippingQuoteFailed?: boolean;
  onRetryQuote?: () => void;
  onCheckout: () => void;
}

export const CheckoutOrderSummary: React.FC<CheckoutOrderSummaryProps> = ({
  items,
  rawSubtotal,
  shippingFee,
  grandTotal,
  isSubmitting,
  isCalculatingFee = false,
  shippingQuoteFailed = false,
  onRetryQuote,
  onCheckout,
}) => {
  const { t } = useTranslation('commerce');
  return (
    <Card>
      <CardContent className="p-5">
        <h3 className="mb-4 border-b border-[var(--border-default)] pb-3 text-sm font-bold text-[var(--text-primary)] tabular-nums">
          {t('checkout.checkoutListTitle', { count: items.length })}
        </h3>

        <div className="mb-4 max-h-80 divide-y divide-[var(--border-default)] overflow-y-auto">
          {items.map((it) => {
            const match = it.name.match(/\s*\((.*?)\)$/);
            const cleanTitle = match ? it.name.replace(/\s*\([^)]*\)$/, '').trim() : it.name;
            const effectiveSelections: Record<string, string> = { ...(it.selections || {}) };
            if (Object.keys(effectiveSelections).length === 0 && match && match[1]) {
              const parts = match[1].split(/,\s*/);
              for (const part of parts) {
                const [k, v] = part.split(/:\s*/);
                if (k && v) effectiveSelections[k.trim()] = v.trim();
              }
            }
            const hasSelections = Object.keys(effectiveSelections).length > 0;

            return (
              <div key={it.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <SafeImage
                    src={it.img}
                    fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                    alt={cleanTitle}
                    aspectRatio="square"
                    loading="lazy"
                    containerClassName="size-12 shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)]"
                    className="h-full w-full object-contain p-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="line-clamp-1 font-bold text-[var(--text-primary)]">
                      {cleanTitle}
                    </span>
                    {hasSelections && (
                      <span className="mt-0.5 block truncate text-[10px] font-medium text-[var(--text-secondary)]">
                        {t('cart.variantLabel')}{' '}
                        {Object.entries(effectiveSelections)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' • ')}
                      </span>
                    )}
                    {it.shopName && (
                      <span className="block text-[10px] font-semibold text-[var(--color-primary)]">
                        {t('checkout.shopLabel', { name: it.shopName })}
                      </span>
                    )}
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {t('checkout.qtyLabel', { qty: it.qty })}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 font-extrabold text-[var(--text-primary)] tabular-nums">
                  {formatCurrency(Number(it.price * it.qty))}
                </span>
              </div>
            );
          })}
        </div>

        <div className="space-y-2 border-t border-[var(--border-default)] pt-3 text-xs text-[var(--text-secondary)]">
          <div className="flex justify-between">
            <span>{t('checkout.subtotalMerchandise')}</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {formatCurrency(rawSubtotal)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span>{t('checkout.ghnShippingLabel')}</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {isCalculatingFee ? (
                <span className="italic text-[var(--text-muted)]">
                  {t('checkout.calculatingGhn')}
                </span>
              ) : (
                formatCurrency(shippingFee)
              )}
            </span>
          </div>
          {shippingQuoteFailed && !isCalculatingFee && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-warning)]/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-300">
              <span>{t('checkout.shippingQuoteEstimateNote')}</span>
              {onRetryQuote && (
                <button
                  type="button"
                  onClick={onRetryQuote}
                  className="inline-flex shrink-0 items-center gap-1 font-semibold underline hover:no-underline"
                >
                  <RefreshCw size={11} aria-hidden="true" />
                  <span>{t('checkout.retryQuote')}</span>
                </button>
              )}
            </div>
          )}
          <div className="flex items-baseline justify-between border-t border-[var(--border-default)] pt-2 text-[var(--text-primary)]">
            <span className="text-sm font-bold">{t('checkout.total')}:</span>
            <span className="text-xl font-extrabold text-[var(--color-primary)] tabular-nums">
              {isCalculatingFee ? (
                <span className="text-xs font-medium italic text-[var(--text-muted)]">
                  {t('checkout.calculating')}
                </span>
              ) : (
                formatCurrency(grandTotal)
              )}
            </span>
          </div>
        </div>

        <Button
          type="button"
          size="lg"
          loading={isSubmitting}
          disabled={isSubmitting || isCalculatingFee}
          onClick={onCheckout}
          className="mt-6 w-full font-bold"
        >
          {isSubmitting ? t('checkout.creatingPayos') : t('checkout.confirmAndPay')}
        </Button>

        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
          <ShieldCheck size={14} className="text-[var(--color-success)]" aria-hidden="true" />
          <span>{t('checkout.paymentProtectionBadge')}</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default CheckoutOrderSummary;
