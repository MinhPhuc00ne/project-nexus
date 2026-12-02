import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import { HomeCountdown } from './HomeCountdown';
import { HomeAuctionCard } from './HomeAuctionCard';
import {
  formatAuctionImage,
  type AuctionEntity,
} from '@/features/auction/services/auction.service';

export interface HomeLiveAuctionProps {
  auctions?: AuctionEntity[];
  isLoading?: boolean;
}

export function HomeLiveAuction({ auctions, isLoading = false }: HomeLiveAuctionProps) {
  if (isLoading) {
    return (
      <section className="mt-5 rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-4">
          <Skeleton variant="text" className="h-4 w-36" />
          <Skeleton variant="text" className="h-6 w-28 rounded-full" />
        </div>
        <div className="mt-4 space-y-2">
          <Skeleton variant="text" className="h-5 w-64" />
          <Skeleton variant="text" className="h-4 w-96 max-w-full" />
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <Skeleton className="aspect-video w-full rounded-[18px]" />
          <div className="space-y-4 rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
            <Skeleton variant="text" className="h-4 w-32" />
            <Skeleton variant="text" className="h-7 w-3/4" />
            <Skeleton variant="text" lines={2} />
            <Skeleton className="h-24 w-full rounded-xl" />
            <div className="flex gap-3">
              <Skeleton className="h-11 flex-1 rounded-xl" />
              <Skeleton className="h-11 w-32 rounded-xl" />
            </div>
          </div>
        </div>
      </section>
    );
  }
  if (!auctions || auctions.length === 0) return null;
  return <HomeLiveAuctionContent auctions={auctions} />;
}

function resolveRealImage(auc: AuctionEntity): string {
  if (auc.imageUrl?.trim()) {
    return formatAuctionImage(auc.imageUrl);
  }
  const itemImg = auc.items
    ?.flatMap((item) => item.images ?? [])
    .find((u) => typeof u === 'string' && u.trim().length > 0);
  if (itemImg) return formatAuctionImage(itemImg);

  const productImg = auc.product?.images?.find((img) => img?.imageUrl?.trim());
  return productImg?.imageUrl ? formatAuctionImage(productImg.imageUrl) : '';
}

function getAuctionLotLabel(auc: AuctionEntity, t: TFunction<'guest'>): string {
  const lotNumber = auc.items?.[0]?.lotNumber;
  if (lotNumber) return t('home.liveAuction.lotNumber', { num: lotNumber });
  if (auc.id) return t('home.liveAuction.lotCode', { code: formatShortCode(auc.id, 'AUC') });
  return t('home.liveAuction.specialLot');
}

