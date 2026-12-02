import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Trash2, Minus, Plus, ShieldCheck, AlertTriangle, Store } from 'lucide-react';
import { Badge, Button, Checkbox } from '@/components/ui';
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
  const selectedCount = items.filter((item) => item.selected).length;

  return (
    <div className="min-w-0 space-y-4">
      <div className="nexus-panel flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <Checkbox
          checked={isAllSelected}
          ref={(node) => {
            if (node) node.indeterminate = selectedCount > 0 && !isAllSelected;
          }}
          onChange={(e) => onToggleSelectAll(e.target.checked)}
          aria-label={t('cart.selectAllAria')}
          label={
            <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {t('cart.selectAll', { count: items.length })}
            </span>
          }
        />
        <span className="rounded-lg bg-[var(--color-primary)]/10 px-2.5 py-1 text-xs font-medium tabular-nums text-[var(--color-primary)]">
          {t('cart.selectedItems', { count: selectedCount })}
        </span>
      </div>

      {items.map((item) => {
        const targetUrl = `/product/${item.productId || item.id}`;
        const match = item.name.match(/\s*\((.*?)\)$/);
        const cleanTitle = match ? item.name.replace(/\s*\([^)]*\)$/, '').trim() : item.name;

        const effectiveSelections: Record<string, string> = { ...(item.selections || {}) };
        if (Object.keys(effectiveSelections).length === 0 && match?.[1]) {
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
          <article
            key={item.id}
            aria-label={cleanTitle}
            className={`nexus-panel min-w-0 p-4 transition-colors sm:p-5 ${
              item.selected ? 'border-[var(--color-primary)]/35' : ''
            } ${item.isOutOfStock ? 'bg-red-500/8 opacity-85' : ''}`}
          >
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="mt-1">
                <Checkbox
                  checked={Boolean(item.selected)}
                  disabled={Boolean(item.isOutOfStock && !item.selected)}
                  onChange={() => onToggleSelectItem(item.id)}
                  aria-label={t('cart.selectItem', { name: cleanTitle })}
                />
              </div>
              <Link
                to={targetUrl}
                className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2 sm:size-24"
              >
                <SafeImage
                  src={item.img}
                  fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                  alt={cleanTitle}
                  aspectRatio="square"
                  loading="lazy"
                  containerClassName="size-full"
                  className="size-full object-contain"
                />
              </Link>
              <div className="min-w-0 flex-1 space-y-2">
                {item.shopName && (
                  <p className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <Store size={13} className="shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.shopName}</span>
                  </p>
                )}
                <Link
                  to={targetUrl}
                  className="block text-sm font-semibold leading-relaxed text-[var(--text-primary)] transition-colors hover:text-[var(--color-primary)] sm:text-base"
                >
                  {cleanTitle}
                </Link>
                {hasSelections && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectionEntries.map(([key, value]) => (
                      <span
                        key={key}
                        className="rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-muted)]"
                      >
                        {key}:{' '}
                        <span className="font-medium text-[var(--text-primary)]">{value}</span>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
                  <span className="text-xs text-[var(--text-muted)]">{t('cart.unitPrice')}</span>
                  <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {formatCurrency(Number(item.price))}
                  </span>
                  {item.hasPriceChanged && item.priceAtAdded !== undefined && (
                    <span className="text-xs tabular-nums text-[var(--text-muted)] line-through">
                      {formatCurrency(Number(item.priceAtAdded))}
                    </span>
                  )}
                </div>
                {item.isOutOfStock && (
                  <Badge variant="danger" size="sm">
                    {t('cart.outOfStockBadge')}
                  </Badge>
                )}
                {!item.isOutOfStock && item.isStockInsufficient && (
                  <Badge variant="warning" size="sm" className="tabular-nums">
                    {t('cart.lowStockBadge', { count: item.availableQty })}
                  </Badge>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-default)] pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {t('cart.quantity')}
                </span>
                <div
                  role="group"
                  aria-label={t('cart.quantityFor', { name: cleanTitle })}
                  className="inline-flex items-center overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]"
                >
                  <button
                    type="button"
                    aria-label={t('cart.decreaseQuantity', { name: cleanTitle })}
                    disabled={item.qty <= 1 || Boolean(item.isOutOfStock)}
                    onClick={() => onUpdateQty(item.id, item.qty - 1)}
                    className="grid size-11 place-items-center text-[var(--text-secondary)] transition hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-30 sm:size-10"
                  >
                    <Minus size={15} aria-hidden="true" />
                  </button>
                  <span
                    aria-live="polite"
                    className="min-w-9 bg-[var(--bg-surface)] px-1 py-2 text-center text-sm font-semibold tabular-nums text-[var(--text-primary)]"
                  >
                    {item.qty}
                  </span>
                  <button
                    type="button"
                    aria-label={t('cart.increaseQuantity', { name: cleanTitle })}
                    disabled={
                      Boolean(item.isOutOfStock) ||
                      (item.availableQty !== undefined && item.qty >= item.availableQty)
                    }
                    onClick={() => onUpdateQty(item.id, item.qty + 1)}
                    className="grid size-11 place-items-center text-[var(--text-secondary)] transition hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-30 sm:size-10"
                  >
                    <Plus size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="ml-auto flex items-center gap-3 sm:gap-5">
                <div className="text-right">
                  <p className="text-xs text-[var(--text-muted)]">{t('cart.amount')}</p>
                  <p className="mt-1 text-base font-semibold tabular-nums text-[var(--color-primary)] sm:text-lg">
                    {formatCurrency(Number(item.price * item.qty))}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemoveItem(item.id)}
                  aria-label={t('cart.removeItem', { name: cleanTitle })}
                  title={t('cart.removeItemTitle')}
                  className="text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--color-danger)]"
                >
                  <Trash2 size={17} aria-hidden="true" />
                </Button>
              </div>
            </div>

            {item.hasPriceChanged && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--color-warning)]/35 bg-amber-500/12 p-3 text-xs leading-relaxed tabular-nums text-amber-800 dark:text-amber-300"
              >
                <AlertTriangle
                  size={16}
                  className="mt-0.5 shrink-0 text-[var(--color-warning)]"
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
          </article>
        );
      })}

      <div className="flex items-start gap-3 rounded-2xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-4 sm:p-5">
        <ShieldCheck
          size={22}
          className="mt-0.5 shrink-0 text-[var(--color-primary)]"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            {t('cart.escrowBannerTitle')}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {t('cart.escrowBannerDesc')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default CartItemList;
