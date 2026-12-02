import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight as ArrowRightOutlined,
  LayoutGrid as AppstoreOutlined,
  RefreshCw as ReloadOutlined,
  Search as SearchOutlined,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { SafeImage } from '../../components/common/SafeImage';
import { getCategoriesApi, type CategoryNode } from '@/features/catalog/services/products.service';
import { DEFAULT_CATEGORY_IMAGE, getCategoryImageUrl } from '../../constants/categoryImages';
import { ROUTES } from '../../routes/paths';

export default function CategoryPage() {
  const { t } = useTranslation('guest');
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await getCategoriesApi();
      if (Array.isArray(data) && data.length > 0) {
        setCategories(data);
      }
    } catch (error) {
      // A hardcoded tree used to stand in here, so a failed request looked like
      // a catalogue of categories that may not exist.
      console.warn('Unable to load categories:', error);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const filteredCategories = categories.filter((cat) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    if (cat.name.toLowerCase().includes(term)) return true;
    return cat.children?.some((child) => child.name.toLowerCase().includes(term));
  });

  return (
    <main className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 text-[var(--text-primary)]">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[var(--color-primary)] to-indigo-700 p-6 text-white shadow-md dark:from-indigo-900 dark:to-slate-900 sm:p-10">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3.5 py-1 text-xs font-semibold backdrop-blur-sm">
            <AppstoreOutlined size={14} strokeWidth={1.75} aria-hidden="true" />{' '}
            {t('categories.badge')}
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t('categories.title')}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-sky-100 sm:text-base">
            {t('categories.subtitle')}
          </p>

          <div className="mt-6 max-w-md">
            <Input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label={t('categories.searchPlaceholder')}
              placeholder={t('categories.searchPlaceholder')}
              className="rounded-xl shadow-lg"
              leftIcon={<SearchOutlined size={18} strokeWidth={1.75} />}
              rightAddon={
                searchTerm ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSearchTerm('')}
                    aria-label={t('categories.clearSearch')}
                    className="min-h-11 sm:min-h-7"
                  >
                    <X size={14} aria-hidden="true" />
                    <span>{t('categories.clearSearch')}</span>
                  </Button>
                ) : undefined
              }
            />
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
            {searchTerm
              ? t('categories.searchResultsHeading', { count: filteredCategories.length })
              : t('categories.allCategoriesHeading')}
          </h2>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void loadCategories()}
            disabled={loading}
            className="text-[var(--color-primary)]"
          >
            <ReloadOutlined
              size={14}
              strokeWidth={1.75}
              className={loading ? 'animate-spin motion-reduce:animate-none' : ''}
              aria-hidden="true"
            />
            {t('categories.refresh')}
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Card key={idx} className="overflow-hidden p-5">
                <div className="flex items-start gap-4">
                  <Skeleton className="size-16 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton variant="text" className="h-5 w-3/4" />
                    <Skeleton variant="text" className="h-3.5 w-1/2" />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-default)] pt-4">
                  <Skeleton className="h-7 w-20 rounded-lg" />
                  <Skeleton className="h-7 w-24 rounded-lg" />
                  <Skeleton className="h-7 w-16 rounded-lg" />
                </div>
                <Skeleton variant="text" className="mt-5 h-4 w-2/3" />
              </Card>
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <EmptyState
            icon={<AppstoreOutlined size={24} strokeWidth={1.75} aria-hidden="true" />}
            title={t('categories.emptyForKeyword', { keyword: searchTerm })}
            action={
              searchTerm ? (
                <Button type="button" onClick={() => setSearchTerm('')}>
                  {t('categories.viewAll')}
                </Button>
              ) : (
                <Button type="button" variant="outline" onClick={() => void loadCategories()}>
                  {t('categories.refresh')}
                </Button>
              )
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCategories.map((cat) => {
              const imageUrl = getCategoryImageUrl(cat);
              const parentUrl = `${ROUTES.SEARCH}?categoryId=${encodeURIComponent(cat.id)}&categoryName=${encodeURIComponent(cat.name)}`;

              return (
                <Card
                  key={cat.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl transition hover:border-[var(--color-primary)] hover:shadow-md"
                >
                  <div className="p-5">
                    <div className="flex items-start gap-4">
                      <SafeImage
                        src={imageUrl}
                        alt={cat.name}
                        fallbackSrc={DEFAULT_CATEGORY_IMAGE}
                        aspectRatio="square"
                        loading="lazy"
                        containerClassName="size-16 shrink-0 rounded-xl border border-[var(--border-default)]"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={parentUrl}
                          className="block truncate text-base font-bold text-[var(--text-primary)] transition hover:text-[var(--color-primary)]"
                        >
                          {cat.name}
                        </Link>
                        <p className="mt-1 text-xs tabular-nums text-[var(--text-muted)]">
                          {cat.children && cat.children.length > 0
                            ? t('categories.subcategoriesCount', { count: cat.children.length })
                            : t('categories.standardCategory')}
                        </p>
                      </div>
                    </div>

                    {cat.children && cat.children.length > 0 && (
                      <div className="mt-4 space-y-2 border-t border-[var(--border-default)] pt-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {t('categories.featuredSubcategories')}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {cat.children.map((child) => (
                            <Link
                              key={child.id}
                              to={`${ROUTES.SEARCH}?categoryId=${encodeURIComponent(child.id)}&categoryName=${encodeURIComponent(child.name)}`}
                              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--color-primary)]/12 hover:text-[var(--color-primary)] sm:min-h-0"
                            >
                              {child.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-[var(--border-default)] bg-[var(--bg-elevated)] px-5 py-3">
                    <Link
                      to={parentUrl}
                      className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline sm:min-h-0"
                    >
                      <span>{t('categories.exploreCategory', { name: cat.name })}</span>
                      <ArrowRightOutlined size={16} strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
