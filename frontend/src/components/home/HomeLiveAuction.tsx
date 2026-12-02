import { ArrowRight, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/skeleton';
import type { AuctionEntity } from '@/features/auction/services/auction.service';
import AuctionSessionCard from '../auction/AuctionSessionCard';

export interface HomeLiveAuctionProps {
  auctions?: AuctionEntity[];
  isLoading?: boolean;
}

export function HomeLiveAuction({ auctions = [], isLoading = false }: HomeLiveAuctionProps) {
  const { t } = useTranslation('auction');
  if (isLoading) {
    return (
      <section className="mt-10 rounded-[28px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:p-7">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <Skeleton variant="text" className="h-3 w-28" />
            <Skeleton variant="text" className="h-8 w-64" />
            <Skeleton variant="text" className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-11 w-44 rounded-xl" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-[440px] rounded-3xl" />
          ))}
        </div>
      </section>
    );
  }
  if (!auctions.length) return null;
  return (
    <section className="mt-10 rounded-[28px] border border-[var(--border-default)] bg-gradient-to-br from-[var(--color-primary)]/8 via-[var(--bg-surface)] to-[var(--bg-elevated)] p-4 sm:p-7">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--color-primary)]">
            <Radio size={14} aria-hidden="true" />
            LIVE AUCTION
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {t(
              auctions.every((auction) => auction.status === 'SCHEDULED')
                ? 'sessions.upcomingTitle'
                : 'sessions.homeTitle',
            )}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
            {t('sessions.homeDescription')}
          </p>
        </div>
        <Link
          to="/auction"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--color-primary)]/30 hover:text-[var(--color-primary)] focus-visible:outline-[var(--color-primary)]"
        >
          {t('sessions.viewAll')}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className={`grid gap-5 sm:grid-cols-2 ${auctions.length > 2 ? 'xl:grid-cols-3' : ''}`}>
        {auctions.slice(0, 3).map((auction) => (
          <AuctionSessionCard key={auction.id} auction={auction} />
        ))}
      </div>
    </section>
  );
}
