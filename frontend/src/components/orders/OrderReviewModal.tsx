import React, { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Star, CheckCircle2, AlertCircle, Store, Package } from 'lucide-react';
import {
  Button,
  Checkbox,
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Textarea,
} from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import { toUserErrorMessage } from '../../lib/apiErrors';
import {
  getProductReviewsApi,
  getShopReviewsApi,
  saveBuyerProductReviewApi,
  saveBuyerShopReviewApi,
} from '@/features/reviews/services/reviews.service';
import { getBuyerOrdersApi, type BuyerOrder } from '@/features/orders/services/orders';
import { getStoredUser } from '@/features/auth/services/auth';
import { canBuyerReviewShop, getBuyerReviewEligibility } from '../../utils/buyerReviewEligibility';
import ReviewMediaPicker from '../reviews/ReviewMediaPicker';
import { useToast } from '../ToastNotification';

interface OrderReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: BuyerOrder;
  onSuccess?: () => void;
}

async function submitOrderProductReviews(
  items: BuyerOrder['items'],
  ratings: Record<string, number>,
  comments: Record<string, string>,
  filesByProduct: Record<string, File[]>,
  orderId: string,
  existingReviews: Record<string, boolean>,
  reviewOrderIds: Record<string, string[]>,
  defaultComment: string,
): Promise<void> {
  for (const item of items) {
    const productId = item.productId || item.product?.id;
    if (!productId) continue;
    await saveBuyerProductReviewApi(
      Boolean(existingReviews[productId]),
      orderId,
      reviewOrderIds[productId] ?? [orderId],
      productId,
      {
        rating: ratings[productId] || 5,
        comment: comments[productId]?.trim() || defaultComment,
        files: filesByProduct[productId] ?? [],
      },
    );
  }
}

