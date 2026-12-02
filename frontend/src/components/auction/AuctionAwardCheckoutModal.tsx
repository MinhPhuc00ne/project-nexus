import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import {
  CreditCard,
  MapPin,
  Truck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Wallet,
  ArrowUpRight,
} from 'lucide-react';
import {
  quoteAuctionAwardApi,
  checkoutAuctionAwardApi,
  formatAuctionImage,
  type AuctionAwardItem,
  type AuctionAwardQuote,
} from '@/features/auction/services/auction.service';
import { getAddresses, type UserAddress } from '@/features/account/services/address';
import {
  getBuyerWalletApi,
  type BuyerWalletResponse,
} from '@/features/wallet/services/wallet.service';
import { useToast } from '../ToastNotification/useToast';
import { toUserErrorMessage } from '@/lib/apiErrors';
import { SafeImage, DEFAULT_IMAGE_FALLBACK } from '../common/SafeImage';
import {
  Badge,
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Radio,
  Skeleton,
} from '../ui';

/**
 * Props for the post-auction award checkout modal.
 */
interface AuctionAwardCheckoutModalProps {
  award: AuctionAwardItem;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (orderId?: string) => void;
}

/**
 * Modal allowing an auction winner to select a delivery address, preview GHN shipping quotes,
 * apply the 30% deposit offset, and settle the remaining 70% balance via wallet.
 *
 * @param props - Component props containing the active auction award and modal callbacks.
 * @returns Rendered modal dialog or null when closed.
 */
