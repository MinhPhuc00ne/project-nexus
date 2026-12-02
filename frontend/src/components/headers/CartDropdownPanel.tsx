import React from 'react';
import { ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../i18n/formatters';
import type { CartDropdownItem } from '@/features/cart/types/cart.types';
import SafeImage from '../common/SafeImage';
import { EmptyState } from '../ui';
import { ROUTES } from '../../routes/paths';

export type { CartDropdownItem };

interface CartDropdownPanelProps {
  isOpen: boolean;
  cartItems: CartDropdownItem[];
  onClose: () => void;
}

export const CartDropdownPanel: React.FC<CartDropdownPanelProps> = ({
  isOpen,
  cartItems,
  onClose,
}) => {
  const { t } = useTranslation('common');
  if (!isOpen) return null;

  return (
    <div className="animate-home-popover-enter motion-reduce:animate-none absolute right-0 top-[calc(100%+6px)] z-[1100] w-[380px] max-w-[calc(100vw-1rem)] overflow-hidden rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl">
      <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 py-3">
        <h4 className="m-0 text-sm font-bold text-[var(--text-primary)]">
          {t('header.cartTitle')}
        </h4>
        <span className="text-xs text-[var(--text-secondary)] tabular-nums">
          {t('header.cartItemsCount', { count: cartItems.length })}
        </span>
      </div>

      <div className="max-h-72 overflow-y-auto">
        {cartItems.length > 0 ? (
          cartItems.map((item) => {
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
              <Link
                key={item.id}
                to={`/product/${item.id}`}
                className="flex min-h-11 gap-3 border-b border-[var(--border-default)] px-4 py-3 transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)]"
                onClick={onClose}
              >
                {item.img && (
                  <SafeImage
                    src={item.img}
                    alt={cleanTitle}
                    aspectRatio="square"
                    containerClassName="size-[52px] shrink-0 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)]"
                  />
                )}

                <div className="min-w-0 flex-1">
                  <h5 className="mb-0.5 line-clamp-2 text-[13px] font-semibold text-[var(--text-primary)] hover:text-[var(--color-primary)]">
                    {cleanTitle}
                  </h5>

                  {hasSelections && (
                    <p className="mb-1 truncate text-[11px] text-[var(--text-muted)]">
                      {Object.entries(effectiveSelections)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' • ')}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-[var(--color-primary)] tabular-nums">
                      {typeof item.price === 'number' ? formatCurrency(item.price) : item.price}
                    </span>
                    {item.qty && (
                      <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                        x{item.qty}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })
        ) : (
          <EmptyState
            icon={<ShoppingCart className="size-5" aria-hidden="true" />}
            title={t('header.emptyCart')}
            className="border-0 bg-transparent px-4 py-6"
          />
        )}
      </div>

      {cartItems.length > 0 && (
        <div className="border-t border-[var(--border-default)] bg-[var(--bg-elevated)] p-3">
          <Link
            to={ROUTES.CART}
            className="flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-center text-xs font-bold text-white shadow-sm transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10"
            onClick={onClose}
          >
            {t('header.checkoutCart')}
          </Link>
        </div>
      )}
    </div>
  );
};

export default CartDropdownPanel;