function HomeLiveAuctionContent({ auctions }: { auctions: AuctionEntity[] }) {
  const { t } = useTranslation('guest');

  const featuredAuction = auctions[0];
  const isLive = featuredAuction.status === 'ACTIVE' || featuredAuction.status === 'EXTENDED';
  const isUpcoming = Boolean(
    featuredAuction &&
    !isLive &&
    (featuredAuction.status === 'SCHEDULED' ||
      (featuredAuction.startTime
        ? new Date(featuredAuction.startTime).getTime() > Date.now()
        : false)),
  );
  const targetDateStr = featuredAuction
    ? isUpcoming
      ? featuredAuction.startTime
      : featuredAuction.endTime
    : undefined;
  if (!featuredAuction) return null;

  const featuredTitle =
    featuredAuction.title ||
    featuredAuction.product?.title ||
    featuredAuction.items?.[0]?.title ||
    t('home.liveAuction.defaultTitle');

  const featuredImage = resolveRealImage(featuredAuction);
  const lotLabel = getAuctionLotLabel(featuredAuction, t);

  const itemsCount = featuredAuction.items?.length || 0;

  const featuredPrice = Number(
    featuredAuction.currentHighestBid || featuredAuction.startingPrice || 0,
  );

  const depositVal = Math.round(Number(featuredAuction.startingPrice || 0) * 0.1);

  const targetUrl = `/auction/${featuredAuction.id}`;

  return (
    <section className="mt-5 rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-4">
        <div className="flex items-center gap-2 text-[var(--color-primary)]">
          <span className="inline-flex h-2 w-2 rounded-full bg-[var(--color-primary)]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.12em]">
            {t('home.liveAuction.exclusiveFeature')}
          </span>
        </div>

        <div className="rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
          {t('home.liveAuction.liveRoomTag')}
        </div>
      </div>

      <div className="mt-4">
        <h2 className="text-[15px] font-extrabold uppercase tracking-[0.04em] text-[var(--text-primary)]">
          {t('home.liveAuction.heading')}
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {t('home.liveAuction.subheading')}
        </p>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="relative aspect-video overflow-hidden rounded-[18px] border border-[var(--border-default)] bg-slate-950">
          <SafeImage
            src={featuredImage || DEFAULT_IMAGE_FALLBACK}
            alt={featuredTitle}
            loading="lazy"
            aspectRatio="16/9"
            fallbackSrc={DEFAULT_IMAGE_FALLBACK}
            containerClassName="h-full w-full"
          />
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <span
              className={`rounded px-2.5 py-1 text-[10px] font-bold text-white shadow-xs ${
                isUpcoming ? 'bg-amber-500' : 'bg-red-500'
              }`}
            >
              {isUpcoming ? t('home.liveAuction.upcomingBadge') : t('home.liveAuction.liveBadge')}
            </span>
            {itemsCount > 1 && (
              <span className="rounded bg-[var(--color-primary)] px-2.5 py-1 text-[10px] font-bold tabular-nums text-white shadow-xs">
                {t('home.liveAuction.lotsCount', { count: itemsCount })}
              </span>
            )}
            <span className="rounded border border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-2.5 py-1 text-[10px] font-semibold text-[var(--color-primary)]">
              {t('home.liveAuction.realInspection')}
            </span>
          </div>
          <span className="absolute right-3 top-3 rounded bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold text-amber-200 backdrop-blur-xs">
            {t('home.liveAuction.depositBadge')}
          </span>
          <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]/92 p-2 backdrop-blur-sm">
            <span className="text-[10px] font-medium text-[var(--text-secondary)]">
              {t('home.liveAuction.viewMode')}
            </span>
            <div className="flex gap-2">
              <Link
                to={targetUrl}
                className="inline-flex min-h-11 items-center rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-[10px] font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0"
              >
                {t('home.liveAuction.enterRoom')}
              </Link>
            </div>
          </div>
        </div>

        <div className="rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] tabular-nums text-[var(--text-muted)]">
              {lotLabel}
            </span>

            <span className="rounded bg-emerald-500/12 px-2 py-1 text-[10px] font-semibold text-[var(--color-success)]">
              {t('home.liveAuction.sellerKycVerified')}
            </span>
          </div>

          <h3 className="mt-4 line-clamp-2 text-[22px] font-extrabold text-[var(--text-primary)]">
            {featuredTitle}
          </h3>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {isUpcoming ? t('home.liveAuction.upcomingDesc') : t('home.liveAuction.liveDesc')}
          </p>

          <div className="mt-5 grid grid-cols-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {isUpcoming
                  ? t('home.liveAuction.startingPrice')
                  : t('home.liveAuction.currentPrice')}
              </p>
              <p className="mt-2 text-[22px] font-extrabold tabular-nums text-[var(--color-primary)] sm:text-[24px]">
                {formatCurrency(featuredPrice)}
              </p>
              <p className="text-[11px] tabular-nums text-[var(--text-muted)]">
                {t('home.liveAuction.depositAmount', { amount: formatCurrency(depositVal) })}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {isUpcoming ? t('home.liveAuction.startsIn') : t('home.liveAuction.endsIn')}
              </p>
              <div className="mt-2 flex justify-end">
                <HomeCountdown endsAt={targetDateStr} />
              </div>
              <p className="mt-2 text-[11px] text-[var(--color-danger)]">
                {isUpcoming
                  ? t('home.liveAuction.statusScheduled')
                  : t('home.liveAuction.antiSnipingActive')}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to={targetUrl}
              className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-xl px-5 py-3 text-center text-sm font-bold text-white shadow-md transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                isUpcoming
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)]'
              }`}
            >
              {isUpcoming
                ? t('home.liveAuction.viewAndSchedule')
                : t('home.liveAuction.placeBidNow')}
            </Link>

            <Link
              to={targetUrl}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-5 py-3 text-center text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              {t('home.liveAuction.roomDetails')}
            </Link>
          </div>
        </div>
      </div>

      {auctions.length > 1 && (
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {auctions.slice(1, 4).map((auction) => (
            <HomeAuctionCard key={auction.id} auction={auction} />
          ))}
        </div>
      )}
    </section>
  );
}