export default function AuctionAwardCheckoutModal({
  award,
  isOpen,
  onClose,
  onSuccess,
}: AuctionAwardCheckoutModalProps): React.ReactElement | null {
  const { t, i18n } = useTranslation('auction');
  const navigate = useNavigate();
  const toast = useToast();

  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [wallet, setWallet] = useState<BuyerWalletResponse | null>(null);

  const [quote, setQuote] = useState<AuctionAwardQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string>('');
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const quoteRequestSeqRef = useRef(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      quoteRequestSeqRef.current += 1;
      setQuote(null);
      setQuoteError('');
      setErrorMsg(null);
      return;
    }
    let isMounted = true;

    async function init(): Promise<void> {
      setLoadingInitial(true);
      setQuote(null);
      setQuoteError('');
      setErrorMsg(null);
      try {
        const [addrList, walletData] = await Promise.all([
          getAddresses().catch(() => []),
          getBuyerWalletApi().catch(() => null),
        ]);

        if (!isMounted) return;
        setAddresses(addrList);
        setWallet(walletData);

        const defaultAddr = addrList.find((a) => a.isDefault) || addrList[0];
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr.id);
        } else {
          setSelectedAddressId('');
        }
      } catch (err: unknown) {
        if (isMounted) {
          setErrorMsg(toUserErrorMessage(err, t('awardCheckout.loadInfoError')));
        }
      } finally {
        if (isMounted) setLoadingInitial(false);
      }
    }

    void init();
    return () => {
      isMounted = false;
    };
  }, [isOpen, award.id, t]);

  const fetchQuote = useCallback(
    async (addressId: string): Promise<void> => {
      if (!addressId) return;
      const requestSeq = ++quoteRequestSeqRef.current;
      setLoadingQuote(true);
      setQuote(null);
      setQuoteError('');
      setErrorMsg(null);
      try {
        const res = await quoteAuctionAwardApi(award.id, { addressId });
        if (quoteRequestSeqRef.current !== requestSeq) return;
        setQuote(res);
      } catch (err: unknown) {
        if (quoteRequestSeqRef.current !== requestSeq) return;
        const msg = toUserErrorMessage(err, t('awardCheckout.ghnQuoteError'));
        setQuote(null);
        setQuoteError(msg);
        setErrorMsg(msg);
      } finally {
        if (quoteRequestSeqRef.current === requestSeq) {
          setLoadingQuote(false);
        }
      }
    },
    [award.id, t],
  );

  const handleSelectAddress = (addressId: string): void => {
    quoteRequestSeqRef.current += 1;
    setQuote(null);
    setQuoteError('');
    setErrorMsg(null);
    setSelectedAddressId(addressId);
  };

  useEffect(() => {
    if (selectedAddressId && isOpen) {
      void fetchQuote(selectedAddressId);
    }
    return () => {
      quoteRequestSeqRef.current += 1;
    };
  }, [selectedAddressId, isOpen, fetchQuote]);

  if (!isOpen) return null;

  const itemTitle =
    award.auctionItem?.title || award.auction?.title || t('awardCheckout.lotFallback');
  const itemImage = award.auctionItem?.images?.[0]
    ? formatAuctionImage(award.auctionItem.images[0])
    : DEFAULT_IMAGE_FALLBACK;

  const walletBalance = Number(wallet?.balance ?? 0);
  const dueNow = quote?.dueNow ?? 0;
  const isBalanceSufficient = quote ? walletBalance >= dueNow : true;
  const missingAmount = Math.max(0, dueNow - walletBalance);

  const handleCheckout = async (): Promise<void> => {
    if (submittingRef.current || submitting) {
      return;
    }
    if (!selectedAddressId) {
      setErrorMsg(t('awardCheckout.selectAddressError'));
      return;
    }
    if (!quote) {
      setErrorMsg(t('awardCheckout.waitingQuoteError'));
      return;
    }
    if (!isBalanceSufficient) {
      setErrorMsg(
        t('awardCheckout.insufficientBalanceError', {
          amount: formatCurrency(missingAmount, i18n.language),
        }),
      );
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await checkoutAuctionAwardApi(award.id, { addressId: selectedAddressId });
      const orderId = res?.id ?? res?.order?.id;
      toast.success(t('awardCheckout.checkoutSuccessToast'), {
        targetUrl: orderId ? `/buyer/orders/${orderId}` : '/buyer/orders',
      });
      onSuccess(orderId);
      onClose();
      if (orderId) {
        navigate(`/buyer/orders/${orderId}`);
      }
    } catch (err: unknown) {
      setErrorMsg(toUserErrorMessage(err, t('awardCheckout.checkoutError')));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !submitting) {
          onClose();
        }
      }}
      size="lg"
      closeOnEsc={!submitting}
      closeOnOverlay={!submitting}
      showCloseButton={!submitting}
      closeLabel={t('awardCheckout.close')}
    >
      <DialogHeader className="bg-[var(--bg-elevated)]/60">
        <div className="flex items-center gap-2.5">
          <span
            className="p-2 rounded-xl bg-[var(--color-warning)] text-white shadow-xs shrink-0"
            aria-hidden="true"
          >
            <Sparkles size={16} />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-base">{t('awardCheckout.title')}</DialogTitle>
            <DialogDescription className="text-xs">{t('awardCheckout.subtitle')}</DialogDescription>
          </div>
        </div>
      </DialogHeader>

      {/* Content */}
      <div className="p-5 overflow-y-auto space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-500/12 border border-[var(--color-danger)]/40 text-red-700 dark:text-red-300 text-xs flex items-start gap-2"
          >
            <AlertTriangle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Product snapshot */}
        <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center gap-3">
          <SafeImage
            src={itemImage}
            fallbackSrc={DEFAULT_IMAGE_FALLBACK}
            alt={itemTitle}
            aspectRatio="square"
            containerClassName="w-14 h-14 rounded-lg border border-[var(--border-default)] shrink-0 bg-[var(--bg-surface)]"
            className="w-full h-full object-cover"
          />
          <div className="min-w-0 flex-1">
            <Badge variant="primary" size="sm" className="mb-1">
              {award.tier === 'SECOND_CHANCE'
                ? t('awardCheckout.secondChanceBadge')
                : t('awardCheckout.winnerBadge')}
            </Badge>
            <h4 className="text-xs font-bold text-[var(--text-primary)] truncate m-0">
              {itemTitle}
            </h4>
            <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5 tabular-nums">
              {t('awardCheckout.paymentDeadline')}{' '}
              <strong className="text-[var(--color-warning)]">
                {new Date(award.expiresAt).toLocaleTimeString(getIntlLocale(i18n.language))}{' '}
                {new Date(award.expiresAt).toLocaleDateString(getIntlLocale(i18n.language))}
              </strong>
            </p>
          </div>
        </div>

        {/* Shipping Address Selection */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <MapPin size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
              {t('awardCheckout.shippingAddressTitle')}
            </span>
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={() => navigate('/buyer/addresses')}
              className="h-auto px-1 text-xs font-semibold"
            >
              {t('awardCheckout.manageAddresses')}
              <ArrowUpRight size={12} aria-hidden="true" />
            </Button>
          </div>

          {loadingInitial ? (
            <div
              role="status"
              aria-label={t('awardCheckout.loadingAddresses')}
              className="space-y-2"
            >
              <span className="sr-only">{t('awardCheckout.loadingAddresses')}</span>
              <Skeleton variant="rectangular" className="h-14 rounded-xl" />
              <Skeleton variant="rectangular" className="h-14 rounded-xl" />
            </div>
          ) : addresses.length === 0 ? (
            <div className="p-3 rounded-xl border border-dashed border-[var(--color-warning)]/60 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 flex flex-wrap items-center justify-between gap-2">
              <span>{t('awardCheckout.noAddresses')}</span>
              <Button type="button" size="sm" onClick={() => navigate('/buyer/addresses')}>
                {t('awardCheckout.addAddress')}
              </Button>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {addresses.map((addr) => {
                const isSelected = selectedAddressId === addr.id;
                return (
                  <div
                    key={addr.id}
                    className={`rounded-xl border px-3 py-2 text-xs transition ${
                      isSelected
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 ring-1 ring-[var(--color-primary)]/40'
                        : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <Radio
                      name="shippingAddress"
                      checked={isSelected}
                      onChange={() => handleSelectAddress(addr.id)}
                      label={
                        <span className="inline-flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                          <span>{addr.recipientName}</span>
                          <span className="text-[var(--text-secondary)] font-normal tabular-nums">
                            ({addr.phone})
                          </span>
                          {addr.isDefault && (
                            <Badge variant="primary" size="sm">
                              {t('awardCheckout.defaultBadge')}
                            </Badge>
                          )}
                        </span>
                      }
                      description={
                        <span className="block truncate text-[11px] text-[var(--text-secondary)]">
                          {[addr.street, addr.ward, addr.district, addr.city]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pricing & Fee Breakdown */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3.5 space-y-2 text-xs">
          <h5 className="font-bold text-[var(--text-primary)] flex items-center gap-1.5 pb-1.5 border-b border-[var(--border-default)] m-0">
            <CreditCard size={13} className="text-[var(--text-secondary)]" aria-hidden="true" />
            {t('awardCheckout.breakdownTitle')}
          </h5>

          <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
            <span>{t('awardCheckout.totalWinningPrice')}</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {formatCurrency(quote?.offerAmount ?? Number(award.offerAmount || 0), i18n.language)}
            </span>
          </div>

          <div className="flex justify-between gap-2 text-[var(--color-success)]">
            <span className="flex items-center gap-1">
              <CheckCircle2 size={12} aria-hidden="true" /> {t('awardCheckout.depositHeld')}
            </span>
            <span className="font-semibold tabular-nums">
              -{formatCurrency(quote?.depositAmount ?? Number(award.depositAmount), i18n.language)}
            </span>
          </div>

          <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
            <span>{t('awardCheckout.remaining70')}</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {formatCurrency(quote?.remainingProductAmount ?? quote?.dueNow ?? 0, i18n.language)}
            </span>
          </div>

          <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
            <span className="flex items-center gap-1">
              <Truck size={12} className="text-[var(--text-muted)]" aria-hidden="true" />{' '}
              {t('awardCheckout.ghnFee')}
            </span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {loadingQuote ? (
                <span className="text-[var(--text-muted)] text-[11px]">
                  {t('awardCheckout.calculating')}
                </span>
              ) : (
                formatCurrency(quote?.shippingFee ?? 0, i18n.language)
              )}
            </span>
          </div>

          <div className="pt-2 border-t border-[var(--border-default)] flex justify-between items-center font-bold text-sm">
            <span className="text-[var(--text-primary)]">{t('awardCheckout.dueNow')}</span>
            <span className="text-[var(--color-primary)] text-base tabular-nums">
              {formatCurrency(dueNow, i18n.language)}
            </span>
          </div>
        </div>

        {/* Wallet Balance Status */}
        <div
          className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
            isBalanceSufficient
              ? 'bg-emerald-500/12 border-[var(--color-success)]/40 text-emerald-800 dark:text-emerald-300'
              : 'bg-amber-500/12 border-[var(--color-warning)]/40 text-amber-800 dark:text-amber-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <Wallet
              size={16}
              className={
                isBalanceSufficient
                  ? 'text-[var(--color-success)] shrink-0'
                  : 'text-[var(--color-warning)] shrink-0'
              }
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold m-0 tabular-nums">
                {t('awardCheckout.availableBalance')}{' '}
                <strong>{formatCurrency(walletBalance, i18n.language)}</strong>
              </p>
              {!isBalanceSufficient && (
                <p className="text-[11px] opacity-90 mt-0.5 m-0 tabular-nums">
                  {t('awardCheckout.missingAmount', {
                    amount: formatCurrency(missingAmount, i18n.language),
                  })}
                </p>
              )}
            </div>
          </div>

          {!isBalanceSufficient && (
            <Button
              type="button"
              size="sm"
              onClick={() => navigate('/buyer/wallet')}
              className="shrink-0"
            >
              {t('awardCheckout.topUpNow')}
            </Button>
          )}
        </div>
      </div>

      <DialogFooter className="bg-[var(--bg-elevated)]/60">
        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
          {t('awardCheckout.close')}
        </Button>
        <Button
          type="button"
          loading={submitting}
          onClick={() => {
            void handleCheckout();
          }}
          disabled={
            !quote ||
            Boolean(quoteError) ||
            loadingQuote ||
            !isBalanceSufficient ||
            !selectedAddressId ||
            submitting
          }
          className="font-bold tabular-nums"
        >
          {!submitting && <CreditCard size={14} aria-hidden="true" />}
          <span>
            {submitting
              ? t('awardCheckout.processing')
              : t('awardCheckout.confirmPay', {
                  amount: formatCurrency(dueNow, i18n.language),
                })}
          </span>
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
