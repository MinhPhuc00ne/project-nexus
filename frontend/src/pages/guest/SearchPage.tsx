import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Search, X, Sparkles, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency, formatShortCode, isUuid } from '../../i18n/formatters';
import CatalogListing from '../../components/products/CatalogListing';
import SearchFilterSidebar, {
  type SearchFilterState,
} from '../../components/products/SearchFilterSidebar';
import {
  getCategoriesApi,
  type CatalogQuery,
  type CategoryNode,
} from '@/features/catalog/services/products.service';

const VALID_SORT_OPTIONS = new Set<NonNullable<CatalogQuery['sortBy']>>([
  'newest',
  'price_asc',
  'price_desc',
  'best_selling',
  'trending',
  'top_rated',
]);

export default function SearchPage() {
  const { t } = useTranslation('guest');
  const [params, setParams] = useSearchParams();
  const rawSearch = params.get('q')?.trim() ?? '';
  const rawCategoryId = params.get('categoryId')?.trim() ?? '';
  const rawCategoryName = params.get('categoryName')?.trim() ?? '';
  const rawCity = params.get('city')?.trim() ?? '';
  const rawMinPrice = params.get('minPrice') ? Number(params.get('minPrice')) : undefined;
  const rawMaxPrice = params.get('maxPrice') ? Number(params.get('maxPrice')) : undefined;
  const rawMinRating = params.get('minRating') ? Number(params.get('minRating')) : undefined;
  const rawInStock = params.get('inStock') === 'true' ? 'true' : undefined;
  const rawTrendingOnly = params.get('trendingOnly') === 'true' ? true : undefined;
  const rawMinPurchase = params.get('minPurchaseCount')
    ? Number(params.get('minPurchaseCount'))
    : undefined;
  const sortParam = params.get('sortBy') as NonNullable<CatalogQuery['sortBy']> | null;
  const rawSortBy: NonNullable<CatalogQuery['sortBy']> =
    sortParam && VALID_SORT_OPTIONS.has(sortParam) ? sortParam : 'newest';
  const parsedPage = Number(params.get('page'));
  const rawPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [inputVal, setInputVal] = useState(rawSearch);
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  useEffect(() => {
    setInputVal(rawSearch);
  }, [rawSearch]);

  useEffect(() => {
    const trimmed = inputVal.trim();
    if (trimmed === rawSearch) return;
    const timer = window.setTimeout(() => {
      const nextParams = new URLSearchParams(params);
      if (trimmed) nextParams.set('q', trimmed);
      else nextParams.delete('q');
      nextParams.delete('page');
      setParams(nextParams, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [inputVal, rawSearch, params, setParams]);

  useEffect(() => {
    void getCategoriesApi()
      .then((data) => setCategories(data || []))
      .catch(() => {});
  }, []);

  const matchedCategory = rawCategoryId
    ? categories.find((c) => c.id === rawCategoryId)
    : rawSearch
      ? categories.find((c) => c.name.toLowerCase() === rawSearch.toLowerCase())
      : undefined;

  const categoryId = rawCategoryId || matchedCategory?.id || '';
  const categoryName = rawCategoryName || matchedCategory?.name || '';
  const isCategoryExactSearch = Boolean(
    matchedCategory && rawSearch.toLowerCase() === matchedCategory.name.toLowerCase(),
  );
  const search = isCategoryExactSearch ? '' : rawSearch;

  const filterState: SearchFilterState = useMemo(
    () => ({
      categoryId: categoryId || undefined,
      city: rawCity || undefined,
      minPrice: rawMinPrice,
      maxPrice: rawMaxPrice,
      minRating: rawMinRating,
      inStock: rawInStock,
      trendingOnly: rawTrendingOnly,
      minPurchaseCount: rawMinPurchase,
    }),
    [
      categoryId,
      rawCity,
      rawMinPrice,
      rawMaxPrice,
      rawMinRating,
      rawInStock,
      rawTrendingOnly,
      rawMinPurchase,
    ],
  );

  const activeBadges: { label: string; key: keyof SearchFilterState }[] = [];
  if (categoryId || categoryName) {
    activeBadges.push({
      label: t('search.badgeCategory', {
        name:
          categoryName || (isUuid(categoryId) ? formatShortCode(categoryId, 'CAT') : categoryId),
      }),
      key: 'categoryId',
    });
  }
  if (rawCity) {
    activeBadges.push({ label: t('search.badgeCity', { city: rawCity }), key: 'city' });
  }
  if (rawMinPrice !== undefined || rawMaxPrice !== undefined) {
    const minText = rawMinPrice ? formatCurrency(rawMinPrice) : formatCurrency(0);
    const maxText = rawMaxPrice ? formatCurrency(rawMaxPrice) : '∞';
    activeBadges.push({
      label: t('search.badgePrice', { min: minText, max: maxText }),
      key: 'minPrice',
    });
  }
  if (rawMinRating) {
    activeBadges.push({
      label: t('search.badgeRating', { rating: rawMinRating }),
      key: 'minRating',
    });
  }
  if (rawInStock) {
    activeBadges.push({ label: t('search.badgeInStock'), key: 'inStock' });
  }
  if (rawTrendingOnly) {
    activeBadges.push({ label: t('search.badgeTrendingOnly'), key: 'trendingOnly' });
  }
  if (rawMinPurchase !== undefined && rawMinPurchase > 0) {
    activeBadges.push({
      label: t('search.badgeMinPurchase', { count: rawMinPurchase }),
      key: 'minPurchaseCount',
    });
  }

  const updateFiltersInUrl = (nextFilters: SearchFilterState) => {
    const nextParams = new URLSearchParams(params);
    if (nextFilters.categoryId) {
      nextParams.set('categoryId', nextFilters.categoryId);
      const cat = categories.find((c) => c.id === nextFilters.categoryId);
      if (cat) nextParams.set('categoryName', cat.name);
    } else {
      nextParams.delete('categoryId');
      nextParams.delete('categoryName');
    }

    if (nextFilters.city) {
      nextParams.set('city', nextFilters.city);
    } else {
      nextParams.delete('city');
    }

    if (nextFilters.minPrice !== undefined) {
      nextParams.set('minPrice', String(nextFilters.minPrice));
    } else {
      nextParams.delete('minPrice');
    }

    if (nextFilters.maxPrice !== undefined) {
      nextParams.set('maxPrice', String(nextFilters.maxPrice));
    } else {
      nextParams.delete('maxPrice');
    }

    if (nextFilters.minRating !== undefined) {
      nextParams.set('minRating', String(nextFilters.minRating));
    } else {
      nextParams.delete('minRating');
    }

    if (nextFilters.inStock) {
      nextParams.set('inStock', 'true');
    } else {
      nextParams.delete('inStock');
    }

    if (nextFilters.trendingOnly) {
      nextParams.set('trendingOnly', 'true');
    } else {
      nextParams.delete('trendingOnly');
    }

    if (nextFilters.minPurchaseCount !== undefined && nextFilters.minPurchaseCount > 0) {
      nextParams.set('minPurchaseCount', String(nextFilters.minPurchaseCount));
    } else {
      nextParams.delete('minPurchaseCount');
    }

    nextParams.delete('page');
    setParams(nextParams);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    const nextParams = new URLSearchParams(params);
    if (trimmed) {
      nextParams.set('q', trimmed);
    } else {
      nextParams.delete('q');
    }
    nextParams.delete('page');
    setParams(nextParams);
  };

  const handleResetFilters = () => {
    const nextParams = new URLSearchParams();
    if (search) nextParams.set('q', search);
    setParams(nextParams);
    setIsMobileFilterOpen(false);
  };

  const removeFilterItem = (key: keyof SearchFilterState) => {
    const updated = { ...filterState };
    if (key === 'categoryId') {
      delete updated.categoryId;
    } else if (key === 'city') {
      delete updated.city;
    } else if (key === 'minPrice' || key === 'maxPrice') {
      delete updated.minPrice;
      delete updated.maxPrice;
    } else if (key === 'minRating') {
      delete updated.minRating;
    } else if (key === 'inStock') {
      delete updated.inStock;
    } else if (key === 'trendingOnly') {
      delete updated.trendingOnly;
    } else if (key === 'minPurchaseCount') {
      delete updated.minPurchaseCount;
    }
    updateFiltersInUrl(updated);
  };

  const renderPageTitle = () => {
    if (search && categoryName) {
      return t('search.titleSearchInCategory', { search, category: categoryName });
    }
    if (categoryName) {
      return (
        <>
          {t('search.titleCategoryOnly', { category: categoryName })}
          {rawSearch && (
            <span className="text-sm font-normal text-[var(--text-secondary)]">
              {' '}
              {t('search.titleKeywordSuffix', { keyword: rawSearch })}
            </span>
          )}
        </>
      );
    }
    if (search) {
      return t('search.titleSearchOnly', { search });
    }
    return t('search.titleExploreAll');
  };

  return (
    <main className="mx-auto max-w-[1280px] space-y-5 px-3 py-5 text-[var(--text-primary)] sm:px-4 sm:py-7">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label={t('search.breadcrumbAria')}
        className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]"
      >
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-1 text-[var(--text-secondary)] transition hover:text-[var(--color-primary)] sm:min-h-0"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" /> {t('search.breadcrumbHome')}
        </Link>
        <span className="text-[var(--border-strong)]" aria-hidden="true">
          /
        </span>
        <Link
          to="/categories"
          className="inline-flex min-h-11 items-center text-[var(--text-secondary)] transition hover:text-[var(--color-primary)] sm:min-h-0"
        >
          {t('search.breadcrumbCategories')}
        </Link>
        {categoryName && (
          <>
            <span className="text-[var(--border-strong)]" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-[var(--text-primary)]">{categoryName}</span>
          </>
        )}
      </nav>

      {/* Header Search & Title Banner */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-gradient-to-r from-[var(--color-primary)]/6 via-[var(--bg-surface)] to-[var(--bg-elevated)] p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <h1 className="flex items-center gap-2 text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              <Sparkles
                className="hidden size-5 shrink-0 text-[var(--color-primary)] sm:inline-block"
                aria-hidden="true"
              />
              <span>{renderPageTitle()}</span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
              {t('search.subtitle')}
            </p>
          </div>

          {/* Search Input Box */}
          <search className="w-full max-w-md">
            <form onSubmit={handleSearchSubmit} className="flex w-full items-center gap-2">
              <Input
                type="search"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                aria-label={t('search.inputPlaceholder')}
                placeholder={t('search.inputPlaceholder')}
                containerClassName="flex-1"
                className={inputVal ? 'pr-11' : undefined}
                leftIcon={<Search size={18} strokeWidth={1.75} />}
                rightAddon={
                  inputVal ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setInputVal('');
                        const nextParams = new URLSearchParams(params);
                        nextParams.delete('q');
                        nextParams.delete('page');
                        setParams(nextParams, { replace: true });
                      }}
                      aria-label={t('search.clearKeyword')}
                      className="size-9 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </Button>
                  ) : undefined
                }
              />
              <Button type="submit" className="shrink-0">
                {t('search.submitButton')}
              </Button>
            </form>
          </search>
        </div>

        {/* Active Filter Chips */}
        {activeBadges.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-default)] pt-3">
            <span className="mr-1 flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
              <SlidersHorizontal
                className="size-3.5 text-[var(--color-primary)]"
                aria-hidden="true"
              />{' '}
              {t('search.filteringLabel')}
            </span>
            {activeBadges.map((badge) => (
              <span
                key={badge.key}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--color-primary)]/10 pl-3 pr-1 py-0.5 text-xs font-semibold text-[var(--color-primary)]"
              >
                <span>{badge.label}</span>
                <button
                  type="button"
                  onClick={() => removeFilterItem(badge.key)}
                  aria-label={t('search.removeFilter', { label: badge.label })}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-[var(--color-primary)] transition hover:bg-[var(--color-primary)]/15 hover:text-[var(--color-danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-6 sm:min-w-6"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="text-[var(--color-danger)] hover:text-[var(--color-danger)]"
            >
              {t('search.clearAllFilters')}
            </Button>
          </div>
        )}
      </div>

      {/* Main Two-Column Body: Filter Sidebar + Catalog Grid */}
      <div className="flex flex-col items-start gap-5 lg:flex-row">
        <SearchFilterSidebar
          categories={categories}
          filters={filterState}
          onChange={updateFiltersInUrl}
          onReset={handleResetFilters}
          isOpenMobile={isMobileFilterOpen}
          onCloseMobile={() => setIsMobileFilterOpen(false)}
        />

        <section
          aria-label={t('search.resultsAria')}
          className="w-full min-w-0 flex-1 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 shadow-xs sm:p-5"
        >
          <CatalogListing
            search={search}
            categoryId={categoryId}
            city={rawCity}
            minPrice={rawMinPrice}
            maxPrice={rawMaxPrice}
            minRating={rawMinRating}
            inStock={rawInStock}
            trendingOnly={rawTrendingOnly}
            minPurchaseCount={rawMinPurchase}
            page={rawPage}
            onPageChange={(nextPage) => {
              const nextParams = new URLSearchParams(params);
              if (nextPage <= 1) nextParams.delete('page');
              else nextParams.set('page', String(nextPage));
              setParams(nextParams);
            }}
            initialSortBy={rawSortBy}
            onSortChange={(nextSort) => {
              const nextParams = new URLSearchParams(params);
              if (nextSort === 'newest') nextParams.delete('sortBy');
              else nextParams.set('sortBy', nextSort);
              nextParams.delete('page');
              setParams(nextParams);
            }}
            onResetFilters={handleResetFilters}
            onOpenMobileFilter={() => setIsMobileFilterOpen(true)}
            activeFilterCount={activeBadges.length}
          />
        </section>
      </div>
    </main>
  );
}
