import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Filter,
  Star,
  RotateCcw,
  ChevronDown,
  Check,
  MapPin,
  Tag,
  Boxes,
  SlidersHorizontal,
  Search,
  X,
  Flame,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import type { CategoryNode } from '@/features/catalog/services/products.service';

export interface SearchFilterState {
  categoryId?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: 'true' | 'false';
  trendingOnly?: boolean;
  minPurchaseCount?: number;
}

interface SearchFilterSidebarProps {
  categories: CategoryNode[];
  filters: SearchFilterState;
  onChange: (filters: SearchFilterState) => void;
  onReset: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

const POPULAR_CITIES = ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'Hải Phòng'];

const ALL_CITIES = [
  'TP. Hồ Chí Minh',
  'Hà Nội',
  'Đà Nẵng',
  'Cần Thơ',
  'Hải Phòng',
  'An Giang',
  'Bà Rịa - Vũng Tàu',
  'Bắc Giang',
  'Bắc Kạn',
  'Bạc Liêu',
  'Bắc Ninh',
  'Bến Tre',
  'Bình Định',
  'Bình Dương',
  'Bình Phước',
  'Bình Thuận',
  'Cà Mau',
  'Cao Bằng',
  'Đắk Lắk',
  'Đắk Nông',
  'Điện Biên',
  'Đồng Nai',
  'Đồng Tháp',
  'Gia Lai',
  'Hà Giang',
  'Hà Nam',
  'Hà Tĩnh',
  'Hải Dương',
  'Hậu Giang',
  'Hòa Bình',
  'Hưng Yên',
  'Khánh Hòa',
  'Kiên Giang',
  'Kon Tum',
  'Lai Châu',
  'Lâm Đồng',
  'Lạng Sơn',
  'Lào Cai',
  'Long An',
  'Nam Định',
  'Nghệ An',
  'Ninh Bình',
  'Ninh Thuận',
  'Phú Thọ',
  'Phú Yên',
  'Quảng Bình',
  'Quảng Nam',
  'Quảng Ngãi',
  'Quảng Ninh',
  'Quảng Trị',
  'Sóc Trăng',
  'Sơn La',
  'Tây Ninh',
  'Thái Bình',
  'Thái Nguyên',
  'Thanh Hóa',
  'Thừa Thiên Huế',
  'Tiền Giang',
  'Trà Vinh',
  'Tuyên Quang',
  'Vĩnh Long',
  'Vĩnh Phúc',
  'Yên Bái',
];

const PRICE_PRESETS = [
  { key: 'filters.presetUnder100k', min: undefined, max: 100000 },
  { key: 'filters.preset100kTo500k', min: 100000, max: 500000 },
  { key: 'filters.preset500kTo2m', min: 500000, max: 2000000 },
  { key: 'filters.presetOver2m', min: 2000000, max: undefined },
] as const;

