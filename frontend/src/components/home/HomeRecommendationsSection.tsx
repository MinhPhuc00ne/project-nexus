import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sparkles, Star, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '../../i18n/formatters';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import type { RecommendedProduct } from '@/features/catalog/services/products.service';

interface HomeRecommendationsSectionProps {
  products: RecommendedProduct[];
  isPersonalized: boolean;
  isLoading: boolean;
}

export function HomeRecommendationsSection({
  products,
  isPersonalized,
  isLoading,
}: HomeRecommendationsSectionProps) {
  const { t } = useTranslation('guest');
  return (
    <section className="mt-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-sm">
            <Sparkles
              size={18}
              className="animate-pulse motion-reduce:animate-none"
              aria-hidden="true"
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold uppercase tracking-wide text-[var(--text-primary)]">
                {t('home.recommendationsSection.title')}
              </h2>
              {isPersonalized ? (
                <Badge variant="primary" size="md" className="gap-1">
                  <Sparkles size={12} strokeWidth={1.75} aria-hidden="true" />
                  {t('home.recommendationsSection.personalizedBadge')}
                </Badge>
              ) : (
                <Badge variant="secondary" size="md">
                  {t('home.recommendationsSection.trendingBadge')}
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {isPersonalized
                ? t('home.recommendationsSection.personalizedDesc')
                : t('home.recommendationsSection.trendingDesc')}
            </p>
          </div>
        </div>

        <Link
          to="/search"
          className="group inline-flex min-h-11 items-center gap-1 text-xs font-bold text-[var(--color-primary)] transition hover:underline sm:min-h-0"
        >
          <span>{t('home.recommendationsSection.exploreAll')}</span>
          <span className="transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3"
            >
              <Skeleton className="aspect-square w-full rounded-lg" />
              <Skeleton variant="text" className="mt-3 h-3.5 w-3/4" />
              <Skeleton variant="text" className="mt-2 h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Sparkles className="size-6" strokeWidth={1.75} aria-hidden="true" />}
            title={t('home.recommendationsSection.empty')}
            action={
              <Link
                to="/search"
                className="inline-flex h-8 min-h-11 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8"
              >
                {t('home.recommendationsSection.exploreAll')}
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6">
          {products.map((p) => {
            const isInterest = p.recommendationReason === 'CATEGORY_INTEREST';
            const price = p.salePrice ?? p.basePrice ?? 0;
            const hasDiscount = Boolean(p.salePrice && p.salePrice < p.basePrice);
            const discountPct = hasDiscount
              ? Math.round(((p.basePrice - p.salePrice!) / p.basePrice) * 100)
              : 0;

            return (
              <Link
                key={p.id}
                to={`/product/${p.id}`}
                className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] transition duration-200 hover:-translate-y-1 hover:border-[var(--color-primary)] hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none"
              >
                <div>
                  <div className="relative aspect-square w-full overflow-hidden bg-[var(--bg-muted)]">
                    <SafeImage
                      src={p.thumbnail || p.images?.[0] || DEFAULT_IMAGE_FALLBACK}
                      alt={p.title}
                      loading="lazy"
                      aspectRatio="square"
                      fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                      containerClassName="h-full w-full"
                      className="transition duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />

                    {/* Badges: Shown only when real recommendation or discount data exists */}
                    <div className="absolute left-2 top-2 z-10 flex flex-col gap-1">
                      {isInterest && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600/90 px-2 py-0.5 text-[9px] font-bold text-white shadow-xs backdrop-blur-xs">
                          <Target size={10} strokeWidth={2} aria-hidden="true" />
                          {t('home.recommendationsSection.forYouBadge')}
                        </span>
                      )}

                      {hasDiscount && (
                        <span className="w-fit rounded-md bg-rose-600 px-1.5 py-0.5 text-[9px] font-black tabular-nums text-white">
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-3">
                    <p className="truncate text-[10px] font-medium text-[var(--text-muted)]">
                      {p.seller?.fullName || t('home.recommendationsSection.defaultShopName')}
                    </p>
                    <h3 className="mt-1 line-clamp-2 min-h-[32px] text-xs font-semibold text-[var(--text-primary)] transition group-hover:text-[var(--color-primary)]">
                      {p.title}
                    </h3>

                    <div className="mt-2.5 flex items-baseline gap-1.5">
                      <span className="text-sm font-extrabold tabular-nums text-[var(--color-primary)]">
                        {formatCurrency(price)}
                      </span>
                      {hasDiscount && (
                        <span className="text-[11px] tabular-nums text-[var(--text-muted)] line-through">
                          {formatCurrency(p.basePrice)}
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex min-h-[18px] items-center justify-between text-[11px] tabular-nums">
                      {p.averageRating && p.averageRating > 0 ? (
                        <div className="flex items-center gap-1">
                          <Star
                            size={11}
                            className="fill-amber-400 text-amber-400"
                            aria-hidden="true"
                          />
                          <span className="font-bold text-[var(--text-primary)]">
                            {p.averageRating.toFixed(1)}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)]">
                            ({p.reviewCount || 0})
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {t('home.recommendationsSection.noReviews')}
                        </span>
                      )}

                      {p.reviewCount && p.reviewCount > 0 ? (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {t('home.recommendationsSection.soldCount', { count: p.reviewCount })}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default HomeRecommendationsSection;
