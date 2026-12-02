import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  Star,
  MessageSquare,
  CheckCircle,
  ShieldCheck,
  AlertCircle,
  Store,
  Trash2,
} from 'lucide-react';
import {
  deleteBuyerProductReviewApi,
  deleteBuyerShopReviewApi,
  getShopReviewsApi,
  getProductReviewsApi,
  saveBuyerProductReviewApi,
  saveBuyerShopReviewApi,
  type ShopReviewItem,
  type ProductReviewItem,
} from '@/features/reviews/services/reviews.service';
import { getBuyerOrdersApi } from '@/features/orders/services/orders';
import { getStoredToken, getStoredUser } from '@/features/auth/services/auth';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { getBuyerReviewEligibility } from '../../utils/buyerReviewEligibility';
import ReviewMediaPicker from '../reviews/ReviewMediaPicker';
import ReviewItem from './ReviewItem';
import { useToast } from '../ToastNotification';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface ProductReviewsSectionProps {
  productId: string;
  productTitle?: string;
  sellerId?: string;
  shopName?: string;
  productRating?: number;
  reviewsCount?: number;
}

function getReviewSubmitErrorMessage(
  rating: number,
  isAuthenticated: boolean,
  orderId: string | null,
  hasLoadError: boolean,
  messages: {
    selectStar: string;
    login: string;
    orderRequired: string;
    loadFailed: string;
  },
): string | null {
  if (rating === 0) return messages.selectStar;
  if (!isAuthenticated) return messages.login;
  if (!orderId) return messages.orderRequired;
  if (hasLoadError) return messages.loadFailed;
  return null;
}

function buildReviewSuccessMessage(
  updatedExistingReview: boolean,
  includeShopReview: boolean,
  canReviewShop: boolean,
  sellerId: string | undefined,
  t: TFunction<'guest'>,
): string {
  if (updatedExistingReview) return t('product.reviewUpdatedSuccess');
  if (includeShopReview && canReviewShop && sellerId) {
    return t('product.reviewProductAndShopSuccess');
  }
  return t('product.reviewProductSuccess');
}

function getReviewEligibilityMessage(
  params: {
    loadingReviewEligibility: boolean;
    reviewEligibilityError: boolean;
    hasToken: boolean;
    reviewableOrderId: string | null;
    sellerId?: string;
    canReviewShop: boolean;
  },
  t: TFunction<'guest'>,
): string | null {
  if (params.loadingReviewEligibility) return t('product.checkingReviewEligibility');
  if (params.reviewEligibilityError) return t('product.reviewEligibilityUnavailable');
  if (!params.hasToken) return t('product.loginToReviewError');
  if (!params.reviewableOrderId) return t('product.completedOrderRequired');
  if (params.sellerId && !params.canReviewShop) return t('product.shopReviewRequiresTwoProducts');
  return null;
}

