import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { getRelatedProducts } from '@/features/catalog/services/products.service';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import useProductResource from './useProductResource';

export default function RelatedProductsSection({ currentProductId }: { currentProductId: string }) {
  const { t } = useTranslation('guest');
  const load = useCallback(() => getRelatedProducts(currentProductId), [currentProductId]);
  const { data: products, loading, error, retry } = useProductResource(load);
  return (
    <section className="pb-12">
      <h2 className="mb-5 text-lg font-bold text-[var(--text-primary)]">
        {t('product.relatedTitle')}
      </h2>
      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-busy="true">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3"
            >
              <Skeleton className="aspect-square w-full rounded-lg" />
              <Skeleton variant="text" lines={2} className="mt-3" />
              <Skeleton variant="text" className="mt-2 h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-[var(--color-danger)]"
        >
          <p>{error}</p>
          <Button type="button" variant="destructive" size="sm" onClick={retry}>
            {t('product.retry')}
          </Button>
        </div>
      ) : !products?.length ? (
        <EmptyState title={t('product.relatedEmpty')} />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="group overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] transition hover:border-[var(--color-primary)] hover:shadow-md"
            >
              <SafeImage
                src={product.images[0] || DEFAULT_IMAGE_FALLBACK}
                alt={product.name}
                loading="lazy"
                aspectRatio="square"
                fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                containerClassName="w-full bg-[var(--bg-elevated)]"
                className="object-contain p-4 transition duration-300 group-hover:scale-105 motion-reduce:transition-none"
              />
              <div className="space-y-2 p-4">
                <h3 className="line-clamp-2 text-sm font-semibold text-[var(--text-primary)] transition group-hover:text-[var(--color-primary)]">
                  {product.name}
                </h3>
                <p className="text-sm font-bold tabular-nums text-[var(--color-primary)]">
                  {product.formattedPrice}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