export default function OrderReviewModal({
  isOpen,
  onClose,
  order,
  onSuccess,
}: OrderReviewModalProps) {
  const { t } = useTranslation('commerce');
  const toast = useToast();
  const baseId = useId();
  const items = Array.isArray(order.items) ? order.items : [];

  const [productRatings, setProductRatings] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    items.forEach((item) => {
      const pid = item.productId || item.product?.id || item.id;
      init[pid] = 5;
    });
    return init;
  });

  const [productComments, setProductComments] = useState<Record<string, string>>({});
  const [productFiles, setProductFiles] = useState<Record<string, File[]>>({});

  const [shopRating, setShopRating] = useState<number>(5);
  const [shopComment, setShopComment] = useState<string>('');
  const [shopFiles, setShopFiles] = useState<File[]>([]);
  const [includeShop, setIncludeShop] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [canReviewShop, setCanReviewShop] = useState(false);
  const [loadingShopEligibility, setLoadingShopEligibility] = useState(false);
  const [shopEligibilityError, setShopEligibilityError] = useState(false);
  const [productReviewOrderIds, setProductReviewOrderIds] = useState<Record<string, string[]>>({});
  const [existingProductReviews, setExistingProductReviews] = useState<Record<string, boolean>>({});
  const [shopReviewOrderIds, setShopReviewOrderIds] = useState<string[]>([]);
  const [hasExistingShopReview, setHasExistingShopReview] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isOpen) return;
    setCanReviewShop(false);
    setShopEligibilityError(false);
    setExistingProductReviews({});
    setLoadingShopEligibility(true);
    getBuyerOrdersApi()
      .then(async (orders) => {
        const buyerId = getStoredUser()?.id;
        const completedOrders = orders.filter((candidate) => candidate.status === 'CONFIRMED');
        const productOrderIds = Object.fromEntries(
          items.map((item) => {
            const productId = item.productId || item.product?.id;
            return [
              productId || '',
              productId
                ? getBuyerReviewEligibility(orders, productId, order.sellerId).productOrderIds
                : [],
            ];
          }),
        );
        const productReviewResponses = await Promise.all(
          items.map((item) => {
            const productId = item.productId || item.product?.id;
            return productId ? getProductReviewsApi(productId, 1, 100) : Promise.resolve(null);
          }),
        );
        const shopReviews = await getShopReviewsApi(order.sellerId, 1, 100);
        if (!active) return;
        const existingRatings: Record<string, number> = {};
        const existingComments: Record<string, string> = {};
        items.forEach((item, index) => {
          const productId = item.productId || item.product?.id || item.id;
          const matchingReview = productReviewResponses[index]?.items?.find(
            (review) => review.reviewer?.id === buyerId,
          );
          if (matchingReview) {
            existingRatings[productId] = matchingReview.rating;
            existingComments[productId] = matchingReview.comment || '';
          }
        });
        setProductRatings((current) => ({ ...current, ...existingRatings }));
        setProductComments((current) => ({ ...current, ...existingComments }));
        const existingShopReview = shopReviews.items?.find(
          (review) => review.reviewer?.id === buyerId,
        );
        if (existingShopReview) {
          setShopRating(existingShopReview.rating);
          setShopComment(existingShopReview.comment || '');
        }
        setCanReviewShop(canBuyerReviewShop(orders, order.sellerId));
        setProductReviewOrderIds(productOrderIds);
        setExistingProductReviews(
          Object.fromEntries(
            items.map((item, index) => {
              const productId = item.productId || item.product?.id || item.id;
              return [
                productId,
                Boolean(
                  productReviewResponses[index]?.items?.some(
                    (review) => review.reviewer?.id === buyerId,
                  ),
                ),
              ];
            }),
          ),
        );
        setShopReviewOrderIds(
          completedOrders
            .filter((candidate) => candidate.sellerId === order.sellerId)
            .map((candidate) => candidate.id),
        );
        setHasExistingShopReview(Boolean(existingShopReview));
      })
      .catch((lookupError) => {
        console.warn('Unable to verify shop review eligibility:', lookupError);
        if (active) setShopEligibilityError(true);
      })
      .finally(() => {
        if (active) setLoadingShopEligibility(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, order.id, order.sellerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;
    setError(null);
    if (order.status !== 'CONFIRMED') {
      setError(t('orders.reviewModal.completedOrderRequired'));
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);

    try {
      await submitOrderProductReviews(
        items,
        productRatings,
        productComments,
        productFiles,
        order.id,
        existingProductReviews,
        productReviewOrderIds,
        t('orders.reviewModal.defaultProductComment'),
      );

      if (includeShop && canReviewShop) {
        await saveBuyerShopReviewApi(hasExistingShopReview, order.id, shopReviewOrderIds, {
          rating: shopRating,
          comment: shopComment.trim() || t('orders.reviewModal.defaultShopComment'),
          files: shopFiles,
        });
      }

      setProductFiles({});
      setShopFiles([]);

      setSuccess(true);
      toast.success(t('orders.reviewModal.reviewUpdatedToast'));
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      const msg = toUserErrorMessage(err, t('orders.reviewModal.submitFailed'));
      setError(msg);
      toast.error(msg);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setError(null);
    setSuccess(false);
    onClose();
  };

  const orderDisplayCode = order.orderNumber || formatShortCode(order.id, 'ORD').replace(/^#/, '');

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
      size="lg"
      closeOnEsc={!submitting}
      closeOnOverlay={!submitting}
      showCloseButton={!submitting}
      closeLabel={t('orders.reviewModal.close')}
    >
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base tabular-nums">
          <Star className="size-5 fill-amber-400 text-amber-400" aria-hidden="true" />
          <span>{t('orders.reviewModal.title', { code: orderDisplayCode })}</span>
        </DialogTitle>
      </DialogHeader>

      {success ? (
        <div className="space-y-4 px-6 py-8 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-[var(--color-success)]">
            <CheckCircle2 size={32} aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {t('orders.reviewModal.thankYouTitle')}
            </h3>
            <p className="mx-auto max-w-sm text-xs text-[var(--text-secondary)]">
              {t('orders.reviewModal.thankYouDesc')}
            </p>
          </div>
          <Button type="button" onClick={handleClose}>
            {t('orders.reviewModal.close')}
          </Button>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col overflow-hidden">
          <div className="space-y-6 overflow-y-auto px-6 py-4">
            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[var(--color-danger)]/40 bg-red-500/12 p-3 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-4">
              <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
                <Package size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
                <span>{t('orders.reviewModal.rateProductsTitle')}</span>
              </h4>

              {items.map((item) => {
                const pid = item.productId || item.product?.id || item.id;
                const title = item.product?.title || t('orders.reviewModal.defaultProductName');
                const firstImage = item.product?.images?.[0];
                const img =
                  item.product?.thumbnail ||
                  (typeof firstImage === 'string'
                    ? firstImage
                    : firstImage?.imageUrl || firstImage?.url) ||
                  DEFAULT_IMAGE_FALLBACK;
                const currentRating = productRatings[pid] || 5;
                const commentId = `${baseId}-comment-${pid}`;

                return (
                  <div
                    key={pid}
                    className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={img}
                        fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                        alt={title}
                        aspectRatio="square"
                        loading="lazy"
                        containerClassName="size-12 shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]"
                        className="h-full w-full object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                          {title}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {formatCurrency(Number(item.unitPrice || item.subtotal || 0))} x{' '}
                          {item.quantity}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        {t('orders.reviewModal.ratingLabel')}
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setProductRatings((prev) => ({ ...prev, [pid]: star }))}
                            aria-label={t('orders.reviewModal.starAria', { stars: star })}
                            aria-pressed={star <= currentRating}
                            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md transition hover:text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
                          >
                            <Star
                              size={18}
                              aria-hidden="true"
                              className={
                                star <= currentRating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[var(--text-muted)]'
                              }
                            />
                          </button>
                        ))}
                      </div>
                      <span className="ml-1 text-xs font-bold text-[var(--color-warning)]">
                        {t(
                          (
                            {
                              1: 'orders.reviewModal.rating1',
                              2: 'orders.reviewModal.rating2',
                              3: 'orders.reviewModal.rating3',
                              4: 'orders.reviewModal.rating4',
                              5: 'orders.reviewModal.rating5',
                            } as const
                          )[currentRating] ?? 'orders.reviewModal.rating5',
                        )}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <FormField
                        label={t('orders.reviewModal.productCommentLabel')}
                        htmlFor={commentId}
                      >
                        <Textarea
                          id={commentId}
                          rows={2}
                          value={productComments[pid] || ''}
                          onChange={(e) =>
                            setProductComments((prev) => ({ ...prev, [pid]: e.target.value }))
                          }
                          placeholder={t('orders.reviewModal.productCommentPlaceholder')}
                          className="text-xs"
                        />
                      </FormField>
                      <ReviewMediaPicker
                        files={productFiles[pid] ?? []}
                        onChange={(nextFiles) =>
                          setProductFiles((prev) => ({ ...prev, [pid]: nextFiles }))
                        }
                        disabled={submitting}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {canReviewShop && !loadingShopEligibility && (
              <div className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
                <Checkbox
                  checked={includeShop}
                  onChange={(e) => setIncludeShop(e.target.checked)}
                  label={
                    <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[var(--text-primary)]">
                      <Store size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
                      <span>{t('orders.reviewModal.rateShopLabel')}</span>
                    </span>
                  }
                />
                {includeShop && (
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        {t('orders.reviewModal.shopTrustLabel')}
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setShopRating(star)}
                            aria-label={t('orders.reviewModal.starAria', { stars: star })}
                            aria-pressed={star <= shopRating}
                            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md transition hover:text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
                          >
                            <Star
                              size={18}
                              aria-hidden="true"
                              className={
                                star <= shopRating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[var(--text-muted)]'
                              }
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <FormField
                      label={t('orders.reviewModal.shopCommentLabel')}
                      htmlFor={`${baseId}-shop-comment`}
                    >
                      <Textarea
                        id={`${baseId}-shop-comment`}
                        rows={2}
                        value={shopComment}
                        onChange={(e) => setShopComment(e.target.value)}
                        placeholder={t('orders.reviewModal.shopCommentPlaceholder')}
                        className="text-xs"
                      />
                    </FormField>
                    <ReviewMediaPicker
                      files={shopFiles}
                      onChange={setShopFiles}
                      disabled={submitting}
                    />
                  </div>
                )}
              </div>
            )}
            {shopEligibilityError && (
              <p className="rounded-lg border border-[var(--color-warning)]/35 bg-amber-500/12 p-3 text-[11px] leading-5 text-amber-800 dark:text-amber-300">
                {t('orders.reviewModal.shopReviewEligibilityUnavailable')}
              </p>
            )}
            {!canReviewShop && !shopEligibilityError && !loadingShopEligibility && (
              <p className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 text-[11px] leading-5 text-[var(--text-secondary)]">
                {t('orders.reviewModal.shopReviewRequiresTwoProducts')}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={submitting} onClick={handleClose}>
              {t('orders.reviewModal.cancel')}
            </Button>
            <Button
              type="submit"
              loading={submitting}
              disabled={submitting || loadingShopEligibility || shopEligibilityError}
            >
              {submitting ? t('orders.reviewModal.submitting') : t('orders.reviewModal.submitNow')}
            </Button>
          </DialogFooter>
        </form>
      )}
    </Dialog>
  );
}
