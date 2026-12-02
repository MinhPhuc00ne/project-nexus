import { useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Tag, Check, ArrowRight, Truck, ShieldCheck, X } from 'lucide-react';
import { Button, Card, CardContent, Input } from '@/components/ui';
import { formatCurrency } from '../../i18n/formatters';
import type { CartItem } from '@/features/cart/services/cart';

interface CartOrderSummaryProps {
  selectedItems: CartItem[];
  rawSubtotal: number;
  grandTotal: number;
  shippingFee: number | null;
  isQuotingShipping: boolean;
  shippingQuoteFailed: boolean;
  hasDeliveryAddress: boolean;
  appliedVoucher: { code: string; discount: number } | null;
  onApplyVoucher: (code: string) => void;
  onRemoveVoucher: () => void;
  onProceedCheckout: () => void;
}

export default function CartOrderSummary({
  selectedItems,
  rawSubtotal,
  grandTotal,
  shippingFee,
  isQuotingShipping,
  shippingQuoteFailed,
  hasDeliveryAddress,
  appliedVoucher,
  onApplyVoucher,
  onRemoveVoucher,
  onProceedCheckout,
}: CartOrderSummaryProps) {
  const { t } = useTranslation('commerce');
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherError, setVoucherError] = useState('');

  const selectedQuantity = selectedItems.reduce((sum, i) => sum + i.qty, 0);

  let shippingFeeDisplay: ReactNode;
  if (appliedVoucher?.code === 'FREESHIP') {
    shippingFeeDisplay = (
      <span className="font-semibold text-[var(--color-success)]">{t('cart.freeShipping')}</span>
    );
  } else if (isQuotingShipping) {
    shippingFeeDisplay = (
      <span className="font-medium italic text-[var(--text-muted)]">
        {t('checkout.calculatingGhn')}
      </span>
    );
  } else if (shippingFee !== null) {
    shippingFeeDisplay = (
      <span className="font-semibold text-[var(--text-primary)] tabular-nums">
        {formatCurrency(shippingFee)}
      </span>
    );
  } else if (shippingQuoteFailed) {
    shippingFeeDisplay = (
      <span className="max-w-[55%] text-right font-medium text-[var(--color-danger)]">
        {t('cart.shippingQuoteFailed')}
      </span>
    );
  } else {
    shippingFeeDisplay = (
      <span className="max-w-[55%] text-right font-medium text-[var(--text-muted)]">
        {hasDeliveryAddress
          ? t('cart.selectItemsForShippingQuote')
          : t('cart.shippingAddressNeeded')}
      </span>
    );
  }

  const totalNote =
    shippingFee !== null || appliedVoucher?.code === 'FREESHIP'
      ? t('cart.shippingIncluded')
      : t('cart.ghnFeeExcluded');

  const handleSubmitVoucher = (e: FormEvent) => {
    e.preventDefault();
    const code = voucherCode.trim().toUpperCase();
    setVoucherError('');
    if (!code) {
      setVoucherError(t('cart.voucherEmptyError'));
      return;
    }
    if (code === 'NEXUS500K' || code === 'FREESHIP') {
      onApplyVoucher(code);
      setVoucherCode('');
    } else {
      setVoucherError(t('cart.voucherInvalidError'));
    }
  };

  return (
    <div className="space-y-4 lg:col-span-4">
      <Card>
        <CardContent className="p-5">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            <Tag size={15} className="text-[var(--color-primary)]" aria-hidden="true" />
            <span>{t('cart.voucherTitle')}</span>
          </h3>

          <form onSubmit={handleSubmitVoucher} className="mb-2 flex gap-2">
            <Input
              type="text"
              value={voucherCode}
              onChange={(e) => {
                setVoucherCode(e.target.value);
                if (voucherError) setVoucherError('');
              }}
              aria-label={t('cart.voucherTitle')}
              placeholder={t('cart.voucherPlaceholder')}
              error={Boolean(voucherError)}
              className="flex-1 text-xs font-semibold uppercase"
            />
            <Button type="submit" variant="secondary" className="shrink-0 font-bold">
              {t('cart.applyVoucher')}
            </Button>
          </form>

          {voucherError && (
            <p role="alert" className="text-[11px] font-medium text-[var(--color-danger)]">
              {voucherError}
            </p>
          )}
          {appliedVoucher && (
            <div className="mt-2 flex items-center justify-between rounded-lg border border-[var(--color-success)]/35 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-800 dark:text-emerald-300">
              <span className="flex items-center gap-1 font-bold tabular-nums">
                <Check size={13} aria-hidden="true" /> {appliedVoucher.code} (-
                {formatCurrency(Number(appliedVoucher.discount))})
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onRemoveVoucher}
                aria-label={t('cart.removeVoucherAria')}
                className="text-[var(--text-muted)] hover:text-[var(--color-danger)]"
              >
                <X size={14} aria-hidden="true" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <h3 className="border-b border-[var(--border-default)] pb-3 text-sm font-bold text-[var(--text-primary)]">
            {t('cart.orderSummaryTitle')}
          </h3>

          <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
            <div className="flex justify-between">
              <span className="tabular-nums">
                {t('cart.subtotalSelected', { count: selectedQuantity })}
              </span>
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {formatCurrency(Number(rawSubtotal))}
              </span>
            </div>

            {appliedVoucher && (
              <div className="flex justify-between text-[var(--color-success)]">
                <span>{t('cart.voucherDiscount')}</span>
                <span className="font-bold tabular-nums">
                  -{formatCurrency(Number(appliedVoucher.discount))}
                </span>
              </div>
            )}

            <div className="flex justify-between gap-2">
              <span>{t('cart.ghnShippingFee')}</span>
              {shippingFeeDisplay}
            </div>
          </div>

          <div className="flex items-baseline justify-between border-t border-[var(--border-default)] pt-3">
            <span className="text-sm font-bold text-[var(--text-primary)]">
              {t('checkout.total')}:
            </span>
            <div className="text-right">
              <div className="text-2xl font-extrabold text-[var(--color-primary)] tabular-nums">
                {formatCurrency(Number(grandTotal))}
              </div>
              <span className="block text-[10px] text-[var(--text-muted)]">{totalNote}</span>
            </div>
          </div>

          <Button
            type="button"
            size="lg"
            disabled={selectedItems.length === 0}
            onClick={onProceedCheckout}
            className="w-full font-bold tabular-nums"
          >
            <span>{t('cart.proceedCheckoutCount', { count: selectedQuantity })}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Button>

          <div className="flex items-center justify-center gap-4 pt-2 text-xs text-[var(--text-secondary)]">
            <span className="flex items-center gap-1">
              <Truck size={14} className="text-[var(--color-primary)]" aria-hidden="true" />{' '}
              {t('cart.ghnInspection')}
            </span>
            <span aria-hidden="true">•</span>
            <span className="flex items-center gap-1">
              <ShieldCheck size={14} className="text-[var(--color-success)]" aria-hidden="true" />{' '}
              {t('cart.escrow100')}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
