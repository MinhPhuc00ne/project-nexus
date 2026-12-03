import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Button, Dialog, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui';
import { toUserErrorMessage } from '@/lib/apiErrors';
import { fetchCart, type CartItem } from '@/features/cart/services/cart';
import { getStoredToken } from '@/features/auth/services/auth';
import { getAddresses, createAddress, type UserAddress } from '@/features/account/services/address';
import {
  checkoutApi,
  getCheckoutQuoteApi,
  type PayosPaymentInfo,
  type BuyerOrder,
  type ShippingAddressInput,
  type CheckoutPaymentMethodType,
  DEFAULT_SHIPPING_ADDRESS,
} from '@/features/orders/services/orders';
import CheckoutSuccessCard from '../checkout/CheckoutSuccessCard';
import CheckoutAddressSection from '../checkout/CheckoutAddressSection';
import CheckoutPaymentMethod from '../checkout/CheckoutPaymentMethod';
import CheckoutItemsSummary from '../checkout/CheckoutItemsSummary';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedItems: CartItem[];
  shippingFee?: number;
  grandTotal?: number;
  onCheckoutSuccess?: () => void;
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

function getCheckoutModalTitle(
  checkoutSuccess: boolean,
  paymentMethod: CheckoutPaymentMethodType,
  isPaid: boolean,
  payosPayment: PayosPaymentInfo | null,
  t: TFunction<'commerce'>,
): string {
  if (!checkoutSuccess) return t('checkout.modalTitleConfirm');
  if (paymentMethod === 'COD') return t('checkout.modalTitleCodSuccess');
  if (isPaid) return t('checkout.modalTitlePaidSuccess');
  if (payosPayment) return t('checkout.modalTitleScanPayos');
  return t('checkout.modalTitleOrderSuccess');
}

function getCheckoutButtonLabel(
  isProcessingOrder: boolean,
  isCalculatingFee: boolean,
  t: TFunction<'commerce'>,
): string {
  if (isProcessingOrder) return t('checkout.processingOrder');
  if (isCalculatingFee) return t('checkout.calculatingGhn');
  return t('checkout.confirmOrder');
}

