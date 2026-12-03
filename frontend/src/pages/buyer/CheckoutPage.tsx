import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingBag, ArrowLeft, ChevronRight, Package } from 'lucide-react';
import { Card, CardContent, EmptyState, Skeleton } from '@/components/ui';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { fetchCart, type CartItem } from '@/features/cart/services/cart';
import { getAddresses, createAddress, type UserAddress } from '@/features/account/services/address';
import {
  checkoutApi,
  getCheckoutQuoteApi,
  type PayosPaymentInfo,
  type BuyerOrder,
  type ShippingAddressInput,
  type CheckoutPaymentMethodType,
} from '@/features/orders/services/orders';
import { getStoredToken } from '@/features/auth/services/auth';
import CheckoutSuccessCard from '../../components/checkout/CheckoutSuccessCard';
import CheckoutAddressSection from '../../components/checkout/CheckoutAddressSection';
import CheckoutPaymentMethod from '../../components/checkout/CheckoutPaymentMethod';
import CheckoutOrderSummary from '../../components/checkout/CheckoutOrderSummary';

const FALLBACK_SHIPPING_FEE = 30000;

export default function CheckoutPage() {
  const { t } = useTranslation(['commerce', 'common']);
  const navigate = useNavigate();
  const toast = useToast();

  const [items, setItems] = useState<CartItem[]>([]);
  const [loadingCart, setLoadingCart] = useState(true);

  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [customAddress, setCustomAddress] = useState<ShippingAddressInput>({
    recipientName: '',
    phone: '',
    city: 'TP. Hồ Chí Minh',
    district: '',
    ward: '',
    street: '',
  });

  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethodType>('PAYOS');

  const [shippingQuote, setShippingQuote] = useState<number | null>(null);
  const [isCalculatingFee, setIsCalculatingFee] = useState(false);
  const [shippingQuoteFailed, setShippingQuoteFailed] = useState(false);
  const [quoteRetryNonce, setQuoteRetryNonce] = useState(0);
  const quoteRequestSeqRef = useRef(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [checkoutDone, setCheckoutDone] = useState(false);
  const [payosPayment, setPayosPayment] = useState<PayosPaymentInfo | null>(null);
  const [createdOrders, setCreatedOrders] = useState<BuyerOrder[]>([]);
  const [successGrandTotal, setSuccessGrandTotal] = useState<number>(0);

  const showToast = useCallback(
    (msg: string, variant: 'success' | 'error' = 'success') => {
      toast[variant](msg);
    },
    [toast],
  );

  useEffect(() => {
    if (!getStoredToken()) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }

    let isMounted = true;
    const loadData = async () => {
      setLoadingCart(true);
      try {
        const cart = await fetchCart();
        const selected = cart.filter((i) => i.selected);
        if (isMounted) {
          setItems(selected.length > 0 ? selected : cart);
        }

        const addrList = await getAddresses();
        if (isMounted && Array.isArray(addrList) && addrList.length > 0) {
          setAddresses(addrList);
          const def = addrList.find((a) => a.isDefault) || addrList[0];
          setSelectedAddressId(def?.id ?? '');
        }
      } catch (err) {
        console.warn('Failed to load checkout data:', err);
      } finally {
        if (isMounted) setLoadingCart(false);
      }
    };

    void loadData();
    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const activeAddress = addresses.find((a) => a.id === selectedAddressId);
  const currentAddress: ShippingAddressInput = activeAddress
    ? {
        recipientName: activeAddress.recipientName,
        phone: activeAddress.phone,
        city: activeAddress.city,
        district: activeAddress.district || '',
        ward: activeAddress.ward || '',
        street: activeAddress.street,
      }
    : customAddress;

  useEffect(() => {
    if (loadingCart || checkoutDone || items.length === 0 || !currentAddress.city.trim()) {
      setShippingQuote(null);
      setIsCalculatingFee(false);
      setShippingQuoteFailed(false);
      return;
    }

    const requestSeq = ++quoteRequestSeqRef.current;
    setIsCalculatingFee(true);
    setShippingQuoteFailed(false);

    getCheckoutQuoteApi({
      shippingAddress: {
        recipientName: currentAddress.recipientName.trim() || 'Recipient',
        phone: currentAddress.phone.trim() || '0901234567',
        city: currentAddress.city.trim(),
        district: currentAddress.district?.trim() || undefined,
        ward: currentAddress.ward?.trim() || undefined,
        street: currentAddress.street.trim() || 'Address',
      },
      itemIds: items.map((it) => String(it.id)),
    })
      .then((res) => {
        if (quoteRequestSeqRef.current !== requestSeq) return;
        if (typeof res?.totalShippingFee === 'number') {
          setShippingQuote(res.totalShippingFee);
          setShippingQuoteFailed(false);
        } else {
          setShippingQuote(null);
          setShippingQuoteFailed(true);
        }
      })
      .catch(() => {
        if (quoteRequestSeqRef.current !== requestSeq) return;
        setShippingQuote(null);
        setShippingQuoteFailed(true);
      })
      .finally(() => {
        if (quoteRequestSeqRef.current === requestSeq) {
          setIsCalculatingFee(false);
        }
      });

    return () => {
      quoteRequestSeqRef.current += 1;
    };
  }, [
    loadingCart,
    checkoutDone,
    items,
    selectedAddressId,
    currentAddress.city,
    currentAddress.district,
    currentAddress.ward,
    currentAddress.street,
    currentAddress.recipientName,
    currentAddress.phone,
    quoteRetryNonce,
  ]);

  const rawSubtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shippingFee = items.length > 0 ? (shippingQuote ?? FALLBACK_SHIPPING_FEE) : 0;
  const grandTotal = rawSubtotal + shippingFee;

  const handleSaveNewAddress = async (addr: ShippingAddressInput) => {
    setCustomAddress(addr);
    try {
      const created = await createAddress({
        recipientName: addr.recipientName.trim(),
        phone: addr.phone.trim(),
        city: addr.city.trim(),
        district: (addr.district || '').trim(),
        ward: (addr.ward || '').trim(),
        street: addr.street.trim(),
        isDefault: true,
      });
      if (created) {
        setAddresses((prev) => [created, ...prev]);
        setSelectedAddressId(created.id);
      }
      showToast(t('commerce:checkoutExtra.addressSavedToast'));
    } catch (err) {
      showToast(
        toUserErrorMessage(err, t('commerce:checkoutExtra.addressSaveFailedToast')),
        'error',
      );
    }
  };

  const handleCheckout = async () => {
    if (submittingRef.current || isSubmitting || isCalculatingFee) {
      return;
    }

    if (
      !currentAddress.recipientName.trim() ||
      !currentAddress.phone.trim() ||
      !currentAddress.street.trim() ||
      !currentAddress.city.trim()
    ) {
      showToast(t('commerce:checkoutExtra.addressIncompleteToast'), 'error');
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    const lockedTotal = grandTotal;
    try {
      const res = await checkoutApi({
        shippingAddress: {
          recipientName: currentAddress.recipientName.trim(),
          phone: currentAddress.phone.trim(),
          city: currentAddress.city.trim(),
          district: currentAddress.district ? currentAddress.district.trim() : undefined,
          ward: currentAddress.ward ? currentAddress.ward.trim() : undefined,
          street: currentAddress.street.trim(),
        },
        shippingFee,
        paymentMethod,
        itemIds: items.map((it) => String(it.id)),
      });

      const orders = Array.isArray(res?.orders) ? res.orders : [];
      const resolvedPayos: PayosPaymentInfo | null =
        res?.payosPayment ??
        (res?.payosGroupPayment
          ? {
              orderId: res.payosGroupPayment.orderIds[0] ?? orders[0]?.id ?? '',
              orderCode: res.payosGroupPayment.orderCode,
              paymentId: res.payosGroupPayment.paymentGroupId,
              checkoutUrl: res.payosGroupPayment.checkoutUrl,
              qrCode: res.payosGroupPayment.qrCode,
              accountNumber: res.payosGroupPayment.accountNumber,
              accountName: res.payosGroupPayment.accountName,
              bin: res.payosGroupPayment.bin,
              amount: res.payosGroupPayment.amount,
              description: res.payosGroupPayment.description,
            }
          : null);
      const ordersSum = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
      const finalAmount = ordersSum > 0 ? ordersSum : Number(resolvedPayos?.amount) || lockedTotal;

      setCreatedOrders(orders);
      setPayosPayment(resolvedPayos);
      setSuccessGrandTotal(finalAmount);
      setCheckoutDone(true);
      await fetchCart();
    } catch (err: unknown) {
      console.error('Checkout failed:', err);
      showToast(toUserErrorMessage(err, t('commerce:checkoutExtra.checkoutFailedToast')), 'error');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (loadingCart) {
    return (
      <div
        className="min-h-screen bg-[var(--bg-canvas)] py-8"
        role="status"
        aria-busy="true"
        aria-label={t('commerce:checkout.loading')}
      >
        <span className="sr-only">{t('commerce:checkout.loading')}</span>
        <div className="mx-auto max-w-6xl space-y-6 px-4">
          <Skeleton variant="text" className="h-4 w-56" />
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <Skeleton variant="card" className="h-40 rounded-xl" />
              <Skeleton variant="card" className="h-52 rounded-xl" />
            </div>
            <div className="lg:col-span-5">
              <Skeleton variant="card" className="h-80 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] py-8 text-[var(--text-primary)]">
      <div className="mx-auto max-w-6xl px-4">
        <nav
          aria-label={t('commerce:checkout.breadcrumbAria')}
          className="mb-6 flex items-center gap-2 text-xs text-[var(--text-muted)]"
        >
          <Link to="/" className="transition hover:text-[var(--color-primary)]">
            {t('common:nav.home')}
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          <Link to="/cart" className="transition hover:text-[var(--color-primary)]">
            {t('common:nav.cart')}
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          <span className="font-semibold text-[var(--text-primary)]">
            {t('commerce:checkout.title')}
          </span>
        </nav>

        {checkoutDone && (
          <Card className="mx-auto max-w-2xl">
            <CardContent className="p-6 sm:p-8">
              <CheckoutSuccessCard
                orders={createdOrders}
                isCod={paymentMethod === 'COD'}
                payosPayment={payosPayment}
                grandTotal={successGrandTotal || grandTotal}
                showToast={showToast}
                primaryAction={
                  <Link
                    to="/buyer/orders"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-6 py-2.5 text-xs font-bold text-white shadow transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
                  >
                    <ShoppingBag size={14} aria-hidden="true" />
                    <span>{t('commerce:checkout.viewMyOrders')}</span>
                  </Link>
                }
                secondaryAction={
                  <Link
                    to="/search"
                    className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-6 py-2.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--border-strong)] sm:min-h-10"
                  >
                    {t('commerce:cart.continueShopping')}
                  </Link>
                }
              />
            </CardContent>
          </Card>
        )}

        {!checkoutDone && items.length === 0 && (
          <div className="mx-auto max-w-md">
            <EmptyState
              icon={<Package size={28} aria-hidden="true" />}
              title={t('commerce:checkout.noItemsTitle')}
              description={t('commerce:checkout.noItemsDesc')}
              action={
                <Link
                  to="/cart"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>{t('commerce:checkout.backToCart')}</span>
                </Link>
              }
            />
          </div>
        )}

        {!checkoutDone && items.length > 0 && (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <CheckoutAddressSection
                addresses={addresses}
                selectedAddressId={selectedAddressId}
                onSelectAddressId={setSelectedAddressId}
                currentAddress={currentAddress}
                onSaveNewAddress={handleSaveNewAddress}
                showToast={showToast}
              />
              <CheckoutPaymentMethod
                paymentMethod={paymentMethod}
                onSelectPaymentMethod={setPaymentMethod}
                onShowNotice={showToast}
              />
            </div>
            <div className="space-y-5 lg:col-span-5">
              <CheckoutOrderSummary
                items={items}
                rawSubtotal={rawSubtotal}
                shippingFee={shippingFee}
                grandTotal={grandTotal}
                isSubmitting={isSubmitting}
                isCalculatingFee={isCalculatingFee}
                shippingQuoteFailed={shippingQuoteFailed}
                onRetryQuote={() => setQuoteRetryNonce((n) => n + 1)}
                onCheckout={() => void handleCheckout()}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
