import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Loader2,
  ShoppingBag,
} from 'lucide-react';
import { Button, buttonVariants, EmptyState, Skeleton } from '@/components/ui';
import BuyerPageHeader from '@/components/buyer/BuyerPageHeader';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '../../lib/apiErrors';
import {
  getCartItems,
  fetchCart,
  updateCartQty,
  removeFromCart,
  toggleSelectItem,
  toggleSelectAll,
  type CartItem,
} from '@/features/cart/services/cart';
import { getAddresses } from '@/features/account/services/address';
import CheckoutModal from '../../components/cart/CheckoutModal';
import CartOrderSummary from '../../components/cart/CartOrderSummary';
import CartItemList from '../../components/cart/CartItemList';
import { getStoredToken } from '@/features/auth/services/auth';
import {
  getCheckoutQuoteApi,
  type ShippingAddressInput as DeliveryAddress,
} from '@/features/orders/services/orders';

export type { DeliveryAddress };

export default function CartPage() {
  const { t } = useTranslation(['commerce', 'common']);
  const navigate = useNavigate();
  const toast = useToast();
  const [items, setItems] = useState<CartItem[]>(() => getCartItems());
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadRevision, setLoadRevision] = useState(0);
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discount: number } | null>(
    null,
  );
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [pendingRemoveItem, setPendingRemoveItem] = useState<CartItem | null>(null);
  const [removingItem, setRemovingItem] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddress | null>(null);
  const [shippingQuote, setShippingQuote] = useState<number | null>(null);
  const [isQuotingShipping, setIsQuotingShipping] = useState(false);
  const [shippingQuoteFailed, setShippingQuoteFailed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const handleCartSync = () => setItems(getCartItems());
    window.addEventListener('nexus:cart-change', handleCartSync);
    window.addEventListener('storage', handleCartSync);

    const loadData = async () => {
      setLoading(true);
      setLoadFailed(false);
      try {
        const fetched = await fetchCart({ force: loadRevision > 0 });
        if (isMounted) setItems(fetched);
      } catch (err) {
        console.error('Failed to load cart:', err);
        if (isMounted) setLoadFailed(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    void loadData();

    return () => {
      isMounted = false;
      window.removeEventListener('nexus:cart-change', handleCartSync);
      window.removeEventListener('storage', handleCartSync);
    };
  }, [loadRevision]);

  useEffect(() => {
    if (!getStoredToken()) return;
    let isMounted = true;
    getAddresses()
      .then((addresses) => {
        if (!isMounted) return;
        const address = addresses.find((item) => item.isDefault) || addresses[0];
        if (address) {
          setDeliveryAddress({
            recipientName: address.recipientName,
            phone: address.phone,
            city: address.city,
            district: address.district || '',
            ward: address.ward || '',
            street: address.street,
          });
        }
      })
      .catch((err: unknown) => {
        console.error('Failed to load default address for shipping quote:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const showToast = (msg: string, variant: 'success' | 'error' = 'success') => {
    toast[variant](msg);
  };

  const selectedItems = useMemo(() => items.filter((i) => i.selected), [items]);
  const totalQuantity = items.reduce((sum, i) => sum + i.qty, 0);
  const rawSubtotal = selectedItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discountAmount = appliedVoucher ? appliedVoucher.discount : 0;
  const isFreeShipping = appliedVoucher?.code === 'FREESHIP';
  const effectiveShippingFee = isFreeShipping ? 0 : shippingQuote;
  const grandTotal = Math.max(0, rawSubtotal - discountAmount) + (effectiveShippingFee ?? 0);
  const isAllSelected = items.length > 0 && selectedItems.length === items.length;

  useEffect(() => {
    if (selectedItems.length === 0 || !deliveryAddress || isFreeShipping) {
      setShippingQuote(null);
      setIsQuotingShipping(false);
      setShippingQuoteFailed(false);
      return;
    }

    let isCurrent = true;
    setShippingQuote(null);
    setIsQuotingShipping(true);
    setShippingQuoteFailed(false);
    getCheckoutQuoteApi({
      shippingAddress: deliveryAddress,
      itemIds: selectedItems.map((item) => String(item.id)),
    })
      .then((quote) => {
        if (isCurrent) setShippingQuote(quote.totalShippingFee);
      })
      .catch((err: unknown) => {
        console.error('Failed to calculate shipping fee in cart:', err);
        if (isCurrent) setShippingQuoteFailed(true);
      })
      .finally(() => {
        if (isCurrent) setIsQuotingShipping(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [deliveryAddress, isFreeShipping, selectedItems]);

  const handleUpdateQty = async (id: string | number, qty: number) => {
    if (qty <= 0) {
      const target = items.find((item) => String(item.id) === String(id)) ?? null;
      if (target) {
        setPendingRemoveItem(target);
      }
      return;
    }
    try {
      await updateCartQty(id, qty);
    } catch (err) {
      showToast(toUserErrorMessage(err, t('commerce:cart.updateFailed')), 'error');
    }
  };

  const handleRequestRemove = (id: string | number) => {
    const target = items.find((item) => String(item.id) === String(id)) ?? null;
    if (target) {
      setPendingRemoveItem(target);
    }
  };

  const handleConfirmRemove = async () => {
    if (!pendingRemoveItem || removingItem) return;
    setRemovingItem(true);
    try {
      await removeFromCart(pendingRemoveItem.id);
      showToast(t('commerce:cart.removedToast'));
      setPendingRemoveItem(null);
    } catch (err) {
      showToast(toUserErrorMessage(err, t('commerce:cart.removeFailed')), 'error');
    } finally {
      setRemovingItem(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] py-6 text-[var(--text-primary)] sm:py-8">
      <div className="storefront-container space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label={t('commerce:checkout.cartBreadcrumbAria')}
            className="flex items-center gap-2 text-xs text-[var(--text-muted)]"
          >
            <Link to="/" className="transition hover:text-[var(--color-primary)]">
              {t('common:nav.home')}
            </Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span className="font-semibold text-[var(--text-primary)]">
              {t('commerce:cart.title')}
            </span>
          </nav>
          <Link to="/search" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{t('commerce:cart.continueShopping')}</span>
          </Link>
        </div>

        <BuyerPageHeader
          title={t('commerce:cart.heading', { count: totalQuantity })}
          description={t('commerce:cart.pageDescription')}
          icon={<ShoppingBag size={22} />}
          actions={
            loading &&
            items.length > 0 && (
              <span
                role="status"
                className="flex items-center gap-2 text-sm text-[var(--text-muted)]"
              >
                <Loader2
                  size={16}
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                {t('commerce:cart.loading')}
              </span>
            )
          }
        />

        {loadFailed && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-danger)]/40 bg-red-500/12 p-4 text-sm text-red-700 dark:text-red-300"
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
              {t('commerce:cart.loadFailed')}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLoadRevision((current) => current + 1)}
            >
              {t('common:actions.retry')}
            </Button>
          </div>
        )}

        {items.length === 0 ? (
          loading ? (
            <div
              role="status"
              aria-busy="true"
              aria-label={t('commerce:cart.loading')}
              className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"
            >
              <span className="sr-only">{t('commerce:cart.loading')}</span>
              <div className="space-y-4">
                <Skeleton variant="rectangular" className="h-12 rounded-xl" />
                <Skeleton variant="card" className="h-32 rounded-xl" />
                <Skeleton variant="card" className="h-32 rounded-xl" />
              </div>
              <div className="space-y-4">
                <Skeleton variant="card" className="h-28 rounded-xl" />
                <Skeleton variant="card" className="h-64 rounded-xl" />
              </div>
            </div>
          ) : (
            !loadFailed && (
              <div className="mx-auto my-8 max-w-xl">
                <EmptyState
                  icon={<ShoppingBag size={28} aria-hidden="true" />}
                  title={t('commerce:cart.empty')}
                  description={t('commerce:cart.emptyDesc')}
                  action={
                    <Link
                      to="/search"
                      className={buttonVariants({ size: 'lg', className: 'gap-2 font-bold' })}
                    >
                      <span>{t('commerce:cart.browseProducts')}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  }
                />
              </div>
            )
          )
        ) : (
          <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
            <CartItemList
              items={items}
              isAllSelected={isAllSelected}
              onToggleSelectAll={toggleSelectAll}
              onToggleSelectItem={toggleSelectItem}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRequestRemove}
            />

            <CartOrderSummary
              selectedItems={selectedItems}
              rawSubtotal={rawSubtotal}
              grandTotal={grandTotal}
              shippingFee={effectiveShippingFee}
              isQuotingShipping={isQuotingShipping}
              shippingQuoteFailed={shippingQuoteFailed}
              hasDeliveryAddress={Boolean(deliveryAddress)}
              appliedVoucher={appliedVoucher}
              onApplyVoucher={(code) => {
                if (code === 'NEXUS500K') {
                  setAppliedVoucher({ code: 'NEXUS500K', discount: 500000 });
                  showToast(t('commerce:cartExtra.voucher500kApplied'));
                } else if (code === 'FREESHIP') {
                  setAppliedVoucher({ code: 'FREESHIP', discount: 150000 });
                  showToast(t('commerce:cartExtra.voucherFreeshipApplied'));
                }
              }}
              onRemoveVoucher={() => setAppliedVoucher(null)}
              onProceedCheckout={() => {
                if (!getStoredToken()) {
                  navigate('/login', { state: { from: '/cart' } });
                  return;
                }
                const hasOutOfStock = selectedItems.some((i) => i.isOutOfStock);
                if (hasOutOfStock) {
                  showToast(t('commerce:cart.outOfStockError'), 'error');
                  return;
                }
                const hasInsufficient = selectedItems.some((i) => i.isStockInsufficient);
                if (hasInsufficient) {
                  showToast(t('commerce:cart.insufficientStockError'), 'error');
                  return;
                }
                setShowCheckoutModal(true);
              }}
            />
          </div>
        )}
      </div>

      <CheckoutModal
        isOpen={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        onCheckoutSuccess={() => setItems([])}
        selectedItems={selectedItems}
        shippingFee={effectiveShippingFee ?? 30000}
        grandTotal={effectiveShippingFee === null ? grandTotal + 30000 : grandTotal}
        showToast={showToast}
      />

      <ConfirmDialog
        open={Boolean(pendingRemoveItem)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !removingItem) {
            setPendingRemoveItem(null);
          }
        }}
        title={t('commerce:cart.confirmRemoveTitle')}
        description={t('commerce:cart.confirmRemoveDesc', {
          name: pendingRemoveItem?.name ?? '',
        })}
        confirmLabel={t('commerce:cart.confirmRemoveAction')}
        variant="destructive"
        loading={removingItem}
        onConfirm={handleConfirmRemove}
      />
    </main>
  );
}
