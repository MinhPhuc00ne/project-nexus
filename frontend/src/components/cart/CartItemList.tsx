import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Trash2, Minus, Plus, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Badge, Button, Card, Checkbox } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { formatCurrency } from '../../i18n/formatters';
import type { CartItem } from '@/features/cart/types/cart.types';

interface CartItemListProps {
  items: CartItem[];
  isAllSelected: boolean;
  onToggleSelectAll: (checked: boolean) => void;
  onToggleSelectItem: (id: string | number) => void;
  onUpdateQty: (id: string | number, qty: number) => void;
  onRemoveItem: (id: string | number) => void;
}

export const CartItemList: React.FC<CartItemListProps> = ({
  items,
  isAllSelected,
  onToggleSelectAll,
  onToggleSelectItem,
  onUpdateQty,
  onRemoveItem,
}) => {
  const { t } = useTranslation('commerce');
  return (
    <div className="space-y-4 lg:col-span-8">
      <Card className="flex items-center justify-between px-5 py-3 text-xs font-bold text-[var(--text-secondary)]">
        <Checkbox
          checked={isAllSelected}
          onChange={(e) => onToggleSelectAll(e.target.checked)}
          aria-label={t('cart.selectAllAria')}
          label={
            <span className="tabular-nums">{t('cart.selectAll', { count: items.length })}</span>
          }
        />
        <div className="hidden items-center gap-12 pr-6 sm:flex">
          <span className="w-24 text-right">{t('cart.unitPrice')}</span>
          <span className="w-24 text-center">{t('cart.quantity')}</span>
          <span className="w-28 text-right">{t('cart.amount')}</span>
          <span className="w-8" />
        </div>
      </Card>

      <Card className="divide-y divide-[var(--border-default)] overflow-hidden">
        {items.map((item) => {
          const targetUrl = item.productId ? `/product/${item.productId}` : `/product/${item.id}`;

          const match = item.name.match(/\s*\((.*?)\)$/);
          const cleanTitle = match ? item.name.replace(/\s*\([^)]*\)$/, '').trim() : item.name;

          const effectiveSelections: Record<string, string> = { ...(item.selections || {}) };
          if (Object.keys(effectiveSelections).length === 0 && match && match[1]) {
            const parts = match[1].split(/,\s*/);
            for (const part of parts) {
              const [k, v] = part.split(/:\s*/);
              if (k && v) {
                effectiveSelections[k.trim()] = v.trim();
              }
            }
          }
          const selectionEntries = Object.entries(effectiveSelections);
          const hasSelections = selectionEntries.length > 0;

          return (
            <div
              key={item.id}
              className={`flex flex-col gap-3 p-5 transition ${
                item.isOutOfStock ? 'bg-red-500/8 opacity-80' : 'hover:bg-[var(--bg-elevated)]/40'
              }`}
            >
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <Checkbox
                    checked={Boolean(item.selected)}
                    disabled={item.isOutOfStock}
                    onChange={() => onToggleSelectItem(item.id)}
                    aria-label={t('cart.selectItemAria', { name: cleanTitle })}
                  />
                  <Link
                    to={targetUrl}
                    className="shrink-0 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]"
                  >
                    <SafeImage
                      src={item.img}
                      fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                      alt={cleanTitle}
                      aspectRatio="square"
                      loading="lazy"
                      containerClassName="size-16"
                      className="h-full w-full object-contain p-1"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    {item.shopName && (
                      <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                        {item.shopName}
                      </span>
                    )}
                    <Link
                      to={targetUrl}
                      className="line-clamp-2 text-xs font-bold text-[var(--text-primary)] transition hover:text-[var(--color-primary)]"
                    >
                      {cleanTitle}
                    </Link>
                    <div className="mt-1.5">
                      {item.isOutOfStock ? (
                        <Badge variant="danger" size="sm">
                          {t('cart.outOfStockBadge')}
                        </Badge>
                      ) : item.isStockInsufficient ? (
                        <Badge variant="warning" size="sm" className="tabular-nums">
                          {t('cart.lowStockBadge', { count: item.availableQty })}
                        </Badge>
                      ) : hasSelections ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                            {t('cart.variantLabel')}
                          </span>
                          {selectionEntries.map(([key, val]) => (
                            <span
                              key={key}
                              className="inline-flex items-center rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                            >
                              <span className="mr-1 text-[var(--text-muted)]">{key}:</span>
                              <span className="font-bold text-[var(--text-primary)]">{val}</span>
                            </span>
                          ))}
                          <span className="ml-1 text-[11px] font-medium text-[var(--color-success)]">
                            {t('cart.escrowBadge')}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {t('cart.standardVariant')}
                          </span>
                          <Link
                            to={targetUrl}
                            className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline"
                          >
                            {t('cart.chooseVariant')}
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex w-full items-center justify-between gap-4 border-t border-[var(--border-default)] pt-3 sm:w-auto sm:justify-end sm:gap-6 sm:border-t-0 sm:pt-0">
                  <div className="w-24 text-left sm:text-right">
                    <span className="block text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatCurrency(Number(item.price))}
                    </span>
                    {item.hasPriceChanged && item.priceAtAdded && (
                      <span className="block text-[10px] text-[var(--text-muted)] line-through tabular-nums">
                        {formatCurrency(Number(item.priceAtAdded))}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center overflow-hidden rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)]">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, item.qty - 1)}
                      aria-label={t('cart.decreaseQtyAria', { name: cleanTitle })}
                      className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-[var(--text-secondary)] transition hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
                    >
                      <Minus size={12} aria-hidden="true" />
                    </button>
                    <span className="w-8 bg-[var(--bg-surface)] py-1.5 text-center text-xs font-bold text-[var(--text-primary)] tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      disabled={item.availableQty !== undefined && item.qty >= item.availableQty}
                      onClick={() => onUpdateQty(item.id, item.qty + 1)}
                      aria-label={t('cart.increaseQtyAria', { name: cleanTitle })}
                      className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-[var(--text-secondary)] transition hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-8 sm:min-w-8"
                    >
                      <Plus size={12} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="w-28 text-right text-sm font-extrabold text-[var(--color-primary)] tabular-nums">
                    {formatCurrency(Number(item.price * item.qty))}
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`${t('cart.removeItemTitle')}: ${cleanTitle}`}
                    title={t('cart.removeItemTitle')}
                    className="text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--color-danger)]"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </Button>
                </div>
              </div>

              {item.hasPriceChanged && (
                <div className="flex items-center gap-2 rounded-lg border border-[var(--color-warning)]/35 bg-amber-500/12 px-3 py-1.5 text-[11px] text-amber-800 dark:text-amber-300 tabular-nums">
                  <AlertTriangle
                    size={14}
                    className="shrink-0 text-[var(--color-warning)]"
                    aria-hidden="true"
                  />
                  <span>
                    {t('cart.priceChanged', {
                      from: formatCurrency(Number(item.priceAtAdded)),
                      to: formatCurrency(Number(item.price)),
                    })}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </Card>

      <div className="flex items-start gap-3 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-4 text-xs text-[var(--text-primary)]">
        <ShieldCheck
          size={20}
          className="mt-0.5 shrink-0 text-[var(--color-primary)]"
          aria-hidden="true"
        />
        <div>
          <h4 className="mb-0.5 font-bold">{t('cart.escrowBannerTitle')}</h4>
          <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {t('cart.escrowBannerDesc')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default CartItemList;
