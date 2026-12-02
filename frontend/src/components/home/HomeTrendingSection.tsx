import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Award, Flame, Medal, Star, Store, Trophy } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '../../i18n/formatters';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import type { TrendingProductItem } from '@/features/catalog/services/products.service';

interface HomeTrendingSectionProps {
  products: TrendingProductItem[];
  isLoading: boolean;
}

function renderRankBadge(rank: number, t: TFunction<'guest'>) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-2 py-0.5 text-[10px] font-black tabular-nums text-white shadow-xs">
        <Trophy size={12} strokeWidth={2} aria-hidden="true" />
        {t('home.trending.topRankBadge', { rank: 1 })}
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-slate-400 to-slate-500 px-2 py-0.5 text-[10px] font-black tabular-nums text-white shadow-xs">
        <Medal size={12} strokeWidth={2} aria-hidden="true" />
        {t('home.trending.topRankBadge', { rank: 2 })}
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-amber-600 to-amber-700 px-2 py-0.5 text-[10px] font-black tabular-nums text-white shadow-xs">
        <Award size={12} strokeWidth={2} aria-hidden="true" />
        {t('home.trending.topRankBadge', { rank: 3 })}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[var(--text-secondary)]">
      #{rank}
    </span>
  );
}

export function HomeTrendingSection({ products, isLoading }: HomeTrendingSectionProps) {
  const { t, i18n } = useTranslation('guest');

  if (!isLoading && products.length === 0) {
    return null;
  }

  return (
    <section className="mt-5 rounded-[18px] border border-orange-500/25 bg-gradient-to-b from-orange-500/8 to-[var(--bg-surface)] p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-500/15 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-red-500 text-white shadow-sm">
            <Flame
              size={20}
              className="animate-pulse motion-reduce:animate-none"
              aria-hidden="true"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="flex items-center gap-1.5 text-[16px] font-extrabold uppercase tracking-wide text-[var(--text-primary)]">
                {t('home.trending.title')}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                {t('home.trending.hotBadge')}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t('home.trending.subtitle')}
            </p>
          </div>
        </div>

        <Link
          to="/search?sortBy=newest"
          className="group inline-flex min-h-11 items-center gap-1 text-xs font-bold text-orange-600 transition hover:underline dark:text-orange-400 sm:min-h-0"
        >
          <span>{t('home.categoriesSection.viewAll')}</span>
          <span className="transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="space-y-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3"
            >
              <Skeleton className="aspect-square w-full rounded-lg" />
              <Skeleton variant="text" className="h-3 w-1/3" />
              <Skeleton variant="text" className="h-4 w-3/4" />
              <Skeleton variant="text" className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {products.map((item, index) => {
            const rank = index + 1;
            const img = item.thumbnail || item.images?.[0]?.imageUrl || DEFAULT_IMAGE_FALLBACK;
            const price = Number(item.salePrice ?? item.basePrice ?? 0);
            const hasSale = Boolean(item.salePrice && item.salePrice < item.basePrice);
            const discountPct = hasSale
              ? Math.round(((item.basePrice - Number(item.salePrice)) / item.basePrice) * 100)
              : 0;

            const stockText =
              item.availableQty > 0 ? `${item.availableQty}` : t('home.trending.outOfStock');

            const purchaseText =
              item.purchaseCount > 0
                ? t('home.trending.salesCount', { count: item.purchaseCount })
                : t('home.auctionCard.newlyOpened');

            return (
              <Link
                key={item.id}
                to={`/product/${item.id}`}
                className="group relative flex flex-col justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-2.5 transition hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none"
              >
                <div>
                  {/* Image & Rank Badge */}
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)]">
                    <SafeImage
                      src={img}
                      alt={item.title}
                      loading="lazy"
                      aspectRatio="square"
                      fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                      containerClassName="h-full w-full"
                      className="object-contain transition duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />
                    <div className="absolute left-1.5 top-1.5 z-10">{renderRankBadge(rank, t)}</div>
                    {hasSale && (
                      <span className="absolute right-1.5 top-1.5 rounded-md bg-red-500 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white shadow-xs">
                        -{discountPct}%
                      </span>
                    )}
                  </div>

                  {/* Shop Info */}
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span className="flex max-w-[110px] items-center gap-1 truncate font-medium">
                      <Store
                        size={11}
                        className="shrink-0 text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                      {item.shopName || item.seller?.fullName || t('home.trending.defaultShopName')}
                    </span>
                    {item.reputationScore > 0 && (
                      <span className="flex shrink-0 items-center gap-0.5 font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                        <Star
                          size={10}
                          className="fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        />
                        {item.reputationScore}
                      </span>
                    )}
                  </div>

                  {/* Product Title */}
                  <h3 className="mt-1 line-clamp-2 text-xs font-semibold text-[var(--text-primary)] transition group-hover:text-orange-600 dark:group-hover:text-orange-400">
                    {item.title}
                  </h3>
                </div>

                {/* Pricing & Purchases count */}
                <div className="mt-2.5 border-t border-[var(--border-default)] pt-2">
                  <div className="flex items-baseline gap-1.5">
                    <strong className="text-sm font-extrabold tabular-nums text-orange-600 dark:text-orange-400">
                      {formatCurrency(price, i18n.language)}
                    </strong>
                    {hasSale && (
                      <span className="text-[10px] tabular-nums text-[var(--text-muted)] line-through">
                        {formatCurrency(Number(item.basePrice), i18n.language)}
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex items-center justify-between text-[10px] tabular-nums text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1 rounded bg-orange-500/12 px-1.5 py-0.5 font-semibold text-orange-700 dark:text-orange-300">
                      <Flame
                        size={11}
                        className="fill-orange-500 text-orange-500"
                        aria-hidden="true"
                      />
                      {purchaseText}
                    </span>
                    <span className="text-[var(--text-muted)]">{stockText}</span>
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
