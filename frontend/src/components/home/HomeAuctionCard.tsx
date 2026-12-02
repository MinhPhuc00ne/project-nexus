import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../i18n/config';
import { formatCurrency } from '../../i18n/formatters';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import type { HomeProduct } from './home.types';
import {
  formatAuctionImage,
  type AuctionEntity,
} from '@/features/auction/services/auction.service';

export interface HomeAuctionCardProps {
  product?: HomeProduct;
  auction?: AuctionEntity;
}

export function HomeAuctionCard({ product, auction }: HomeAuctionCardProps) {
  const { t, i18n } = useTranslation('guest');
  const isLive = auction?.status === 'ACTIVE' || auction?.status === 'EXTENDED';
  const isUpcoming =
    !isLive &&
    (auction?.status === 'SCHEDULED' ||
      (auction?.startTime ? new Date(auction.startTime).getTime() > Date.now() : false));

  const targetUrl = auction
    ? `/auction/${auction.id}`
    : product?.id
      ? `/product/${product.id}`
      : '/auction';

  const title =
    auction?.title ||
    auction?.product?.title ||
    auction?.items?.[0]?.title ||
    product?.name ||
    t('home.auctionCard.noData');

  const resolveRealImage = (): string => {
    if (auction?.imageUrl && auction.imageUrl.trim().length > 0) {
      return formatAuctionImage(auction.imageUrl);
    }
    if (auction?.items && auction.items.length > 0) {
      for (const item of auction.items) {
        if (item.images && item.images.length > 0) {
          const valid = item.images.find((u) => typeof u === 'string' && u.trim().length > 0);
          if (valid) return formatAuctionImage(valid);
        }
      }
    }
    if (
      auction?.product &&
      Array.isArray(auction.product.images) &&
      auction.product.images.length > 0
    ) {
      for (const img of auction.product.images) {
        if (img?.imageUrl && img.imageUrl.trim().length > 0) {
          return formatAuctionImage(img.imageUrl);
        }
      }
    }
    if (product?.image && product.image.trim().length > 0) {
      return formatAuctionImage(product.image);
    }
    return '';
  };

  const image = resolveRealImage();

  const currentPrice = auction
    ? Number(auction.currentHighestBid || auction.startingPrice)
    : product?.price || 0;

  const bidsCount =
    auction?.totalBidsCount ?? (auction?.bids?.length || (product?.sold ? product.sold : 0));

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-2 transition-[transform,box-shadow,border-color] duration-[180ms] ease-in-out hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none">
      <Link
        to={targetUrl}
        aria-label={t('home.auctionCard.viewDetailAria', { title })}
        className="relative block aspect-video overflow-hidden rounded-lg bg-[var(--bg-muted)]"
      >
        <SafeImage
          src={image || DEFAULT_IMAGE_FALLBACK}
          alt={title}
          loading="lazy"
          aspectRatio="16/9"
          fallbackSrc={DEFAULT_IMAGE_FALLBACK}
          containerClassName="h-full w-full rounded-lg"
          className="transition duration-300 hover:scale-105 motion-reduce:transition-none"
        />
        <span
          className={`absolute left-2 top-2 rounded px-2 py-1 text-[10px] font-bold text-white shadow-xs ${
            isUpcoming ? 'bg-amber-500' : 'bg-[var(--color-primary)]'
          }`}
        >
          {isUpcoming ? t('home.auctionCard.upcoming') : t('home.auctionCard.live')}
        </span>
        <span className="absolute bottom-2 right-2 rounded-md border border-white/60 bg-slate-900/75 px-2.5 py-1 text-[10px] font-semibold text-white">
          {t('home.auctionCard.details')}
        </span>
      </Link>

      <div className="p-2">
        <Link to={targetUrl} className="inline-flex min-h-11 items-center sm:min-h-0">
          <h3 className="line-clamp-1 text-xs font-bold text-[var(--text-primary)] transition hover:text-[var(--color-primary)]">
            {title}
          </h3>
        </Link>

        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs font-extrabold tabular-nums text-[var(--color-primary)]">
            {currentPrice ? formatCurrency(currentPrice) : '--'}
          </span>

          <span className="text-[10px] tabular-nums text-[var(--text-muted)]">
            {isUpcoming
              ? t('home.auctionCard.opensOn', {
                  date: new Date(auction!.startTime).toLocaleDateString(
                    getIntlLocale(i18n.language),
                  ),
                })
              : bidsCount
                ? t('home.auctionCard.bidsCount', { count: bidsCount })
                : t('home.auctionCard.newlyOpened')}
          </span>
        </div>
      </div>
    </div>
  );
}
