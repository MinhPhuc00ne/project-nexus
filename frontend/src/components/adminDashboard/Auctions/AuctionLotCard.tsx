import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Ellipsis, Gavel, Timer, Trophy } from 'lucide-react';
import { getIntlLocale } from '../../../i18n/config';
import { formatCurrency } from '../../../i18n/formatters';
import {
  resolveAuctionImageUrl,
  type AdminAuctionLot,
} from '@/features/auction/services/auction.service';
import { Badge, Button } from '../shared/AdminUI';
import { isKnownAuctionStatus } from './auctionStatuses';
import AuctionLotBidders from './AuctionLotBidders';
import Popup from '../../Popup';
import SafeImage from '../../common/SafeImage';
import AuctionLotNote from './AuctionLotNote';
import {
  AUCTION_AWARD_STATES,
  type AuctionAwardState,
} from '@/features/admin/types/admin-auction-operations.types';

type Props = {
  lot: AdminAuctionLot;
  now: number;
  confirming: boolean;
  busy: boolean;
  refreshing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onEnd: () => void;
  onRefresh: () => void;
  onViewAwards: () => void;
};

export default function AuctionLotCard({
  lot,
  now,
  confirming,
  busy,
  refreshing,
  onConfirm,
  onCancel,
  onEnd,
  onRefresh,
  onViewAwards,
}: Props) {
  const { t, i18n } = useTranslation('admin');
  const locale = getIntlLocale(i18n.language);
  const money = (value: number | string | null | undefined) =>
    value === null || value === undefined ? '—' : formatCurrency(Number(value), i18n.language);
  const date = (value: string) => new Date(value).toLocaleString(locale);

  const [showBids, setShowBids] = useState(false);
  const bidsPanelId = useId();
  const live = lot.lotStatus === 'ACTIVE' || lot.lotStatus === 'EXTENDED';
  const remaining = Math.max(0, Math.ceil((new Date(lot.endTime).getTime() - now) / 1000));
  const countdown =
    remaining > 0
      ? `${Math.floor(remaining / 3600)
          .toString()
          .padStart(2, '0')}:${Math.floor((remaining % 3600) / 60)
          .toString()
          .padStart(2, '0')}:${(remaining % 60).toString().padStart(2, '0')}`
      : t('auctions.lotCard.waitingServer');
  const leader = lot.bids.find((bid) => bid.bidder.id === lot.currentHighestBidderId)?.bidder;
  const award = lot.activeAward;
  const imageUrl = resolveAuctionImageUrl(lot.images?.[0]);

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]">
      <div className="flex items-start gap-4 border-b border-[var(--border-default)] p-5">
        {imageUrl ? (
          <SafeImage
            src={imageUrl}
            alt={lot.title}
            className="size-20 rounded-xl bg-[var(--bg-elevated)] object-cover"
          />
        ) : (
          <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <Gavel size={28} aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">
            {lot.lotNumber === null || lot.lotNumber === undefined
              ? t('auctions.common.unassignedLot')
              : t('auctions.common.lotPrefix', { number: lot.lotNumber })}
          </p>
          <h2 className="mt-1 break-words text-base font-bold text-[var(--text-primary)]">
            {lot.title}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {t('auctions.common.seller')}: {lot.seller?.fullName ?? '—'}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone={live ? 'green' : lot.lotStatus === 'FAILED' ? 'red' : 'gray'}>
              {isKnownAuctionStatus(lot.lotStatus)
                ? t(`auctions.statuses.${lot.lotStatus}`)
                : lot.lotStatus}
            </Badge>
            {lot.isExtended && <Badge tone="amber">{t('auctions.lotCard.extended')}</Badge>}
          </div>
        </div>
      </div>
      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-4 rounded-xl bg-[var(--bg-elevated)] p-4">
          <div>
            <p className="text-xs text-[var(--text-muted)]">{t('auctions.lotCard.highestBid')}</p>
            <p className="mt-1 break-words text-lg font-bold tabular-nums text-[var(--color-primary)]">
              {lot.totalBidsCount > 0
                ? money(lot.currentHighestBid)
                : t('auctions.lotCard.noBidsYet')}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">{t('auctions.lotCard.bidCount')}</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {lot.totalBidsCount}
              </p>
              <button
                type="button"
                aria-label={t('auctions.lotCard.viewBidsAria', { title: lot.title })}
                title={t('auctions.lotCard.viewBidsTitle')}
                aria-haspopup="dialog"
                aria-expanded={showBids}
                aria-controls={bidsPanelId}
                onClick={() => setShowBids(true)}
                className={`inline-flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-primary)]/15 hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:size-9 ${showBids ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]' : 'text-[var(--text-muted)]'}`}
              >
                <Ellipsis size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        {showBids && (
          <Popup
            isOpen
            size="xl"
            title={t('auctions.lotCard.bidsModalTitle', {
              target: lot.lotNumber
                ? t('auctions.common.lotPrefix', { number: lot.lotNumber })
                : lot.title,
            })}
            onClose={() => setShowBids(false)}
            footer={
              <Button variant="secondary" onClick={() => setShowBids(false)}>
                {t('auctions.common.close')}
              </Button>
            }
          >
            <p className="mb-4 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {t('auctions.lotCard.bidsModalSummary', {
                title: lot.title,
                count: lot.totalBidsCount,
              })}
            </p>
            <AuctionLotBidders
              id={bidsPanelId}
              bids={lot.bids}
              leadingBidderId={live ? lot.currentHighestBidderId : null}
            />
          </Popup>
        )}
        <dl className="grid gap-4 text-xs sm:grid-cols-2">
          {[
            [t('auctions.lotCard.startingPrice'), money(lot.startingPrice)],
            [t('auctions.lotCard.reservePrice'), money(lot.reservePrice)],
            [t('auctions.lotCard.bidIncrement'), money(lot.bidIncrement)],
            [t('auctions.lotCard.minNextBid'), money(lot.minimumNextBid)],
            [
              t('auctions.lotCard.leader'),
              leader?.fullName ??
                (lot.currentHighestBidderId ? t('auctions.lotCard.hasLeader') : '—'),
            ],
            [t('auctions.lotCard.startTime'), date(lot.startTime)],
            [t('auctions.lotCard.endTime'), date(lot.endTime)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[var(--text-muted)]">{label}</dt>
              <dd className="mt-1 break-words font-medium tabular-nums text-[var(--text-primary)]">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {lot.hasReservePrice && (
          <p
            className={`text-xs ${lot.reserveMet ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}
          >
            {lot.reserveMet
              ? t('auctions.lotCard.reserveMet')
              : t('auctions.lotCard.reserveNotMet')}
          </p>
        )}
        {live && (
          <p className="flex items-center gap-2 rounded-lg bg-[var(--color-primary)]/10 p-3 text-sm font-semibold tabular-nums text-[var(--color-primary)]">
            <Timer size={17} aria-hidden="true" /> {countdown}
          </p>
        )}
        {award && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-200">
            <p className="font-semibold">
              {t('auctions.lotCard.awardBuyer', { name: award.buyer?.fullName ?? '—' })}
            </p>
            <p className="mt-1 tabular-nums">
              {t('auctions.lotCard.awardOffer', { amount: money(award.offerAmount) })}
            </p>
            <p className="mt-1">
              {(AUCTION_AWARD_STATES as readonly string[]).includes(award.status)
                ? t(`auctions.awardStates.${award.status as AuctionAwardState}`)
                : award.status}
            </p>
          </div>
        )}
        {lot.lotStatus === 'FAILED' && (
          <p className="text-xs text-[var(--text-muted)]">{t('auctions.lotCard.noValidWinner')}</p>
        )}
        <Button variant="secondary" disabled={busy} onClick={onViewAwards}>
          <Trophy size={15} /> {t('auctions.lotCard.viewLotAwards')} <ArrowRight size={14} />
        </Button>
        <AuctionLotNote itemId={lot.id} note={lot.staffNote} onSaved={onRefresh} />
        {live &&
          (confirming ? (
            <section
              aria-label={t('auctions.lotCard.confirmEndAria', { title: lot.title })}
              className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/50 dark:bg-rose-950/40"
            >
              <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                {t('auctions.lotCard.confirmEndTitle')}
              </p>
              <p className="text-xs leading-5 text-rose-800 dark:text-rose-300">
                {t('auctions.lotCard.confirmEndBody')}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="danger" disabled={busy || refreshing} onClick={onEnd}>
                  {busy ? t('auctions.lotCard.ending') : t('auctions.lotCard.confirmEndBtn')}
                </Button>
                <Button variant="secondary" disabled={busy} onClick={onCancel}>
                  {t('auctions.common.cancel')}
                </Button>
              </div>
            </section>
          ) : (
            <Button variant="danger" disabled={busy || refreshing} onClick={onConfirm}>
              {t('auctions.lotCard.endLotBtn')}
            </Button>
          ))}
      </div>
    </article>
  );
}
