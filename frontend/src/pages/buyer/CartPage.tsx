import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ShoppingBag, ArrowRight, ChevronRight, Loader2 } from 'lucide-react';
import { Button, EmptyState, Skeleton } from '@/components/ui';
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
      try {
        const fetched = await fetchCart();
        if (isMounted) setItems(fetched);
      } catch (err) {
        console.error('Failed to load cart:', err);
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
  }, []);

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
    <div className="min-h-screen bg-[var(--bg-canvas)] py-8 text-[var(--text-primary)]">
      <div className="mx-auto max-w-[1280px] px-4">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{t('commerce:cart.continueShopping')}</span>
          </Button>
        </div>

        <h1 className="mb-6 flex items-center gap-3 text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
          <ShoppingBag className="text-[var(--color-primary)]" size={28} aria-hidden="true" />
          <span>{t('commerce:cart.heading', { count: totalQuantity })}</span>
          {loading && items.length > 0 && (
            <Loader2
              size={18}
              className="ml-2 animate-spin text-[var(--text-muted)] motion-reduce:animate-none"
              aria-hidden="true"
            />
          )}
        </h1>

        {loading && items.length === 0 ? (
          <div
            role="status"
            aria-busy="true"
            aria-label={t('commerce:cart.loading')}
            className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
          >
            <span className="sr-only">{t('commerce:cart.loading')}</span>
            <div className="space-y-4 lg:col-span-8">
              <Skeleton variant="rectangular" className="h-12 rounded-xl" />
              <Skeleton variant="card" className="h-32 rounded-xl" />
              <Skeleton variant="card" className="h-32 rounded-xl" />
            </div>
            <div className="space-y-4 lg:col-span-4">
              <Skeleton variant="card" className="h-28 rounded-xl" />
              <Skeleton variant="card" className="h-64 rounded-xl" />
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="mx-auto my-8 max-w-xl">
            <EmptyState
              icon={<ShoppingBag size={28} aria-hidden="true" />}
              title={t('commerce:cart.empty')}
              description={t('commerce:cart.emptyDesc')}
              action={
                <Link
                  to="/search"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3 text-sm font-bold text-white shadow transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
                >
                  <span>{t('commerce:cart.browseProducts')}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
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
    </div>
  );
}
