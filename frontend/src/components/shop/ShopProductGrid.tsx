import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Package, Eye, Search, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import { formatCurrency } from '../../i18n/formatters';
import type { CatalogProduct } from '@/features/catalog/services/products.service';

interface ShopProductGridProps {
  products: CatalogProduct[];
  totalProducts: number;
  search: string;
  onSearchChange: (value: string) => void;
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  onAddToCart: (product: CatalogProduct, e: React.MouseEvent) => void;
}

export const ShopProductGrid: React.FC<ShopProductGridProps> = ({
  products,
  totalProducts,
  search,
  onSearchChange,
  page,
  totalPages,
  onPageChange,
  onAddToCart,
}) => {
  const { t } = useTranslation('guest');
  return (
    <main className="mx-auto max-w-screen-2xl px-6 py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">{t('shop.gridTitle')}</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{t('shop.gridSubtitle')}</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t('shop.productSearchPlaceholder')}
            aria-label={t('shop.productSearchPlaceholder')}
            containerClassName="sm:w-72"
            leftIcon={<Search size={16} strokeWidth={1.75} />}
          />
          <span className="text-xs font-bold tabular-nums text-[var(--text-muted)] sm:text-right">
            {t('shop.gridShowing', { shown: products.length, total: totalProducts })}
          </span>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="mx-auto max-w-lg">
          <EmptyState
            icon={<Package className="size-6" strokeWidth={1.75} aria-hidden="true" />}
            title={search ? t('shop.searchEmptyTitle') : t('shop.gridEmptyTitle')}
            description={search ? t('shop.searchEmptyDesc', { search }) : t('shop.gridEmptyDesc')}
            action={
              search ? (
                <Button type="button" onClick={() => onSearchChange('')}>
                  {t('shop.clearProductSearch')}
                </Button>
              ) : (
                <Link
                  to="/search"
                  className="inline-flex h-10 min-h-11 items-center justify-center rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10"
                >
                  {t('shop.exploreOtherProducts')}
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <div
              key={product.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-sm transition-all hover:border-[var(--color-primary)] hover:shadow-md"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[var(--bg-muted)]">
                <SafeImage
                  src={product.thumbnail || product.images[0] || DEFAULT_IMAGE_FALLBACK}
                  alt={product.title}
                  loading="lazy"
                  aspectRatio="4/3"
                  fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                  containerClassName="h-full w-full"
                  className="transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                />
                {product.threeModelKey && (
                  <span className="absolute left-3 top-3 rounded-full bg-[var(--color-primary)]/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
                    {t('shop.threeDModelBadge')}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-4">
                {product.category && (
                  <span className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                    {product.category.name}
                  </span>
                )}
                <Link
                  to={`/product/${product.id}`}
                  className="mb-2 line-clamp-2 text-sm font-bold text-[var(--text-primary)] transition group-hover:text-[var(--color-primary)]"
                >
                  {product.title}
                </Link>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3">
                  <div>
                    <span className="block text-[10px] font-medium text-[var(--text-muted)]">
                      {t('shop.listedPrice')}
                    </span>
                    <span className="text-base font-extrabold tabular-nums text-[var(--color-primary)]">
                      {formatCurrency(product.basePrice)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/product/${product.id}`}
                      aria-label={`${t('shop.viewDetails')}: ${product.title}`}
                      title={t('shop.viewDetails')}
                      className="inline-flex size-11 items-center justify-center rounded-md bg-[var(--bg-elevated)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:size-10"
                    >
                      <Eye className="size-4" aria-hidden="true" />
                    </Link>
                    <Button
                      type="button"
                      size="icon"
                      onClick={(e) => onAddToCart(product, e)}
                      aria-label={`${t('shop.addToCartShort')}: ${product.title}`}
                      title={t('shop.addToCartShort')}
                    >
                      <ShoppingCart className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-12 flex items-center justify-center gap-2 border-t border-[var(--border-default)] pt-6">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            {t('shop.prevPage')}
          </Button>
          <span className="px-3 text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
            {t('shop.pageOf', { page, totalPages })}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          >
            {t('shop.nextPage')}
          </Button>
        </div>
      )}
    </main>
  );
};

export default ShopProductGrid;