export default function SearchFilterSidebar({
  categories,
  filters,
  onChange,
  onReset,
  isOpenMobile = false,
  onCloseMobile,
}: SearchFilterSidebarProps) {
  const { t } = useTranslation('guest');
  const [fromPrice, setFromPrice] = useState<string>(
    filters.minPrice !== undefined ? String(filters.minPrice) : '',
  );
  const [toPrice, setToPrice] = useState<string>(
    filters.maxPrice !== undefined ? String(filters.maxPrice) : '',
  );
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showAllCities, setShowAllCities] = useState(false);
  const [citySearch, setCitySearch] = useState('');

  // Accordion toggle states
  const [openSections, setOpenSections] = useState({
    categories: true,
    cities: true,
    price: true,
    rating: true,
    stock: true,
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  useEffect(() => {
    setFromPrice(filters.minPrice !== undefined ? String(filters.minPrice) : '');
    setToPrice(filters.maxPrice !== undefined ? String(filters.maxPrice) : '');
  }, [filters.minPrice, filters.maxPrice]);

  useEffect(() => {
    if (!isOpenMobile || !onCloseMobile) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpenMobile, onCloseMobile]);

  const handleApplyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const min = fromPrice.trim() ? Number(fromPrice.trim()) : undefined;
    const max = toPrice.trim() ? Number(toPrice.trim()) : undefined;
    onChange({
      ...filters,
      minPrice: min !== undefined && !isNaN(min) && min >= 0 ? min : undefined,
      maxPrice: max !== undefined && !isNaN(max) && max >= 0 ? max : undefined,
    });
  };

  const handleSelectPreset = (min?: number, max?: number) => {
    setFromPrice(min !== undefined ? String(min) : '');
    setToPrice(max !== undefined ? String(max) : '');
    onChange({
      ...filters,
      minPrice: min,
      maxPrice: max,
    });
  };

  const handleSelectCategory = (catId: string) => {
    onChange({
      ...filters,
      categoryId: filters.categoryId === catId ? undefined : catId,
    });
  };

  const handleSelectCity = (city: string) => {
    onChange({
      ...filters,
      city: filters.city === city ? undefined : city,
    });
  };

  const handleSelectRating = (rating: number) => {
    onChange({
      ...filters,
      minRating: filters.minRating === rating ? undefined : rating,
    });
  };

  const handleToggleInStock = () => {
    onChange({
      ...filters,
      inStock: filters.inStock === 'true' ? undefined : 'true',
    });
  };

  const handleToggleTrendingOnly = () => {
    onChange({
      ...filters,
      trendingOnly: filters.trendingOnly ? undefined : true,
    });
  };

  const handleSelectMinPurchase = (count?: number) => {
    onChange({
      ...filters,
      minPurchaseCount: filters.minPurchaseCount === count ? undefined : count,
    });
  };

  const hasActiveFilters = Boolean(
    filters.categoryId ||
    filters.city ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    filters.minRating !== undefined ||
    filters.inStock ||
    filters.trendingOnly ||
    filters.minPurchaseCount !== undefined,
  );

  const displayedCategories = showAllCategories ? categories : categories.slice(0, 6);

  const displayedCities = useMemo(() => {
    if (showAllCities) {
      if (!citySearch.trim()) return ALL_CITIES;
      const q = citySearch.trim().toLowerCase();
      return ALL_CITIES.filter((c) => c.toLowerCase().includes(q));
    }
    // Collapsed: show top 5 popular provinces/cities, pinning selected province if outside top 5
    if (filters.city && !POPULAR_CITIES.includes(filters.city)) {
      return [filters.city, ...POPULAR_CITIES];
    }
    return POPULAR_CITIES;
  }, [showAllCities, citySearch, filters.city]);

  const content = (
    <div className="space-y-5 text-[var(--text-primary)]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
          <Filter className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
          {t('filters.title')}
        </h2>
        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-xs font-semibold text-[var(--color-danger)]"
            title={t('filters.clearAllTitle')}
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            {t('filters.clearAll')}
          </Button>
        )}
      </div>

      {/* Accordion 1: By Category */}
      <div className="border-b border-[var(--border-default)] pb-4">
        <button
          type="button"
          onClick={() => toggleSection('categories')}
          aria-expanded={openSections.categories}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between py-1 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] transition hover:text-[var(--color-primary)] sm:min-h-8"
        >
          <span className="flex items-center gap-1.5">
            <Boxes className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />{' '}
            {t('filters.byCategory')}
          </span>
          <ChevronDown
            className={`size-4 text-[var(--text-muted)] transition-transform duration-200 ${
              openSections.categories ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openSections.categories && (
          <div className="mt-2.5 space-y-1">
            <ul className="space-y-0.5 text-sm">
              {displayedCategories.map((cat) => {
                const isSelected = filters.categoryId === cat.id;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`group flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition sm:min-h-8 ${
                        isSelected
                          ? 'bg-[var(--color-primary)] font-semibold text-white shadow-xs'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      {isSelected ? (
                        <Check className="ml-1 size-3.5 shrink-0 text-white" aria-hidden="true" />
                      ) : (
                        <span className="text-[10px] text-[var(--text-muted)] opacity-0 transition group-hover:opacity-100">
                          {t('filters.select')}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            {categories.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllCategories((prev) => !prev)}
                className="mt-1.5 inline-flex min-h-11 cursor-pointer items-center gap-1 px-2 text-[11px] font-semibold text-[var(--color-primary)] hover:underline sm:min-h-8"
              >
                {showAllCategories
                  ? t('filters.collapse')
                  : t('filters.showMoreCategories', { count: categories.length - 6 })}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Accordion 2: Location */}
      <div className="border-b border-[var(--border-default)] pb-4">
        <button
          type="button"
          onClick={() => toggleSection('cities')}
          aria-expanded={openSections.cities}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between py-1 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] transition hover:text-[var(--color-primary)] sm:min-h-8"
        >
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5 text-[var(--color-success)]" aria-hidden="true" />{' '}
            {t('filters.location')}
          </span>
          <ChevronDown
            className={`size-4 text-[var(--text-muted)] transition-transform duration-200 ${
              openSections.cities ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openSections.cities && (
          <div className="mt-2.5 space-y-2">
            {/* Search input when expanded */}
            {showAllCities && (
              <Input
                type="search"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                aria-label={t('filters.searchProvincePlaceholder')}
                placeholder={t('filters.searchProvincePlaceholder')}
                className="h-9 text-xs"
                leftIcon={<Search size={14} strokeWidth={1.75} />}
                rightAddon={
                  citySearch ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t('search.clearKeyword')}
                      onClick={() => setCitySearch('')}
                      className="size-8 min-h-11 min-w-11 sm:size-7 sm:min-h-7 sm:min-w-7"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </Button>
                  ) : undefined
                }
              />
            )}

            {/* List of cities */}
            <div className={`space-y-1 ${showAllCities ? 'max-h-52 overflow-y-auto pr-1' : ''}`}>
              {displayedCities.length === 0 ? (
                <div className="py-2 text-center text-xs italic text-[var(--text-muted)]">
                  {t('filters.noProvinceFound')}
                </div>
              ) : (
                displayedCities.map((cityName) => {
                  const isChecked = filters.city === cityName;
                  return (
                    <div
                      key={cityName}
                      className={`flex items-center justify-between rounded-lg px-2 py-0.5 transition ${
                        isChecked
                          ? 'border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                          : 'hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <Checkbox
                        checked={isChecked}
                        onChange={() => handleSelectCity(cityName)}
                        label={<span className="truncate text-xs">{cityName}</span>}
                        containerClassName="min-w-0 flex-1"
                      />
                      {isChecked && (
                        <Check
                          className="ml-1 size-3.5 shrink-0 text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Toggle button */}
            <button
              type="button"
              onClick={() => {
                setShowAllCities((prev) => !prev);
                if (showAllCities) setCitySearch('');
              }}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1 px-1 pt-0.5 text-[11px] font-semibold text-[var(--color-primary)] hover:underline sm:min-h-8"
            >
              {showAllCities ? (
                <>
                  {t('filters.showLess')}{' '}
                  <ChevronDown className="size-3 rotate-180" aria-hidden="true" />
                </>
              ) : (
                <>
                  {t('filters.showAllProvinces')}{' '}
                  <ChevronDown className="size-3" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Accordion 3: Price Range */}
      <div className="border-b border-[var(--border-default)] pb-4">
        <button
          type="button"
          onClick={() => toggleSection('price')}
          aria-expanded={openSections.price}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between py-1 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] transition hover:text-[var(--color-primary)] sm:min-h-8"
        >
          <span className="flex items-center gap-1.5">
            <Tag className="size-3.5 text-[var(--color-warning)]" aria-hidden="true" />{' '}
            {t('filters.priceRange')}
          </span>
          <ChevronDown
            className={`size-4 text-[var(--text-muted)] transition-transform duration-200 ${
              openSections.price ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openSections.price && (
          <div className="mt-2.5 space-y-3">
            {/* Quick Price Preset Chips */}
            <div className="grid grid-cols-2 gap-1.5">
              {PRICE_PRESETS.map((preset, idx) => {
                const isActive = filters.minPrice === preset.min && filters.maxPrice === preset.max;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPreset(preset.min, preset.max)}
                    className={`min-h-11 cursor-pointer rounded-lg border px-1.5 py-1 text-center text-[11px] font-medium transition sm:min-h-8 ${
                      isActive
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] font-semibold text-white shadow-2xs'
                        : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t(preset.key)}
                  </button>
                );
              })}
            </div>

            {/* Custom Input */}
            <form onSubmit={handleApplyPrice} className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min={0}
                  step={1000}
                  value={fromPrice}
                  onChange={(e) => setFromPrice(e.target.value)}
                  aria-label={t('filters.minPlaceholder')}
                  placeholder={t('filters.minPlaceholder')}
                  containerClassName="flex-1"
                  className="pl-7 pr-2 text-xs tabular-nums"
                  leftIcon={<span className="text-[11px] font-semibold tabular-nums">₫</span>}
                />
                <span className="text-xs text-[var(--text-muted)]">-</span>
                <Input
                  type="number"
                  min={0}
                  step={1000}
                  value={toPrice}
                  onChange={(e) => setToPrice(e.target.value)}
                  aria-label={t('filters.maxPlaceholder')}
                  placeholder={t('filters.maxPlaceholder')}
                  containerClassName="flex-1"
                  className="pl-7 pr-2 text-xs tabular-nums"
                  leftIcon={<span className="text-[11px] font-semibold tabular-nums">₫</span>}
                />
              </div>
              <Button type="submit" size="sm" className="w-full font-bold uppercase tracking-wider">
                {t('filters.apply')}
              </Button>
            </form>
          </div>
        )}
      </div>

      {/* Accordion 4: Rating */}
      <div className="border-b border-[var(--border-default)] pb-4">
        <button
          type="button"
          onClick={() => toggleSection('rating')}
          aria-expanded={openSections.rating}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between py-1 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] transition hover:text-[var(--color-primary)] sm:min-h-8"
        >
          <span className="flex items-center gap-1.5">
            <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />{' '}
            {t('filters.starRating')}
          </span>
          <ChevronDown
            className={`size-4 text-[var(--text-muted)] transition-transform duration-200 ${
              openSections.rating ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openSections.rating && (
          <div className="mt-2.5 space-y-1">
            {[5, 4, 3].map((stars) => {
              const isSelected = filters.minRating === stars;
              return (
                <button
                  key={stars}
                  type="button"
                  onClick={() => handleSelectRating(stars)}
                  className={`flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition sm:min-h-8 ${
                    isSelected
                      ? 'border border-amber-500/35 bg-amber-500/15 font-semibold text-amber-800 dark:text-amber-300'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <div className="flex items-center">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`size-3 ${
                            i < stars
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-[var(--border-strong)]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span className="ml-1 text-[11px] tabular-nums">
                      {stars === 5
                        ? t('filters.fiveStarsExact')
                        : t('filters.starsAndUp', { stars })}
                    </span>
                  </div>
                  {isSelected && (
                    <Check
                      className="size-3 text-amber-700 dark:text-amber-300"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Accordion 5: Condition */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('stock')}
          aria-expanded={openSections.stock}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between py-1 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] transition hover:text-[var(--color-primary)] sm:min-h-8"
        >
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal className="size-3.5 text-purple-500" aria-hidden="true" />{' '}
            {t('filters.serviceAndPromo')}
          </span>
          <ChevronDown
            className={`size-4 text-[var(--text-muted)] transition-transform duration-200 ${
              openSections.stock ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openSections.stock && (
          <div className="mt-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-0.5 transition hover:bg-[var(--bg-elevated)]">
              <Checkbox
                checked={filters.inStock === 'true'}
                onChange={handleToggleInStock}
                label={<span className="text-xs">{t('filters.inStockOnly')}</span>}
                containerClassName="min-w-0 flex-1"
              />
              <span className="shrink-0 rounded bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-success)]">
                {t('filters.inStockBadge')}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-0.5 transition hover:bg-[var(--bg-elevated)]">
              <Checkbox
                checked={Boolean(filters.trendingOnly)}
                onChange={handleToggleTrendingOnly}
                label={<span className="text-xs">{t('filters.trendingOnly')}</span>}
                containerClassName="min-w-0 flex-1"
              />
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-orange-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700 dark:text-orange-300">
                <Flame className="size-2.5" aria-hidden="true" />
                {t('filters.trendingBadge')}
              </span>
            </div>

            <div className="pt-2">
              <p className="px-2.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                {t('filters.minPurchaseLabel')}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5 px-2.5">
                {[undefined, 1, 5, 10, 50].map((count) => {
                  const isActive = filters.minPurchaseCount === count;
                  return (
                    <button
                      key={count ?? 'all'}
                      type="button"
                      onClick={() => handleSelectMinPurchase(count)}
                      className={`min-h-11 cursor-pointer rounded-md border px-2.5 py-1 text-[10px] font-semibold tabular-nums transition sm:min-h-7 ${
                        isActive
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)]'
                      }`}
                    >
                      {count === undefined
                        ? t('filters.allPurchases')
                        : t('filters.minPurchasesPlus', { count })}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="sticky top-24 hidden max-h-[calc(100vh-7rem)] w-64 shrink-0 self-start overflow-y-auto rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs lg:block">
        {content}
      </aside>

      {/* Mobile Offcanvas Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          {/* Drawer Box */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('filters.mobileTitle')}
            className="fixed inset-y-0 left-0 flex w-full max-w-xs flex-col justify-between overflow-y-auto bg-[var(--bg-surface)] p-5 shadow-2xl"
          >
            <div>
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  {t('filters.mobileTitle')}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={onCloseMobile}
                  aria-label={t('filters.closeFiltersAria')}
                  className="touch-target"
                >
                  <X className="size-5" aria-hidden="true" />
                </Button>
              </div>
              {content}
            </div>

            <div className="mt-6 flex gap-2 border-t border-[var(--border-default)] pt-4">
              <Button type="button" variant="secondary" onClick={onReset} className="flex-1">
                {t('filters.clearAll')}
              </Button>
              <Button type="button" onClick={onCloseMobile} className="flex-1">
                {t('filters.viewResults')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
