import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../i18n/config';
import {
  Star,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Store,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { SafeImage } from '../common/SafeImage';
import { useAuth } from '../../contexts/AuthContext';
import {
  getShopReviewsApi,
  type ReviewSortBy,
  type ShopReviewItem,
} from '@/features/reviews/services/reviews.service';
import type { ShopListItem } from '@/features/catalog/services/products.service';
import ReviewMediaAndReplies from '../reviews/ReviewMediaAndReplies';

interface ShopReviewsSectionProps {
  shop: ShopListItem;
}

export const ShopReviewsSection: React.FC<ShopReviewsSectionProps> = ({ shop }) => {
  const { t, i18n } = useTranslation('guest');
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ShopReviewItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);
  const [selectedStar, setSelectedStar] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<ReviewSortBy>('newest');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    getShopReviewsApi(shop.id, page, 10, {
      rating: selectedStar ?? undefined,
      sortBy,
    })
      .then((res) => {
        if (isMounted) {
          setReviews(Array.isArray(res?.items) ? res.items : []);
          setTotal(res?.total || 0);
        }
      })
      .catch((err) => {
        console.warn('Unable to load shop reviews:', err);
        if (isMounted) {
          setReviews([]);
          setTotal(0);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [shop.id, page, selectedStar, sortBy]);

  const filteredReviews = reviews;

  // Calculate average rating from the list
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length).toFixed(1)
      : '0.0';

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <section className="mx-auto max-w-screen-2xl px-6 py-8">
      {/* Overview Card */}
      <div className="mb-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--border-default)] pb-6 md:flex-row md:items-center">
          <div className="flex items-center gap-5">
            <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/12">
              <span className="text-2xl font-black tabular-nums text-amber-600 dark:text-amber-400">
                {averageRating}
              </span>
              <div className="flex items-center text-amber-500">
                <Star className="size-3.5 fill-amber-400" aria-hidden="true" />
              </div>
            </div>

            <div>
              <h3 className="flex flex-wrap items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <span>{t('shop.reviewsHeading')}</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--color-success)]">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {t('shop.reputationScore')} {shop.reputationScore}/100
                </span>
              </h3>
              <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                {t('shop.reviewsSubtitle', { total })}
              </p>
            </div>
          </div>

          {/* Quick Filter Star Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={selectedStar === null ? 'default' : 'outline'}
              onClick={() => setSelectedStar(null)}
              className="rounded-xl font-semibold tabular-nums"
            >
              {t('shop.filterAll', { count: total })}
            </Button>
            {[5, 4, 3, 2, 1].map((star) => (
              <Button
                key={star}
                type="button"
                size="sm"
                variant={selectedStar === star ? 'default' : 'outline'}
                onClick={() => {
                  setPage(1);
                  setSelectedStar(star === selectedStar ? null : star);
                }}
                className="rounded-xl font-semibold tabular-nums"
              >
                <span>{star}</span>
                <Star
                  className={`size-3.5 ${
                    selectedStar === star
                      ? 'fill-white text-white'
                      : 'fill-amber-400 text-amber-400'
                  }`}
                  aria-hidden="true"
                />
              </Button>
            ))}
            <Select
              aria-label={t('product.sortLabel')}
              value={sortBy}
              onChange={(e) => {
                setPage(1);
                setSortBy(e.target.value as ReviewSortBy);
              }}
              containerClassName="w-auto min-w-[132px]"
              className="h-9 rounded-xl text-xs font-semibold sm:min-h-8"
              options={[
                { value: 'newest', label: t('product.sortNewest') },
                { value: 'oldest', label: t('product.sortOldest') },
              ]}
            />
          </div>
        </div>

        {/* Info Highlights */}
        <div className="grid grid-cols-1 gap-4 pt-5 text-xs text-[var(--text-secondary)] sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl bg-[var(--bg-elevated)] p-3">
            <Store className="size-5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                {t('shop.highlightEscrowTitle')}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t('shop.highlightEscrowDesc')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-[var(--bg-elevated)] p-3">
            <CheckCircle2
              className="size-5 shrink-0 text-[var(--color-success)]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                {t('shop.highlightInspectTitle')}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t('shop.highlightInspectDesc')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-[var(--bg-elevated)] p-3">
            <MessageSquare className="size-5 shrink-0 text-indigo-500" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                {t('shop.highlightSupportTitle')}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t('shop.highlightSupportDesc')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews List */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <h4 className="mb-4 flex items-center justify-between border-b border-[var(--border-default)] pb-3 text-sm font-bold tabular-nums text-[var(--text-primary)]">
          <span>{t('product.customerReviewsHeading', { count: filteredReviews.length })}</span>
          {selectedStar && (
            <span className="text-xs font-medium text-[var(--color-primary)]">
              {t('shop.filteringByStars', { stars: selectedStar })}
            </span>
          )}
        </h4>

        {loading ? (
          <div className="space-y-4 py-4" aria-busy="true">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-start gap-4 border-b border-[var(--border-default)] pb-4 last:border-b-0"
              >
                <Skeleton variant="circular" className="size-10 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton variant="text" className="h-3.5 w-40" />
                  <Skeleton variant="text" lines={2} />
                </div>
              </div>
            ))}
          </div>
        ) : filteredReviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="size-6" strokeWidth={1.75} aria-hidden="true" />}
            title={t('shop.emptyReviewsTitle')}
            description={t('shop.emptyReviewsDesc')}
          />
        ) : (
          <div className="divide-y divide-[var(--border-default)]">
            {filteredReviews.map((rev) => (
              <div key={rev.id} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-primary)]/12 text-sm font-extrabold text-[var(--color-primary)]">
                  {rev.reviewer?.avatarUrl ? (
                    <SafeImage
                      src={rev.reviewer.avatarUrl}
                      alt={rev.reviewer.fullName || t('shop.customerFallback')}
                      loading="lazy"
                      aspectRatio="square"
                      containerClassName="h-full w-full"
                    />
                  ) : (
                    <span>{(rev.reviewer?.fullName || 'U').charAt(0).toUpperCase()}</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {rev.reviewer?.fullName || t('product.anonymousBuyer')}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-success)]">
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        {t('shop.verifiedPurchase')}
                      </span>
                    </div>
                    <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
                      {rev.createdAt
                        ? new Date(rev.createdAt).toLocaleDateString(getIntlLocale(i18n.language), {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })
                        : ''}
                    </span>
                  </div>

                  <div className="my-1.5 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        aria-hidden="true"
                        className={`size-3.5 ${
                          star <= rev.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-[var(--border-strong)]'
                        }`}
                      />
                    ))}
                  </div>

                  {rev.comment && (
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[var(--text-secondary)]">
                      {rev.comment}
                    </p>
                  )}

                  <ReviewMediaAndReplies
                    reviewId={rev.id}
                    kind="shop"
                    media={rev.media}
                    mediaUrls={rev.mediaUrls}
                    canReply={Boolean(
                      user?.id && (user.id === rev.reviewer?.id || user.id === shop.id),
                    )}
                    formatDate={(val) =>
                      new Date(val).toLocaleDateString(getIntlLocale(i18n.language))
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3 border-t border-[var(--border-default)] pt-6">
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label={t('shop.prevPage')}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
            <span className="text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
              {t('shop.pageOf', { page, totalPages })}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label={t('shop.nextPage')}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};

export default ShopReviewsSection;
