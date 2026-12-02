import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Store, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { formatCurrency } from '../../i18n/formatters';
import type { BuyerOrder } from '@/features/orders/services/orders';

interface OrderItemsSummaryProps {
  order: BuyerOrder;
}

export const OrderItemsSummary: React.FC<OrderItemsSummaryProps> = ({ order }) => {
  const { t } = useTranslation('commerce');
  const items = Array.isArray(order?.items) ? order.items : [];
  const rawSubtotal = items.reduce(
    (sum, item) => sum + Number(item?.unitPrice ?? 0) * (item?.quantity ?? 0),
    0,
  );
  const totalAmount = Number(order?.totalAmount ?? 0);
  const shippingFee = Math.max(0, totalAmount - rawSubtotal);

  return (
    <Card>
      <CardContent className="space-y-6 p-6">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 font-bold text-[var(--color-primary)]">
              <Store size={18} aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-[var(--text-primary)]">
                {order?.seller?.fullName || t('orders.itemsSummary.defaultShop')}
              </h4>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t('orders.itemsSummary.verifiedPartner')}
              </p>
            </div>
          </div>
          {order?.seller?.id && (
            <Link
              to={`/shop/${order.seller.id}`}
              className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-[var(--color-primary)] transition hover:underline sm:min-h-8"
            >
              <span>{t('orders.itemsSummary.viewShop')}</span>
              <ChevronRight size={13} aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="divide-y divide-[var(--border-default)]">
          {items.map((item) => {
            const title = item?.product?.title || t('orders.itemsSummary.defaultProductTitle');
            const thumbnail =
              item?.product?.thumbnail ||
              item?.product?.images?.[0]?.imageUrl ||
              item?.product?.images?.[0]?.url ||
              DEFAULT_IMAGE_FALLBACK;

            return (
              <div key={item?.id} className="flex items-center justify-between gap-4 py-4 text-xs">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <SafeImage
                    src={thumbnail}
                    fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                    alt={title}
                    aspectRatio="square"
                    loading="lazy"
                    containerClassName="size-14 shrink-0 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]"
                    className="h-full w-full object-contain p-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    {item?.product?.id ? (
                      <Link
                        to={`/product/${item.product.id}`}
                        className="line-clamp-1 font-bold text-[var(--text-primary)] transition hover:text-[var(--color-primary)]"
                      >
                        {title}
                      </Link>
                    ) : (
                      <span className="line-clamp-1 font-bold text-[var(--text-primary)]">
                        {title}
                      </span>
                    )}
                    {(() => {
                      const selections = (
                        item as unknown as { selections?: Record<string, string | number> }
                      ).selections;
                      if (!selections || Object.keys(selections).length === 0) return null;
                      return (
                        <p className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          {t('orders.itemsSummary.variantLabel')}{' '}
                          {Object.entries(selections)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(' • ')}
                        </p>
                      );
                    })()}
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                      {t('orders.itemsSummary.qtyLabel', { qty: item?.quantity ?? 1 })}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
                    {formatCurrency(Number(item?.unitPrice ?? 0) * (item?.quantity ?? 1))}
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)] tabular-nums">
                    {t('orders.itemsSummary.perItem', {
                      price: formatCurrency(Number(item?.unitPrice ?? 0)),
                    })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-2.5 border-t border-[var(--border-default)] pt-4 text-xs text-[var(--text-secondary)]">
          <div className="flex justify-between">
            <span>{t('orders.itemsSummary.subtotalMerchandise')}</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {formatCurrency(rawSubtotal)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>{t('orders.itemsSummary.ghnShipping')}</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {shippingFee > 0
                ? formatCurrency(shippingFee)
                : t('orders.itemsSummary.freeShipping')}
            </span>
          </div>
          <div className="flex items-baseline justify-between border-t border-[var(--border-default)] pt-3 text-[var(--text-primary)]">
            <span className="text-sm font-bold">{t('orders.itemsSummary.grandTotal')}</span>
            <span className="text-xl font-extrabold text-[var(--color-primary)] tabular-nums">
              {formatCurrency(totalAmount)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OrderItemsSummary;