export default function CheckoutModal({
  isOpen,
  onClose,
  selectedItems,
  shippingFee,
  grandTotal: propGrandTotal,
  onCheckoutSuccess,
  showToast,
}: CheckoutModalProps) {
  const { t } = useTranslation('commerce');
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [customAddress, setCustomAddress] =
    useState<ShippingAddressInput>(DEFAULT_SHIPPING_ADDRESS);

  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethodType>('PAYOS');
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [isProcessingOrder, setIsProcessingOrder] = useState(false);
  const processingRef = useRef(false);
  const [payosPayment, setPayosPayment] = useState<PayosPaymentInfo | null>(null);
  const [createdOrders, setCreatedOrders] = useState<BuyerOrder[]>([]);
  const [successGrandTotal, setSuccessGrandTotal] = useState<number>(0);
  const [dynamicShippingFee, setDynamicShippingFee] = useState<number | null>(null);
  const [isCalculatingFee, setIsCalculatingFee] = useState(false);

  useEffect(() => {
    if (!isOpen || !getStoredToken()) return;
    getAddresses()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setAddresses(list);
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(def?.id ?? '');
        }
      })
      .catch(() => {});
  }, [isOpen]);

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

  const itemsSubtotal = selectedItems.reduce((sum, it) => sum + it.price * it.qty, 0);
  const actualShippingFee =
    dynamicShippingFee !== null ? dynamicShippingFee : (shippingFee ?? 30000);
  const computedGrandTotal =
    propGrandTotal !== undefined && dynamicShippingFee === null
      ? propGrandTotal
      : itemsSubtotal + actualShippingFee;

  useEffect(() => {
    if (!isOpen || !currentAddress?.city || selectedItems.length === 0) return;
    let isCancelled = false;
    setIsCalculatingFee(true);

    getCheckoutQuoteApi({
      shippingAddress: {
        recipientName: currentAddress.recipientName || 'Recipient',
        phone: currentAddress.phone || '0901234567',
        city: currentAddress.city.trim(),
        district: currentAddress.district?.trim(),
        ward: currentAddress.ward?.trim(),
        street: currentAddress.street.trim() || 'Address',
      },
      itemIds: selectedItems.map((it) => String(it.id)),
    })
      .then((res) => {
        if (!isCancelled && typeof res?.totalShippingFee === 'number') {
          setDynamicShippingFee(res.totalShippingFee);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!isCancelled) setIsCalculatingFee(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [
    isOpen,
    selectedAddressId,
    currentAddress.city,
    currentAddress.district,
    currentAddress.ward,
    currentAddress.recipientName,
    currentAddress.phone,
    currentAddress.street,
    selectedItems,
  ]);

  const handleSaveNewAddress = async (addr: ShippingAddressInput) => {
    setCustomAddress(addr);
    try {
      const created = await createAddress({ ...addr, isDefault: true });
      if (created) {
        setAddresses((prev) => [created, ...prev]);
        setSelectedAddressId(created.id);
      }
      showToast(t('checkout.addressSaved'));
    } catch (err) {
      showToast(toUserErrorMessage(err, t('checkoutExtra.addressSaveFailedToast')), 'error');
    }
  };

  const handleConfirmCheckout = async () => {
    if (processingRef.current || isProcessingOrder || isCalculatingFee) {
      return;
    }

    const { recipientName, phone, street, city, district, ward } = currentAddress;
    if (!recipientName.trim() || !phone.trim() || !street.trim()) {
      showToast(t('checkout.addressMissing'), 'error');
      return;
    }

    processingRef.current = true;
    setIsProcessingOrder(true);
    const lockedTotal = computedGrandTotal;
    try {
      const res = await checkoutApi({
        shippingAddress: {
          recipientName: recipientName.trim(),
          phone: phone.trim(),
          city: city.trim(),
          district: district?.trim() || undefined,
          ward: ward?.trim() || undefined,
          street: street.trim(),
        },
        shippingFee: actualShippingFee,
        paymentMethod,
        itemIds: selectedItems.map((it) => String(it.id)),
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
      setCheckoutSuccess(true);
      await fetchCart();
      if (onCheckoutSuccess) onCheckoutSuccess();
    } catch (err: unknown) {
      console.error('Checkout failed:', err);
      showToast(toUserErrorMessage(err, t('checkout.failed')), 'error');
    } finally {
      processingRef.current = false;
      setIsProcessingOrder(false);
    }
  };

  const handleClose = () => {
    if (isProcessingOrder) return;
    setCheckoutSuccess(false);
    setIsPaid(false);
    setSuccessGrandTotal(0);
    setDynamicShippingFee(null);
    onClose();
  };

  const modalTitle = getCheckoutModalTitle(checkoutSuccess, paymentMethod, isPaid, payosPayment, t);
  const submitButtonLabel = getCheckoutButtonLabel(isProcessingOrder, isCalculatingFee, t);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
      size={checkoutSuccess ? 'lg' : 'xl'}
      closeOnEsc={!isProcessingOrder}
      closeOnOverlay={!isProcessingOrder}
      showCloseButton={!isProcessingOrder}
      closeLabel={t('checkout.close')}
    >
      <DialogHeader>
        <DialogTitle>{modalTitle}</DialogTitle>
      </DialogHeader>

      <div className="space-y-5 overflow-y-auto px-6 py-5 text-[var(--text-primary)]">
        {checkoutSuccess ? (
          <CheckoutSuccessCard
            orders={createdOrders}
            isCod={paymentMethod === 'COD'}
            payosPayment={payosPayment}
            grandTotal={successGrandTotal || computedGrandTotal}
            showToast={showToast}
            onPaymentCompleted={() => setIsPaid(true)}
            primaryAction={
              <Link
                to="/buyer/orders"
                onClick={handleClose}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-6 py-2.5 text-xs font-bold text-white shadow transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
              >
                {t('checkout.viewMyOrders')}
              </Link>
            }
            secondaryAction={
              <Button type="button" variant="outline" onClick={handleClose}>
                {t('checkout.done')}
              </Button>
            }
          />
        ) : (
          <div className="space-y-5">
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

            <CheckoutItemsSummary
              items={selectedItems}
              itemsSubtotal={itemsSubtotal}
              shippingFee={actualShippingFee}
              grandTotal={computedGrandTotal}
              isCalculatingFee={isCalculatingFee}
            />
          </div>
        )}
      </div>

      {!checkoutSuccess && (
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isProcessingOrder}
          >
            {t('checkout.cancel')}
          </Button>
          <Button
            type="button"
            loading={isProcessingOrder || isCalculatingFee}
            disabled={isProcessingOrder || isCalculatingFee}
            onClick={() => void handleConfirmCheckout()}
          >
            {submitButtonLabel}
          </Button>
        </DialogFooter>
      )}
    </Dialog>
  );
}