function getSubmitReviewLabel(
  isSubmitting: boolean,
  hasOwnProductReview: boolean,
  t: TFunction<'guest'>,
): string {
  if (isSubmitting) return t('product.submittingReview');
  if (hasOwnProductReview) return t('product.updateReview');
  return t('product.submitReviewButton');
}

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({
  productId,
  sellerId,
  shopName,
  productRating = 0,
  reviewsCount = 0,
}) => {
  const { t } = useTranslation('guest');
  const toast = useToast();
  const [reviews, setReviews] = useState<ProductReviewItem[]>([]);
  const [ownProductReview, setOwnProductReview] = useState<ProductReviewItem | null>(null);
  const [ownShopReview, setOwnShopReview] = useState<ShopReviewItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewLoadError, setReviewLoadError] = useState(false);
  const [userRating, setUserRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [shopRating, setShopRating] = useState<number>(5);
  const [includeShopReview, setIncludeShopReview] = useState<boolean>(true);
  const [shopComment, setShopComment] = useState('');
  const [comment, setComment] = useState('');
  const [productFiles, setProductFiles] = useState<File[]>([]);
  const [shopFiles, setShopFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reviewableOrderId, setReviewableOrderId] = useState<string | null>(null);
  const [reviewableOrderIds, setReviewableOrderIds] = useState<string[]>([]);
  const [reviewableShopOrderIds, setReviewableShopOrderIds] = useState<string[]>([]);
  const [canReviewShop, setCanReviewShop] = useState(false);
  const [loadingReviewEligibility, setLoadingReviewEligibility] = useState(false);
  const [reviewEligibilityError, setReviewEligibilityError] = useState(false);
  const [pendingDeleteKind, setPendingDeleteKind] = useState<'product' | 'shop' | null>(null);

  useEffect(() => {
    let isMounted = true;
    const userId = getStoredUser()?.id;
    Promise.all([
      getProductReviewsApi(productId, 1, 100),
      sellerId ? getShopReviewsApi(sellerId, 1, 100) : Promise.resolve(null),
    ])
      .then(([productResponse, shopResponse]) => {
        if (!isMounted) return;
        const productReviews = Array.isArray(productResponse?.items) ? productResponse.items : [];
        const buyerProductReview =
          productReviews.find((review) => review.reviewer?.id === userId) ?? null;
        const buyerShopReview =
          shopResponse?.items?.find((review) => review.reviewer?.id === userId) ?? null;
        setReviews(productReviews);
        setOwnProductReview(buyerProductReview);
        setOwnShopReview(buyerShopReview);
        if (buyerProductReview) {
          setUserRating(buyerProductReview.rating);
          setComment(buyerProductReview.comment || '');
        }
        if (buyerShopReview) {
          setShopRating(buyerShopReview.rating);
          setShopComment(buyerShopReview.comment || '');
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load reviews:', error);
        if (isMounted) setReviewLoadError(true);
        toast.error(t('product.reviewsLoadFailed'));
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [productId, sellerId, t, toast]);

  useEffect(() => {
    let isMounted = true;
    setReviewableOrderId(null);
    setReviewableOrderIds([]);
    setReviewableShopOrderIds([]);
    setCanReviewShop(false);
    setReviewEligibilityError(false);
    if (!getStoredToken()) {
      setLoadingReviewEligibility(false);
      return () => {
        isMounted = false;
      };
    }

    setLoadingReviewEligibility(true);
    getBuyerOrdersApi()
      .then((orders) => {
        if (!isMounted) return;
        const eligibility = getBuyerReviewEligibility(orders, productId, sellerId);
        setReviewableOrderId(eligibility.productOrderId ?? null);
        setReviewableOrderIds(eligibility.productOrderIds);
        setReviewableShopOrderIds(eligibility.shopOrderIds);
        setCanReviewShop(eligibility.canReviewShop);
      })
      .catch((error) => {
        console.warn('Unable to verify Buyer review eligibility:', error);
        if (isMounted) setReviewEligibilityError(true);
      })
      .finally(() => {
        if (isMounted) setLoadingReviewEligibility(false);
      });

    return () => {
      isMounted = false;
    };
  }, [productId, sellerId]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || isSubmitting) return;

    const validationError = getReviewSubmitErrorMessage(
      userRating,
      Boolean(getStoredToken()),
      reviewableOrderId,
      reviewLoadError,
      {
        selectStar: t('product.selectStarError'),
        login: t('product.loginToReviewError'),
        orderRequired: t('product.completedOrderRequired'),
        loadFailed: t('product.reviewsLoadFailed'),
      },
    );
    if (validationError) {
      setErrorMsg(validationError);
      toast.error(validationError);
      return;
    }

    if (!reviewableOrderId) return;
    setIsSubmitting(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const productReviewData = {
        rating: userRating,
        comment: comment.trim(),
        files: productFiles,
      };
      await saveBuyerProductReviewApi(
        Boolean(ownProductReview),
        reviewableOrderId,
        reviewableOrderIds,
        productId,
        productReviewData,
      );

      if (includeShopReview && canReviewShop && sellerId) {
        await saveBuyerShopReviewApi(
          Boolean(ownShopReview),
          reviewableOrderId,
          reviewableShopOrderIds,
          {
            rating: shopRating,
            comment: shopComment.trim() || comment.trim(),
            files: shopFiles,
          },
        );
      }

      setProductFiles([]);
      setShopFiles([]);

      const updatedExistingReview = Boolean(
        ownProductReview || (includeShopReview && ownShopReview),
      );
      const successMessage = buildReviewSuccessMessage(
        updatedExistingReview,
        includeShopReview,
        canReviewShop,
        sellerId,
        t,
      );
      setSuccessMsg(successMessage);
      toast.success(successMessage);
      setTimeout(() => setSuccessMsg(null), 4000);

      const [refreshed, refreshedShop] = await Promise.all([
        getProductReviewsApi(productId, 1, 100),
        sellerId ? getShopReviewsApi(sellerId, 1, 100) : Promise.resolve(null),
      ]);
      const currentUserId = getStoredUser()?.id;
      const productReviews = Array.isArray(refreshed?.items) ? refreshed.items : [];
      setReviewLoadError(false);
      setReviews(productReviews);
      setOwnProductReview(
        productReviews.find((review) => review.reviewer?.id === currentUserId) ?? null,
      );
      setOwnShopReview(
        refreshedShop?.items?.find((review) => review.reviewer?.id === currentUserId) ?? null,
      );
    } catch (err: unknown) {
      const msg = toUserErrorMessage(err, t('product.submitReviewFailed'));
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeDeleteOwnReview = async () => {
    const kind = pendingDeleteKind;
    if (!kind) return;
    setIsSubmitting(true);
    try {
      if (kind === 'product') {
        await deleteBuyerProductReviewApi(reviewableOrderIds, productId);
        setOwnProductReview(null);
        setComment('');
        setUserRating(5);
      } else {
        await deleteBuyerShopReviewApi(reviewableShopOrderIds);
        setOwnShopReview(null);
        setShopComment('');
        setShopRating(5);
      }

      toast.success(t('product.reviewDeletedSuccess'));
      setSuccessMsg(t('product.reviewDeletedSuccess'));
      const [refreshed, refreshedShop] = await Promise.all([
        getProductReviewsApi(productId, 1, 100),
        sellerId ? getShopReviewsApi(sellerId, 1, 100) : Promise.resolve(null),
      ]);
      const currentUserId = getStoredUser()?.id;
      const productReviews = Array.isArray(refreshed?.items) ? refreshed.items : [];
      setReviews(productReviews);
      setOwnProductReview(
        productReviews.find((review) => review.reviewer?.id === currentUserId) ?? null,
      );
      setOwnShopReview(
        refreshedShop?.items?.find((review) => review.reviewer?.id === currentUserId) ?? null,
      );
    } catch (error: unknown) {
      const message = toUserErrorMessage(error, t('product.reviewDeleteFailed'));
      toast.error(message);
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
      setPendingDeleteKind(null);
    }
  };

  const hasReviews = reviews.length > 0;
  const currentRatingNumber = hasReviews
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : productRating;

  const currentDisplayRating = currentRatingNumber > 0 ? currentRatingNumber.toFixed(1) : '0.0';
  const totalReviewsCount = hasReviews ? reviews.length : reviewsCount;
  const reviewEligibilityMessage = getReviewEligibilityMessage(
    {
      loadingReviewEligibility,
      reviewEligibilityError,
      hasToken: Boolean(getStoredToken()),
      reviewableOrderId,
      sellerId,
      canReviewShop,
    },
    t,
  );
  const submitReviewLabel = getSubmitReviewLabel(isSubmitting, Boolean(ownProductReview), t);
  let reviewListContent;
  if (loading) {
    reviewListContent = (
      <div className="space-y-4 py-2" aria-busy="true">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3 border-b border-[var(--border-default)] pb-4 last:border-b-0"
          >
            <Skeleton variant="circular" className="size-8 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton variant="text" className="h-3.5 w-36" />
              <Skeleton variant="text" lines={2} />
            </div>
          </div>
        ))}
      </div>
    );
  } else if (reviews.length === 0) {
    reviewListContent = (
      <EmptyState
        icon={<MessageSquare className="size-6" strokeWidth={1.75} aria-hidden="true" />}
        title={t('product.emptyReviewsTitle')}
        description={t('product.emptyReviews')}
      />
    );
  } else {
    reviewListContent = (
      <div className="divide-y divide-[var(--border-default)]">
        {reviews.map((rev) => (
          <ReviewItem key={rev.id} rev={rev} sellerId={sellerId} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Rating Summary Header */}
      <div className="flex flex-col items-center gap-6 rounded-lg border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/8 p-5 sm:flex-row">
        <div className="border-[var(--color-primary)]/20 text-center sm:border-r sm:pr-8 sm:text-left">
          <div className="text-3xl font-extrabold tracking-tight tabular-nums text-[var(--color-primary)]">
            {currentDisplayRating}{' '}
            <span className="text-base font-bold text-[var(--text-muted)]">/ 5.0</span>
          </div>
          <div className="mt-1 flex items-center justify-center gap-1 sm:justify-start">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                size={16}
                aria-hidden="true"
                className={
                  currentRatingNumber > 0 && s <= Math.round(currentRatingNumber)
                    ? 'fill-[var(--color-primary)] text-[var(--color-primary)]'
                    : 'text-[var(--border-strong)]'
                }
              />
            ))}
          </div>
          <p className="mt-1 text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
            {totalReviewsCount > 0
              ? t('product.actualReviewsCount', { count: totalReviewsCount })
              : t('product.noReviewsAtAll')}
          </p>
        </div>
        <div className="space-y-1 text-xs text-[var(--text-secondary)]">
          <p className="flex items-center gap-1.5 font-bold text-[var(--color-primary)]">
            <ShieldCheck size={16} aria-hidden="true" />
            {t('product.reviewsSyncedTitle')}
          </p>
          <p className="leading-relaxed text-[var(--text-secondary)]">
            {t('product.reviewsSyncedDesc')}
          </p>
        </div>
      </div>

      {/* 2. Product + Shop Review Submission Form for Buyer */}
      <form
        onSubmit={handleSubmitReview}
        className="space-y-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs"
      >
        <h4 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <MessageSquare size={16} className="text-[var(--color-primary)]" aria-hidden="true" />
          {t(ownProductReview ? 'product.editReviewHeading' : 'product.submitReviewHeading')}
        </h4>

        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-md border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-3 text-xs font-semibold text-[var(--color-primary)]"
          >
            <CheckCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-[var(--color-danger)]"
          >
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3">
            <span className="block text-xs font-semibold text-[var(--text-primary)]">
              {t('product.rateProductQuality')}
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={t('product.rateStarAria', { stars: star })}
                  aria-pressed={userRating === star}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setUserRating(star)}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
                >
                  <Star
                    size={19}
                    aria-hidden="true"
                    className={`transition ${
                      (hoverRating || userRating) >= star
                        ? 'fill-[var(--color-primary)] text-[var(--color-primary)]'
                        : 'text-[var(--border-strong)]'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-1.5 text-xs font-bold tabular-nums text-[var(--color-primary)]">
                {t('product.starsOutOfFive', { rating: hoverRating || userRating })}
              </span>
            </div>
          </div>

          {sellerId && canReviewShop && (
            <div className="space-y-2 rounded-md border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/8 p-3">
              <div className="flex items-center justify-between gap-2">
                <Checkbox
                  checked={includeShopReview}
                  onChange={(e) => setIncludeShopReview(e.target.checked)}
                  containerClassName="flex-1"
                  label={
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <Store size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
                      {t(ownShopReview ? 'product.editShopReview' : 'product.rateShopService', {
                        shop: shopName || t('product.defaultShopName'),
                      })}
                    </span>
                  }
                />
              </div>
              {includeShopReview && (
                <div className="flex flex-wrap items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={t('product.rateShopStarAria', { stars: star })}
                      aria-pressed={shopRating === star}
                      onClick={() => setShopRating(star)}
                      className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
                    >
                      <Star
                        size={19}
                        aria-hidden="true"
                        className={`transition ${
                          shopRating >= star
                            ? 'fill-[var(--color-primary)] text-[var(--color-primary)]'
                            : 'text-[var(--border-strong)]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-1.5 text-xs font-bold tabular-nums text-[var(--color-primary)]">
                    {t('product.starsOutOfFive', { rating: shopRating })}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <Textarea
          rows={3}
          required
          aria-label={t('product.reviewPlaceholder')}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t('product.reviewPlaceholder')}
        />

        <ReviewMediaPicker
          files={productFiles}
          onChange={setProductFiles}
          disabled={isSubmitting}
        />

        {reviewEligibilityMessage && (
          <p
            className={`text-[11px] ${
              reviewEligibilityError ? 'text-[var(--color-danger)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {reviewEligibilityMessage}
          </p>
        )}
        {reviewLoadError && (
          <p className="text-[11px] text-[var(--color-danger)]">{t('product.reviewsLoadFailed')}</p>
        )}

        {sellerId && canReviewShop && includeShopReview && (
          <div className="space-y-2">
            <Input
              type="text"
              aria-label={t('product.shopReviewPlaceholder')}
              value={shopComment}
              onChange={(e) => setShopComment(e.target.value)}
              placeholder={t('product.shopReviewPlaceholder')}
            />
            <ReviewMediaPicker files={shopFiles} onChange={setShopFiles} disabled={isSubmitting} />
          </div>
        )}

        <div className="flex justify-end">
          <div className="flex flex-wrap justify-end gap-2">
            {ownProductReview && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setPendingDeleteKind('product')}
                className="border-red-500/30 text-[var(--color-danger)] hover:bg-red-500/10"
              >
                <Trash2 size={13} aria-hidden="true" />
                {t('product.deleteReview')}
              </Button>
            )}
            {ownShopReview && includeShopReview && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setPendingDeleteKind('shop')}
                className="border-red-500/30 text-[var(--color-danger)] hover:bg-red-500/10"
              >
                <Trash2 size={13} aria-hidden="true" />
                {t('product.deleteShopReview')}
              </Button>
            )}
            <Button
              type="submit"
              size="sm"
              loading={isSubmitting}
              disabled={
                isSubmitting ||
                loading ||
                reviewLoadError ||
                !comment.trim() ||
                loadingReviewEligibility ||
                !reviewableOrderId
              }
            >
              {submitReviewLabel}
            </Button>
          </div>
        </div>
      </form>

      {/* 3. Review List & Seller Replies */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
          {t('product.customerReviewsHeading', { count: reviews.length })}
        </h4>

        {reviewListContent}
      </div>

      <ConfirmDialog
        open={pendingDeleteKind !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteKind(null);
        }}
        title={t('product.confirmDeleteTitle')}
        description={t('product.confirmDeleteReview')}
        confirmLabel={t('product.confirmDeleteButton')}
        cancelLabel={t('actions.cancel', { ns: 'common' })}
        variant="destructive"
        loading={isSubmitting}
        onConfirm={executeDeleteOwnReview}
      />
    </div>
  );
};

export default ProductReviewsSection;
