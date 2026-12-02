import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../i18n/formatters';
import { SafeImage } from '../common/SafeImage';
import type { HomeProduct } from './home.types';

export interface HomeFlashSaleCardProps {
  product: HomeProduct;
}

export function HomeFlashSaleCard({ product }: HomeFlashSaleCardProps) {
  const { t } = useTranslation('guest');
  // The card used to translate ids 1 to 4 into slugs like `ap-tourbillon`,
  // because the section was filled with four hardcoded products. It shows real
  // ones now, so the link is the product's own id.
  return (
    <Link
      to={`/product/${encodeURIComponent(String(product.id))}`}
      className="block overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-2 transition-[transform,box-shadow,border-color] duration-[180ms] ease-in-out hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none"
    >
      <div className="relative aspect-square overflow-hidden rounded-lg border border-[var(--border-default)] bg-[var(--bg-muted)] p-1">
        {product.image ? (
          <SafeImage
            src={product.image}
            alt={product.name}
            loading="lazy"
            aspectRatio="square"
            containerClassName="h-full w-full rounded-md"
            className="transition duration-300 hover:scale-105 motion-reduce:transition-none"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="text-xs text-[var(--text-muted)]">{t('home.flashSale.noImage')}</span>
          </div>
        )}
        {product.discount ? (
          <span className="absolute left-2 top-2 rounded bg-[#f24e1e] px-2 py-1 text-[10px] font-bold tabular-nums text-white shadow-sm">
            -{product.discount}%
          </span>
        ) : null}
      </div>

      <div className="px-1 pb-1 pt-2">
        <h3 className="truncate text-xs font-semibold text-[var(--text-primary)] transition hover:text-orange-600 dark:hover:text-orange-400">
          {product.name}
        </h3>

        <div className="mt-1 flex items-baseline gap-2">
          <p className="text-sm font-extrabold tabular-nums text-orange-600 dark:text-orange-400">
            {product.price ? formatCurrency(product.price) : '--'}
          </p>
          {product.oldPrice ? (
            <p className="truncate text-[10px] tabular-nums text-[var(--text-muted)] line-through">
              {formatCurrency(product.oldPrice)}
            </p>
          ) : null}
        </div>

        {/* How many have sold, when that is known. */}
        {typeof product.sold === 'number' && product.sold > 0 && (
          <p className="mt-2 text-[10px] font-semibold tabular-nums text-[var(--text-secondary)]">
            {t('home.flashSale.soldCount', { count: product.sold })}
          </p>
        )}
      </div>
    </Link>
  );
}
