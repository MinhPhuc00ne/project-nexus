import { useCallback, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  RefreshCw,
  Store,
  Star,
  ChevronLeft,
  ChevronRight,
  Truck,
  SlidersHorizontal,
  Flame,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import { getProductsPage, type CatalogQuery } from '@/features/catalog/services/products.service';
import useProductResource from '../productDetail/useProductResource';
import type { ProductDetail } from '@/features/catalog/types/product.types';

export interface CatalogListingProps {
  search?: string;
  categoryId?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: 'true' | 'false';
  trendingOnly?: boolean;
  minPurchaseCount?: number;
  page?: number;
  onPageChange?: (page: number) => void;
  initialSortBy?: NonNullable<CatalogQuery['sortBy']>;
  onSortChange?: (sortBy: NonNullable<CatalogQuery['sortBy']>) => void;
  onResetFilters?: () => void;
  preview?: boolean;
  onOpenMobileFilter?: () => void;
  activeFilterCount?: number;
}

const SORT_OPTIONS = [
  { key: 'newest', labelKey: 'catalog.newest', isTrending: false },
  { key: 'trending', labelKey: 'catalog.trending', isTrending: true },
  { key: 'best_selling', labelKey: 'catalog.bestSelling', isTrending: false },
  { key: 'top_rated', labelKey: 'catalog.topRated', isTrending: false },
] as const;

export default function CatalogListing({
  search = '',
  categoryId = '',
  city,
  minPrice,
  maxPrice,
  minRating,
  inStock,
  trendingOnly,
  minPurchaseCount,
  page: controlledPage,
  onPageChange,
  initialSortBy = 'newest',
  onSortChange,
  onResetFilters,
  preview = false,
  onOpenMobileFilter,
  activeFilterCount = 0,
}: CatalogListingProps) {
  const { t } = useTranslation('guest');
  const [localPage, setLocalPage] = useState(1);
  const page = controlledPage ?? localPage;
  const [sortBy, setSortBy] = useState<NonNullable<CatalogQuery['sortBy']>>(initialSortBy);
  const limit = preview ? 8 : 12;

  const updatePage = useCallback(
    (nextPage: number) => {
      if (onPageChange) {
        onPageChange(nextPage);
      } else {
        setLocalPage(nextPage);
      }
    },
    [onPageChange],
  );

  useEffect(() => {
    setSortBy(initialSortBy);
  }, [initialSortBy]);

  useEffect(() => {
    if (controlledPage === undefined) {
      setLocalPage(1);
    }
  }, [
    controlledPage,
    search,
    categoryId,
    city,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    trendingOnly,
    minPurchaseCount,
  ]);

  const handleSortSelect = (nextSort: NonNullable<CatalogQuery['sortBy']>) => {
    setSortBy(nextSort);
    if (controlledPage === undefined) {
      setLocalPage(1);
    }
    onSortChange?.(nextSort);
  };

  const scrollToListingTop = () => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 180, behavior: reduced ? 'auto' : 'smooth' });
  };

  const load = useCallback(
    () =>
      getProductsPage({
        search: search.trim() || undefined,
        categoryId: categoryId.trim() || undefined,
        city: city?.trim() || undefined,
        minPrice,
        maxPrice,
        minRating,
        inStock,
        trendingOnly: trendingOnly || undefined,
        minPurchaseCount,
        page,
        limit,
        sortBy,
      }),
    [
      search,
      categoryId,
      city,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      trendingOnly,
      minPurchaseCount,
      page,
      limit,
      sortBy,
    ],
  );
  const { data, loading, error, retry } = useProductResource(load);

  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="space-y-4">
      {/* Horizontal Sort Bar */}
      {!preview && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2.5 shadow-2xs sm:p-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile Filter Trigger Button */}
            {onOpenMobileFilter && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenMobileFilter}
                className="lg:hidden"
              >
                <SlidersHorizontal
                  className="size-3.5 text-[var(--color-primary)]"
                  aria-hidden="true"
                />
                <span>{t('catalog.filtersButton')}</span>
                {activeFilterCount > 0 && (
                  <span className="ml-1 rounded-full bg-[var(--color-primary)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            )}

            <span className="mr-1 hidden text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)] sm:inline-block">
              {t('catalog.sortByLabel')}
            </span>

            {SORT_OPTIONS.map((opt) => {
              const isActive = sortBy === opt.key;
              return (
                <Button
                  key={opt.key}
                  type="button"
                  size="sm"
                  variant={isActive ? 'default' : 'outline'}
                  onClick={() => handleSortSelect(opt.key)}
                  className={
                    isActive && opt.isTrending
                      ? 'bg-orange-600 text-white hover:bg-orange-700'
                      : undefined
                  }
                >
                  {opt.isTrending && <Flame className="size-3.5" aria-hidden="true" />}
                  {t(opt.labelKey)}
                </Button>
              );
            })}

            {/* Price Sorting Selector */}
            <Select
              aria-label={t('catalog.pricePlaceholder')}
              value={sortBy === 'price_asc' || sortBy === 'price_desc' ? sortBy : ''}
              onChange={(e) => {
                if (e.target.value) {
                  handleSortSelect(e.target.value as NonNullable<CatalogQuery['sortBy']>);
                }
              }}
              containerClassName="w-auto min-w-[168px]"
              className="h-9 text-xs font-semibold sm:min-h-8"
              placeholder={t('catalog.pricePlaceholder')}
              options={[
                { value: 'price_asc', label: t('catalog.priceAsc') },
                { value: 'price_desc', label: t('catalog.priceDesc') },
              ]}
            />
          </div>

          {/* Right Side: Total Count and Mini Pager */}
          <div className="flex items-center gap-3">
            <span
              className="hidden text-xs font-medium tabular-nums text-[var(--text-secondary)] sm:inline"
              role="status"
            >
              {loading
                ? t('catalog.searching')
                : data
                  ? t('catalog.foundCount', { count: data.total })
                  : ''}
            </span>

            {/* Mini Pager */}
            <div className="flex items-center gap-0.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5 shadow-2xs">
              <span className="px-2 text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                <span className="text-[var(--color-primary)]">{page}</span>/{totalPages}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={page <= 1 || loading}
                onClick={() => updatePage(Math.max(1, page - 1))}
                aria-label={t('catalog.prevPageTitle')}
                className="min-h-11 min-w-11 sm:size-7 sm:min-h-7 sm:min-w-7"
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={page >= totalPages || loading}
                onClick={() => updatePage(Math.min(totalPages, page + 1))}
                aria-label={t('catalog.nextPageTitle')}
                className="min-h-11 min-w-11 sm:size-7 sm:min-w-7 sm:min-h-7"
              >
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={retry}
              disabled={loading}
              aria-label={t('catalog.refreshTitle')}
              className="hidden sm:inline-flex sm:size-8"
            >
              <RefreshCw
                className={`size-3.5 text-[var(--color-primary)] ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`}
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-[var(--color-danger)]"
        >
          <p>{error}</p>
          <Button type="button" variant="destructive" size="sm" onClick={retry}>
            {t('catalog.retry')}
          </Button>
        </div>
      )}

      {/* Loading Skeleton Grid */}
      {loading && !error && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: limit }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3"
            >
              <Skeleton className="aspect-square w-full rounded-xl" />
              <div className="mt-3 space-y-2">
                <Skeleton variant="text" className="h-3 w-1/3" />
                <Skeleton variant="text" lines={2} />
                <Skeleton variant="text" className="h-5 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && data?.items.length === 0 && (
        <EmptyState
          icon={<Store className="size-6" strokeWidth={1.75} aria-hidden="true" />}
          title={t('catalog.emptyTitle')}
          description={t('catalog.emptyDesc')}
          action={
            onResetFilters ? (
              <Button type="button" onClick={onResetFilters}>
                {t('catalog.clearFiltersCta')}
              </Button>
            ) : (
              <Link
                to="/search"
                className="inline-flex h-10 min-h-11 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10"
              >
                {t('catalog.browseAllCta')}
              </Link>
            )
          }
        />
      )}

      {/* Product Grid */}
      {!loading && !error && data && data.items.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {data.items.map((product) => (
              <CatalogProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Full Bottom Pagination */}
          {!preview && totalPages > 1 && (
            <nav
              aria-label={t('catalog.paginationAria')}
              className="flex flex-wrap items-center justify-center gap-2 pt-8"
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => {
                  updatePage(Math.max(1, page - 1));
                  scrollToListingTop();
                }}
              >
                <ChevronLeft className="size-4" aria-hidden="true" /> {t('catalog.prevPage')}
              </Button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum = i + 1;
                  if (totalPages > 5 && page > 3) {
                    pageNum = Math.min(totalPages - 4 + i, Math.max(1, page - 2 + i));
                  }
                  const isCurrent = page === pageNum;
                  return (
                    <Button
                      key={pageNum}
                      type="button"
                      size="icon"
                      variant={isCurrent ? 'default' : 'outline'}
                      aria-current={isCurrent ? 'page' : undefined}
                      onClick={() => {
                        updatePage(pageNum);
                        scrollToListingTop();
                      }}
                      className="min-h-11 min-w-11 tabular-nums sm:size-8 sm:min-h-8 sm:min-w-8"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => {
                  updatePage(Math.min(totalPages, page + 1));
                  scrollToListingTop();
                }}
              >
                {t('catalog.nextPage')} <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

function CatalogProductCard({ product }: { product: ProductDetail }) {
  const { t } = useTranslation('guest');
  const hasRating = typeof product.rating === 'number' && product.rating > 0;

  return (
    <Link
      to={`/product/${encodeURIComponent(product.id)}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-primary)] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] motion-reduce:transition-none motion-reduce:hover:transform-none"
    >
      {/* Product Image and Overlay Badges */}
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-[var(--bg-elevated)]">
        <SafeImage
          src={product.images[0] || DEFAULT_IMAGE_FALLBACK}
          alt={product.name}
          loading="lazy"
          aspectRatio="square"
          fallbackSrc={DEFAULT_IMAGE_FALLBACK}
          containerClassName="h-full w-full"
          className="transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
        />

        {/* Top-Left Mall / Favorite Badge */}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          <span className="rounded-md bg-gradient-to-r from-red-600 to-rose-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-xs">
            {t('catalog.mallBadge')}
          </span>
          {product.isTrending && (
            <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-orange-500 to-amber-500 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-xs">
              <Flame className="size-2.5" aria-hidden="true" />
              {t('catalog.trendingBadge')}
            </span>
          )}
          {product.is3d && (
            <span className="rounded-md bg-[var(--color-primary)]/90 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white shadow-xs backdrop-blur-xs">
              {t('catalog.verifiedBadge')}
            </span>
          )}
        </div>

        {/* Top-Right Discount Ribbon */}
        {product.discount && product.discount > 0 ? (
          <div className="absolute right-0 top-0 rounded-bl-lg bg-amber-400 px-2 py-1 text-[10px] font-extrabold uppercase tabular-nums text-amber-950 shadow-xs">
            -{product.discount}%
          </div>
        ) : null}
      </div>

      {/* Product Information */}
      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-3.5">
        <p className="truncate text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          {product.categoryName || product.brand}
        </p>

        <h3 className="line-clamp-2 min-h-[2.5rem] text-xs font-semibold text-[var(--text-primary)] transition group-hover:text-[var(--color-primary)] sm:text-sm">
          {product.name}
        </h3>

        {/* Rating and Sales */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
          {hasRating && (
            <>
              <div className="flex items-center gap-0.5 font-bold text-amber-500">
                <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                <span>{product.rating!.toFixed(1)}</span>
              </div>
              <span className="text-[var(--border-strong)]" aria-hidden="true">
                •
              </span>
            </>
          )}
          <span className="text-[10px] text-[var(--text-secondary)]">
            {product.reviewsCount
              ? t('catalog.reviewsCount', { count: product.reviewsCount })
              : t('catalog.noReviewsYet')}
          </span>
          {product.soldCount !== undefined && product.soldCount > 0 && (
            <>
              <span className="text-[var(--border-strong)]" aria-hidden="true">
                •
              </span>
              <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                {t('catalog.soldCount', { count: product.soldCount })}
              </span>
            </>
          )}
        </div>

        {/* Price Row */}
        <div className="mt-auto flex flex-wrap items-baseline gap-2 pt-2">
          <p className="text-base font-extrabold tracking-tight tabular-nums text-[var(--color-danger)] sm:text-lg">
            {product.formattedPrice}
          </p>
          {product.formattedOldPrice && (
            <span className="text-[11px] tabular-nums text-[var(--text-muted)] line-through">
              {product.formattedOldPrice}
            </span>
          )}
        </div>

        {/* Bottom Logistics and Location Meta */}
        <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2 text-[11px] text-[var(--text-secondary)]">
          <div className="flex items-center gap-1 text-[10px] font-medium text-[var(--color-success)]">
            <Truck className="size-3" aria-hidden="true" />
            <span>{t('catalog.freeShip')}</span>
          </div>
          <span className="max-w-[90px] truncate text-[10px] text-[var(--text-muted)]">
            {product.shop.name}
          </span>
        </div>
      </div>
    </Link>
  );
}
