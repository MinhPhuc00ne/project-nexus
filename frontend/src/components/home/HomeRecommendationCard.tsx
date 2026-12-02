import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Star, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '../../i18n/formatters';
import { addToCart } from '@/features/cart/services/cart';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import type { HomeProduct } from './home.types';

export interface HomeRecommendationCardProps {
  product: HomeProduct;
}

export function HomeRecommendationCard({ product }: HomeRecommendationCardProps) {
  const { t } = useTranslation('guest');
  const prodId = String(product.id);
  const safePrice = product.price ?? 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (safePrice <= 0) return;
    addToCart(
      {
        id: prodId,
        productId: prodId,
        name: product.name,
        price: safePrice,
        formattedPrice: formatCurrency(safePrice),
        img: product.image || DEFAULT_IMAGE_FALLBACK,
        shopName: t('home.recommendationCard.defaultShopName'),
      },
      1,
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] transition-[transform,box-shadow,border-color] duration-[180ms] ease-in-out hover:-translate-y-0.5 hover:border-[var(--color-primary)] hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none">
      <Link
        to={`/product/${prodId}`}
        className="relative block aspect-square overflow-hidden bg-[var(--bg-muted)]"
      >
        <SafeImage
          src={product.image || DEFAULT_IMAGE_FALLBACK}
          alt={product.name}
          loading="lazy"
          aspectRatio="square"
          fallbackSrc={DEFAULT_IMAGE_FALLBACK}
          containerClassName="h-full w-full"
          className="transition duration-300 hover:scale-105 motion-reduce:transition-none"
        />
        <span className="absolute left-2 top-2 rounded bg-[#f24e1e] px-2 py-1 text-[9px] font-bold text-white">
          {product.badge ||
            (typeof product.id === 'number' && product.id % 2 === 0
              ? t('home.recommendationCard.hotBadge')
              : t('home.recommendationCard.mallBadge'))}
        </span>
      </Link>

      <div className="p-2.5 sm:p-3">
        <p className="truncate text-[10px] text-[var(--text-muted)]">
          {t('home.recommendationCard.defaultShopName')} ·{' '}
          <span className="text-[var(--color-success)]">
            ● {t('home.recommendationCard.active')}
          </span>
        </p>

        <Link to={`/product/${prodId}`}>
          <h3 className="mt-1 line-clamp-2 min-h-[34px] text-xs font-semibold text-[var(--text-primary)] transition hover:text-[var(--color-primary)]">
            {product.name || t('home.recommendationCard.noData')}
          </h3>
        </Link>

        <div className="mt-2 flex items-center gap-1 text-[10px] tabular-nums">
          <Star size={12} className="fill-amber-400 text-amber-400" aria-hidden="true" />
          <span className="font-semibold text-[var(--text-secondary)]">
            {product.rating ?? '--'}
          </span>
          <span className="text-[var(--text-muted)]">
            {t('home.recommendationCard.soldCount', { count: product.sold ?? '--' })}
          </span>
        </div>

        <p className="mt-2 text-sm font-extrabold tabular-nums text-orange-600 dark:text-orange-400">
          {safePrice > 0 ? formatCurrency(safePrice) : '--'}
        </p>

        <p className="mt-2 flex items-center gap-1 text-[10px] text-[var(--color-success)]">
          <Truck size={12} aria-hidden="true" /> {t('home.recommendationCard.fastShipping')}
        </p>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={safePrice <= 0}
          onClick={handleAdd}
          className="mt-2 w-full"
        >
          {t('home.recommendationCard.addToCart')}
        </Button>
      </div>
    </div>
  );
}
