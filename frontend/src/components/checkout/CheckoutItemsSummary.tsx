import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../i18n/formatters';
import type { CartItem } from '@/features/cart/services/cart';

export interface CheckoutItemsSummaryProps {
  items: CartItem[];
  itemsSubtotal: number;
  shippingFee: number;
  grandTotal: number;
  isCalculatingFee?: boolean;
}

export const CheckoutItemsSummary: React.FC<CheckoutItemsSummaryProps> = ({
  items,
  itemsSubtotal,
  shippingFee,
  grandTotal,
  isCalculatingFee = false,
}) => {
  const { t } = useTranslation('commerce');
  return (
    <div className="space-y-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 text-xs">
      <div className="flex justify-between border-b border-[var(--border-default)] pb-2 font-bold text-[var(--text-primary)]">
        <span className="tabular-nums">{t('checkout.itemsToPay', { count: items.length })}</span>
        <span>{t('checkout.lineTotal')}</span>
      </div>
      <div className="max-h-36 divide-y divide-[var(--border-default)] overflow-y-auto">
        {items.map((item) => {
          const match = item.name.match(/\s*\((.*?)\)$/);
          const cleanTitle = match ? item.name.replace(/\s*\([^)]*\)$/, '').trim() : item.name;
          const effectiveSelections: Record<string, string> = { ...(item.selections || {}) };
          if (Object.keys(effectiveSelections).length === 0 && match && match[1]) {
            const parts = match[1].split(/,\s*/);
            for (const part of parts) {
              const [k, v] = part.split(/:\s*/);
              if (k && v) effectiveSelections[k.trim()] = v.trim();
            }
          }
          const hasSelections = Object.keys(effectiveSelections).length > 0;

          return (
            <div key={item.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0 flex-1">
                <span className="line-clamp-1 font-medium text-[var(--text-primary)]">
                  {cleanTitle}{' '}
                  <span className="text-[var(--text-muted)] tabular-nums">x{item.qty}</span>
                </span>
                {hasSelections && (
                  <span className="block truncate text-[10px] text-[var(--text-muted)]">
                    {Object.entries(effectiveSelections)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(' • ')}
                  </span>
                )}
              </div>
              <span className="shrink-0 font-bold text-[var(--text-primary)] tabular-nums">
                {formatCurrency(Number(item.price) * item.qty)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="space-y-1 border-t border-[var(--border-default)] pt-2 text-[var(--text-secondary)]">
        <div className="flex justify-between">
          <span>{t('checkout.itemsSubtotal')}</span>
          <span className="font-semibold text-[var(--text-primary)] tabular-nums">
            {formatCurrency(Number(itemsSubtotal))}
          </span>
        </div>
        <div className="flex justify-between">
          <span>{t('checkout.ghnShippingLabel')}</span>
          <span className="font-semibold text-[var(--text-primary)] tabular-nums">
            {isCalculatingFee ? (
              <span className="italic text-[var(--text-muted)]">
                {t('checkout.calculatingGhn')}
              </span>
            ) : shippingFee === 0 ? (
              <span className="font-bold text-[var(--color-success)]">
                {t('cart.freeShipping')}
              </span>
            ) : (
              formatCurrency(Number(shippingFee))
            )}
          </span>
        </div>
      </div>
      <div className="flex items-baseline justify-between border-t border-[var(--border-default)] pt-2 font-bold">
        <span className="text-[var(--text-primary)]">{t('checkout.total')}:</span>
        <span className="text-base font-extrabold text-[var(--color-primary)] tabular-nums">
          {isCalculatingFee ? (
            <span className="text-xs font-medium italic text-[var(--text-muted)]">
              {t('checkout.calculating')}
            </span>
          ) : (
            formatCurrency(Number(grandTotal))
          )}
        </span>
      </div>
    </div>
  );
};

export default CheckoutItemsSummary;
