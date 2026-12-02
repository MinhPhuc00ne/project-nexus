import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import {
  ShieldCheck,
  Sliders,
  Clock,
  MessageSquare,
  Scan,
  RotateCw,
  UserCheck,
  Star,
  CheckCircle2,
} from 'lucide-react';
import type { AuctionTabKey } from './types';
import type {
  AuctionEntity,
  AuctionConsignmentItem,
} from '@/features/auction/services/auction.service';
import { getLotBidHistory } from './bidHistory';
import {
  getShopReviewsApi,
  type ShopReviewItem,
} from '@/features/reviews/services/reviews.service';
import { useAuth } from '../../contexts/AuthContext';
import {
  Badge,
  EmptyState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui';

interface AuctionDetailTabsProps {
  activeTab: AuctionTabKey;
  setActiveTab: (tab: AuctionTabKey) => void;
  auction?: AuctionEntity | null;
  selectedItem?: AuctionConsignmentItem | null;
  hasItems?: boolean;
}

export const AuctionDetailTabs: React.FC<AuctionDetailTabsProps> = ({
  activeTab,
  setActiveTab,
  auction,
  selectedItem,
  hasItems: _hasItems,
}) => {
  const { t, i18n } = useTranslation('auction');
  const { user: currentUser } = useAuth();
  const hasItems =
    _hasItems ??
    Boolean(selectedItem || auction?.product || (auction?.items && auction.items.length > 0));

  const historyLot = selectedItem ?? auction?.items?.[0];
  const uniqueBids = getLotBidHistory(auction, historyLot);
  const bidsCount = historyLot
    ? Math.max(historyLot.totalBidsCount ?? 0, uniqueBids.length)
    : Math.max(auction?.totalBidsCount ?? 0, uniqueBids.length);
  const [reviews, setReviews] = useState<ShopReviewItem[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  useEffect(() => {
    const sellerId = auction?.seller?.id || auction?.sellerId;
    if (sellerId && activeTab === 'reviews') {
      setIsLoadingReviews(true);
      getShopReviewsApi(sellerId)
        .then((res) => {
          setReviews(res.items || []);
        })
        .catch(() => {
          setReviews([]);
        })
        .finally(() => {
          setIsLoadingReviews(false);
        });
    }
  }, [auction?.seller?.id, auction?.sellerId, activeTab]);

  return (
    <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-2xl overflow-hidden mb-10 shadow-xs">
      <div
        role="tablist"
        className="flex items-center border-b border-[var(--border-default)] bg-[var(--bg-elevated)] overflow-x-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'certs'}
          className={`inline-flex min-h-11 items-center gap-2 px-5 py-3 text-xs font-semibold border-none bg-transparent cursor-pointer whitespace-nowrap transition border-b-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] ${
            activeTab === 'certs'
              ? 'text-[var(--text-primary)] font-bold bg-[var(--bg-surface)] border-b-2 border-[var(--color-primary)]'
              : 'text-[var(--text-secondary)] border-b-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]/60'
          }`}
          onClick={() => setActiveTab('certs')}
        >
          <ShieldCheck
            className="w-4 h-4 text-[var(--color-success)] shrink-0"
            aria-hidden="true"
          />
          <span>{t('tabs.certs')}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'specs'}
          className={`inline-flex min-h-11 items-center gap-2 px-5 py-3 text-xs font-semibold border-none bg-transparent cursor-pointer whitespace-nowrap transition border-b-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] ${
            activeTab === 'specs'
              ? 'text-[var(--text-primary)] font-bold bg-[var(--bg-surface)] border-b-2 border-[var(--color-primary)]'
              : 'text-[var(--text-secondary)] border-b-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]/60'
          }`}
          onClick={() => setActiveTab('specs')}
        >
          <Sliders className="w-4 h-4 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
          <span>{t('tabs.specs')}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          className={`inline-flex min-h-11 items-center gap-2 px-5 py-3 text-xs font-semibold border-none bg-transparent cursor-pointer whitespace-nowrap transition border-b-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] tabular-nums ${
            activeTab === 'history'
              ? 'text-[var(--text-primary)] font-bold bg-[var(--bg-surface)] border-b-2 border-[var(--color-primary)]'
              : 'text-[var(--text-secondary)] border-b-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]/60'
          }`}
          onClick={() => setActiveTab('history')}
        >
          <Clock className="w-4 h-4 text-[var(--color-warning)] shrink-0" aria-hidden="true" />
          <span>{t('tabs.history', { count: bidsCount })}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reviews'}
          className={`inline-flex min-h-11 items-center gap-2 px-5 py-3 text-xs font-semibold border-none bg-transparent cursor-pointer whitespace-nowrap transition border-b-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] ${
            activeTab === 'reviews'
              ? 'text-[var(--text-primary)] font-bold bg-[var(--bg-surface)] border-b-2 border-[var(--color-primary)]'
              : 'text-[var(--text-secondary)] border-b-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]/60'
          }`}
          onClick={() => setActiveTab('reviews')}
        >
          <MessageSquare
            className="w-4 h-4 text-[var(--color-primary)] shrink-0"
            aria-hidden="true"
          />
          <span>{t('tabs.reviews')}</span>
        </button>
      </div>

      <div className="p-4 sm:p-6">
        {/* TAB 1: CERTS & INFO */}
        {activeTab === 'certs' &&
          (() => {
            if (!hasItems) {
              return (
                <EmptyState
                  icon={
                    <ShieldCheck className="size-7 text-[var(--text-muted)]" aria-hidden="true" />
                  }
                  title={t('tabs.noCertsTitle')}
                  description={t('tabs.noCertsDesc')}
                />
              );
            }

            const activeItem = selectedItem || auction?.items?.[0];
            const certNumber =
              activeItem?.appraisalCertificateNumber ||
              (auction?.id
                ? formatShortCode(auction.id, 'NX-3D').replace(/^#/, '')
                : 'NX-3D-AP2025X');
            const appraisalAgency = activeItem?.appraisalAgency || t('tabs.defaultAgency');

            return (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 flex-wrap bg-[var(--bg-elevated)] p-4 rounded-xl border border-[var(--border-default)]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-500/15 text-[var(--color-success)] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
                        {t('tabs.certHeading')}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] m-0 mt-0.5">
                        {t('tabs.certCodeLabel')}{' '}
                        <strong className="text-[var(--text-primary)] font-mono tabular-nums">
                          {certNumber}
                        </strong>{' '}
                        • {appraisalAgency}
                      </p>
                    </div>
                  </div>
                  <Badge variant="success" size="md">
                    <UserCheck size={14} aria-hidden="true" /> {t('tabs.verifiedValid')}
                  </Badge>
                </div>

                {activeItem && (
                  <div className="bg-[var(--color-primary)]/8 border border-[var(--color-primary)]/20 rounded-xl p-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-[var(--text-secondary)]">
                      <div>
                        <span className="text-[var(--text-muted)] block text-[11px]">
                          {t('tabs.consignmentRecord')}
                        </span>
                        <strong className="text-[var(--text-primary)]">
                          {t('tabs.lotTitle', {
                            number: activeItem.lotNumber ?? 1,
                            title: activeItem.title,
                          })}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)] block text-[11px]">
                          {t('tabs.agencyLabel')}
                        </span>
                        <strong className="text-[var(--color-primary)]">{appraisalAgency}</strong>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)] block text-[11px]">
                          {t('tabs.appraisalStatusLabel')}
                        </span>
                        <span className="text-[var(--color-success)] font-bold">
                          {t('tabs.originVerified')}
                        </span>
                      </div>
                    </div>

                    {activeItem.certificateImages && activeItem.certificateImages.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-[var(--color-primary)]/20">
                        <span className="text-[var(--text-secondary)] block text-[11px] mb-2 font-semibold">
                          {t('tabs.attachedCerts')}
                        </span>
                        <div className="flex items-center gap-2 flex-wrap">
                          {activeItem.certificateImages.map((cImg, idx) => (
                            <a
                              key={idx}
                              href={cImg}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-11 sm:min-h-8 items-center gap-1.5 px-3 py-1 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]/50 transition text-[11px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                            >
                              <span>{t('tabs.certDoc', { index: idx + 1 })}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {auction?.description && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                      {t('tabs.itemDescriptionHeading')}
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-elevated)] border border-[var(--border-default)] p-4 rounded-xl m-0">
                      {auction.description}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]">
                    <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 text-xs font-bold mb-1">
                      <Scan size={14} aria-hidden="true" /> {t('tabs.card1Title')}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                      {t('tabs.card1Desc')}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]">
                    <div className="flex items-center gap-2 text-[var(--color-primary)] text-xs font-bold mb-1">
                      <ShieldCheck size={14} aria-hidden="true" /> {t('tabs.card2Title')}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                      {t('tabs.card2Desc')}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]">
                    <div className="flex items-center gap-2 text-[var(--color-warning)] text-xs font-bold mb-1">
                      <RotateCw size={14} aria-hidden="true" /> {t('tabs.card3Title')}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                      {t('tabs.card3Desc')}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* TAB 2: SPECS */}
        {activeTab === 'specs' &&
          (() => {
            if (!hasItems) {
              return (
                <EmptyState
                  icon={<Sliders className="size-7 text-[var(--text-muted)]" aria-hidden="true" />}
                  title={t('tabs.noSpecsTitle')}
                  description={t('tabs.noSpecsDesc')}
                />
              );
            }

            const activeItem = selectedItem || auction?.items?.[0];
            return (
              <Table regionLabel={t('tabs.specs')} className="text-xs">
                <TableBody>
                  {activeItem && (
                    <TableRow className="bg-[var(--color-primary)]/8">
                      <TableCell className="font-bold text-[var(--color-primary)] w-1/3">
                        {t('tabs.selectedLot')}
                      </TableCell>
                      <TableCell className="text-[var(--text-primary)] font-bold">
                        {t('tabs.lotTitle', {
                          number: activeItem.lotNumber ?? 1,
                          title: activeItem.title,
                        })}
                      </TableCell>
                    </TableRow>
                  )}
                  {activeItem?.description && (
                    <TableRow>
                      <TableCell className="font-bold text-[var(--text-secondary)]">
                        {t('tabs.itemDesc')}
                      </TableCell>
                      <TableCell className="text-[var(--text-secondary)] leading-relaxed">
                        {activeItem.description}
                      </TableCell>
                    </TableRow>
                  )}
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)] w-1/3">
                      {t('tabs.sessionTitle')}
                    </TableCell>
                    <TableCell className="text-[var(--text-primary)] font-semibold">
                      {auction?.title || t('tabs.publicAuctionFallback')}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)]">
                      {t('tabs.auctionIdLabel')}
                    </TableCell>
                    <TableCell className="font-mono text-[var(--text-secondary)] tabular-nums">
                      {auction?.id ? formatShortCode(auction.id, 'AUC') : t('tabs.updating')}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)]">
                      {t('tabs.startingPrice')}
                    </TableCell>
                    <TableCell className="text-[var(--text-primary)] font-bold tabular-nums">
                      {activeItem?.startingPrice
                        ? formatCurrency(Number(activeItem.startingPrice), i18n.language)
                        : activeItem?.proposedStartingPrice
                          ? formatCurrency(Number(activeItem.proposedStartingPrice), i18n.language)
                          : auction?.startingPrice
                            ? formatCurrency(Number(auction.startingPrice), i18n.language)
                            : t('tabs.notSet')}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)]">
                      {t('tabs.minIncrement')}
                    </TableCell>
                    <TableCell className="text-[var(--color-primary)] font-bold tabular-nums">
                      {activeItem?.bidIncrement
                        ? `+${formatCurrency(Number(activeItem.bidIncrement), i18n.language)}`
                        : activeItem?.proposedBidIncrement
                          ? `+${formatCurrency(Number(activeItem.proposedBidIncrement), i18n.language)}`
                          : auction?.bidIncrement
                            ? `+${formatCurrency(Number(auction.bidIncrement), i18n.language)}`
                            : `+${formatCurrency(1000, i18n.language)}`}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)]">
                      {t('tabs.minBuyerRep')}
                    </TableCell>
                    <TableCell className="text-[var(--text-primary)] font-bold tabular-nums">
                      {t('tabs.repPoints', { score: auction?.minBuyerReputation ?? 40 })}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)]">
                      {t('tabs.minSellerRep')}
                    </TableCell>
                    <TableCell className="text-[var(--text-primary)] font-bold tabular-nums">
                      {t('tabs.repPoints', { score: auction?.minSellerReputation ?? 50 })}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)]">
                      {t('tabs.escrowMech')}
                    </TableCell>
                    <TableCell className="text-[var(--text-primary)]">
                      <span className="font-semibold text-[var(--color-success)]">
                        {t('tabs.escrowMechLock')}
                      </span>{' '}
                      <span className="font-semibold text-[var(--color-primary)]">
                        {t('tabs.escrowMechRefund')}
                      </span>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)]">
                      {t('tabs.startTime')}
                    </TableCell>
                    <TableCell className="text-[var(--text-secondary)] tabular-nums">
                      {auction?.startTime
                        ? new Date(auction.startTime).toLocaleString(getIntlLocale(i18n.language))
                        : t('tabs.liveNow')}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)]">
                      {t('tabs.endTime')}
                    </TableCell>
                    <TableCell className="text-[var(--text-secondary)] tabular-nums">
                      {auction?.endTime
                        ? new Date(auction.endTime).toLocaleString(getIntlLocale(i18n.language))
                        : t('tabs.notScheduled')}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-bold text-[var(--text-secondary)]">
                      {t('tabs.antiSnipingStatus')}
                    </TableCell>
                    <TableCell>
                      <Badge variant={auction?.isExtended ? 'warning' : 'secondary'}>
                        {auction?.isExtended ? t('tabs.extendedBadge') : t('tabs.readyBadge')}
                      </Badge>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            );
          })()}

        {/* TAB 3: BID HISTORY */}
        {activeTab === 'history' && (
          <div>
            {historyLot && (
              <p className="mb-4 text-sm font-semibold text-[var(--text-primary)]">
                {t('tabs.lotTitle', {
                  number: historyLot.lotNumber ?? 1,
                  title: historyLot.title,
                })}
              </p>
            )}
            {bidsCount > uniqueBids.length && (
              <p className="mb-3 text-xs text-[var(--text-secondary)] tabular-nums">
                {t('tabs.showingLatestBids', { shown: uniqueBids.length, total: bidsCount })}
              </p>
            )}
            {uniqueBids.length === 0 ? (
              <EmptyState
                icon={<Clock className="size-7 text-[var(--text-muted)]" aria-hidden="true" />}
                title={t('tabs.noBidsTitle')}
                description={t('tabs.noBids')}
              />
            ) : (
              <Table regionLabel={t('tabs.bidHistoryTableAria')} className="text-xs">
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('tabs.colBidder')}</TableHead>
                    <TableHead>{t('tabs.colAmount')}</TableHead>
                    <TableHead>{t('tabs.colTime')}</TableHead>
                    <TableHead>{t('tabs.colEscrow')}</TableHead>
                    <TableHead>{t('tabs.colStatus')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {uniqueBids.map((bid, idx) => {
                    const isMe =
                      (currentUser?.id && bid.bidder?.id === currentUser.id) ||
                      (currentUser?.fullName && bid.bidder?.fullName === currentUser.fullName) ||
                      bid.bidder?.fullName?.toLowerCase().includes('current account') ||
                      bid.bidder?.id === 'current-user';

                    const rawName = bid.bidder?.fullName || t('tabs.anonymousUser');
                    const displayName = isMe
                      ? currentUser?.fullName || rawName.replace(/\s*\(Current account\)$/i, '')
                      : rawName;

                    return (
                      <TableRow
                        key={bid.id || idx}
                        className={idx === 0 ? 'bg-amber-500/8' : undefined}
                      >
                        <TableCell className="font-semibold text-[var(--text-primary)]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{displayName}</span>
                            {isMe && (
                              <Badge variant="primary" size="sm">
                                {t('tabs.youBadge')}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell
                          className={`font-bold tabular-nums ${
                            idx === 0
                              ? 'text-[var(--color-danger)] text-sm'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {formatCurrency(Number(bid.bidAmount), i18n.language)}
                        </TableCell>
                        <TableCell className="text-[var(--text-secondary)] tabular-nums">
                          {new Date(bid.placedAt).toLocaleTimeString(getIntlLocale(i18n.language))}{' '}
                          ({new Date(bid.placedAt).toLocaleDateString(getIntlLocale(i18n.language))}
                          )
                        </TableCell>
                        <TableCell>
                          <span className="text-[var(--color-success)] font-semibold">
                            {t('tabs.depositLocked')}
                          </span>
                        </TableCell>
                        <TableCell>
                          {idx === 0 ? (
                            <Badge variant="warning">{t('tabs.leadingBadge')}</Badge>
                          ) : (
                            <span className="text-[var(--text-muted)]">
                              {t('tabs.outbidStatus')}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        )}

        {/* TAB 4: REVIEWS */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-default)]">
              <div className="text-3xl font-black text-[var(--color-warning)] tabular-nums">
                {reviews.length > 0
                  ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
                  : '5.0'}
              </div>
              <div>
                <div className="flex text-[var(--color-warning)] text-sm" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={15} className="fill-current" />
                  ))}
                </div>
                <p className="text-xs text-[var(--text-secondary)] m-0 mt-0.5 tabular-nums">
                  {t('tabs.verifiedReviewsCount', { count: reviews.length })}
                </p>
              </div>
            </div>

            {isLoadingReviews ? (
              <div role="status" aria-label={t('tabs.loadingReviews')} className="space-y-3 py-2">
                <span className="sr-only">{t('tabs.loadingReviews')}</span>
                <Skeleton variant="rectangular" className="h-20 rounded-xl" />
                <Skeleton variant="rectangular" className="h-20 rounded-xl" />
              </div>
            ) : reviews.length === 0 ? (
              <EmptyState
                icon={
                  <MessageSquare className="size-7 text-[var(--text-muted)]" aria-hidden="true" />
                }
                title={t('tabs.noReviewsTitle')}
                description={t('tabs.noReviewsDesc')}
              />
            ) : (
              <div className="space-y-3">
                {reviews.map((r) => (
                  <div
                    key={r.id}
                    className="border border-[var(--border-default)] rounded-xl p-4 bg-[var(--bg-surface)]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {r.reviewer?.fullName || t('tabs.anonymousBuyer')}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {new Date(r.createdAt).toLocaleDateString(getIntlLocale(i18n.language))}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[var(--color-warning)] mb-1">
                      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} size={12} className="fill-current" />
                        ))}
                      </span>
                      <span className="text-[var(--color-success)] font-semibold text-[10px] ml-1">
                        {t('tabs.deliveredVerified')}
                      </span>
                    </div>
                    {r.comment && (
                      <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                        {r.comment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default AuctionDetailTabs;
