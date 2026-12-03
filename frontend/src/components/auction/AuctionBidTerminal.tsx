import React, { useState, useEffect, useRef } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import {
  Gavel,
  Truck,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Award,
  CheckCircle2,
  Lock,
  Bell,
  AlertCircle,
  Trophy,
} from 'lucide-react';
import type {
  AuctionEntity,
  AuctionConsignmentItem,
} from '@/features/auction/services/auction.service';
import { Badge, Button, Dialog, DialogFooter, DialogHeader, DialogTitle, Input } from '../ui';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface AuctionBidTerminalProps {
  auction?: AuctionEntity | null;
  selectedItem?: AuctionConsignmentItem | null;
  timeLeft: number;
  currentPrice: number;
  leadingBidder: string;
  onBidSuccess: (amount: number) => Promise<void> | void;
  isEligible?: boolean;
  eligibilityReason?: string;
  isFlaggedViewOnly?: boolean;
  totalBidsCount?: number;
  buyerReputationScore?: number;
  requiredReputationScore?: number;
  hasItems?: boolean;
  isCurrentUserLeading?: boolean;
  hasCurrentUserBid?: boolean;
}

export const AuctionBidTerminal: React.FC<AuctionBidTerminalProps> = ({
  auction,
  selectedItem,
  timeLeft,
  currentPrice,
  leadingBidder,
  onBidSuccess,
  isEligible = true,
  eligibilityReason,
  isFlaggedViewOnly = false,
  totalBidsCount,
  buyerReputationScore,
  requiredReputationScore,
  hasItems: _hasItems,
  isCurrentUserLeading = false,
  hasCurrentUserBid = false,
}) => {
  const { t, i18n } = useTranslation('auction');
  const rawIncrement =
    selectedItem?.bidIncrement !== undefined &&
    selectedItem?.bidIncrement !== null &&
    Number(selectedItem.bidIncrement) > 0
      ? Number(selectedItem.bidIncrement)
      : selectedItem?.proposedBidIncrement !== undefined &&
          selectedItem?.proposedBidIncrement !== null &&
          Number(selectedItem.proposedBidIncrement) > 0
        ? Number(selectedItem.proposedBidIncrement)
        : auction?.bidIncrement
          ? Number(auction.bidIncrement)
          : 1000;
  const minIncrement = rawIncrement > 0 ? rawIncrement : 1000;

  const rawStartPrice =
    selectedItem?.startingPrice !== undefined &&
    selectedItem?.startingPrice !== null &&
    Number(selectedItem.startingPrice) > 0
      ? Number(selectedItem.startingPrice)
      : selectedItem?.proposedStartingPrice !== undefined &&
          selectedItem?.proposedStartingPrice !== null &&
          Number(selectedItem.proposedStartingPrice) > 0
        ? Number(selectedItem.proposedStartingPrice)
        : auction?.startingPrice
          ? Number(auction.startingPrice)
          : auction?.product?.basePrice
            ? Number(auction.product.basePrice)
            : 0;
  const startPriceVal = Number(rawStartPrice) || 0;

  const bidsCount = totalBidsCount ?? auction?.totalBidsCount ?? (auction?.bids?.length || 0);
  const isFirstBid = bidsCount === 0 || Number(currentPrice) === 0;

  const minValidBid = isFirstBid
    ? startPriceVal > 0
      ? startPriceVal
      : minIncrement
    : (currentPrice > 0 ? currentPrice : startPriceVal) + minIncrement;

  const basePrice = currentPrice > 0 ? currentPrice : startPriceVal;

  const [customBidAmount, setCustomBidAmount] = useState(
    isFirstBid
      ? startPriceVal > 0
        ? startPriceVal
        : minIncrement
      : (currentPrice > 0 ? currentPrice : startPriceVal) + minIncrement,
  );
  const [showBidModal, setShowBidModal] = useState(false);
  const [showHighValueConfirm, setShowHighValueConfirm] = useState(false);
  const [isSubmittingBid, setIsSubmittingBid] = useState(false);
  const submittingBidRef = useRef(false);
  const [isReminderSet, setIsReminderSet] = useState(false);

  useEffect(() => {
    if (!isFirstBid && currentPrice > 0) {
      setCustomBidAmount(currentPrice + minIncrement);
    } else if (startPriceVal > 0) {
      setCustomBidAmount(startPriceVal);
    } else {
      setCustomBidAmount(minIncrement);
    }
  }, [currentPrice, minIncrement, startPriceVal, isFirstBid]);

  const formatTimer = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatVND = (amount: number) => {
    const val = Number(amount) || 0;
    return formatCurrency(val, i18n.language);
  };

  const formatBidInput = (amount: number): string => {
    const val = Number(amount) || 0;
    if (val <= 0) return '';
    const locale = (i18n.resolvedLanguage ?? i18n.language)?.startsWith('vi') ? 'vi-VN' : 'en-US';
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(val);
  };

  const formatUSD = (vnd: number) => {
    const val = Number(vnd) || 0;
    if (val <= 0) return '≈ $0 USD';
    const rawUsd = val / 24000;
    const formatted =
      rawUsd < 10
        ? new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }).format(rawUsd)
        : rawUsd < 1000
          ? new Intl.NumberFormat('en-US', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            }).format(rawUsd)
          : new Intl.NumberFormat('en-US', {
              maximumFractionDigits: 0,
            }).format(Math.round(rawUsd));

    return `≈ $${formatted} USD`;
  };

  const quickButtons = isFirstBid
    ? [
        {
          label: t('terminal.quickStart'),
          targetAmount: startPriceVal > 0 ? startPriceVal : minIncrement,
        },
        {
          label: `+${formatVND(minIncrement)}`,
          targetAmount: (startPriceVal > 0 ? startPriceVal : 0) + minIncrement,
        },
        {
          label: `+${formatVND(minIncrement * 2)}`,
          targetAmount: (startPriceVal > 0 ? startPriceVal : 0) + minIncrement * 2,
        },
        {
          label: `+${formatVND(minIncrement * 5)}`,
          targetAmount: (startPriceVal > 0 ? startPriceVal : 0) + minIncrement * 5,
        },
      ]
    : [
        { label: `+${formatVND(minIncrement)}`, targetAmount: basePrice + minIncrement },
        { label: `+${formatVND(minIncrement * 2)}`, targetAmount: basePrice + minIncrement * 2 },
        { label: `+${formatVND(minIncrement * 5)}`, targetAmount: basePrice + minIncrement * 5 },
        { label: `+${formatVND(minIncrement * 10)}`, targetAmount: basePrice + minIncrement * 10 },
      ];

  const handleQuickIncrement = (targetAmount: number) => {
    setCustomBidAmount(targetAmount);
  };

  const isHighValueJumpBid = customBidAmount >= minValidBid + minIncrement * 5;

  const executeBidSubmission = async () => {
    if (submittingBidRef.current || isSubmittingBid) {
      return;
    }
    submittingBidRef.current = true;
    setIsSubmittingBid(true);
    try {
      await onBidSuccess(customBidAmount);
      setShowHighValueConfirm(false);
      setShowBidModal(false);
    } catch {
      // Keep the confirmation dialog open on failure so the user can adjust or retry.
    } finally {
      submittingBidRef.current = false;
      setIsSubmittingBid(false);
    }
  };

  const handleConfirmBidClick = () => {
    if (submittingBidRef.current || isSubmittingBid) {
      return;
    }
    if (isHighValueJumpBid) {
      setShowHighValueConfirm(true);
      return;
    }
    void executeBidSubmission();
  };

  const TERMINAL_STATUSES = new Set<string>(['ENDED', 'SETTLED', 'CANCELLED', 'FAILED']);
  const isAuctionTerminal = Boolean(auction?.status && TERMINAL_STATUSES.has(auction.status));
  const isLotTerminal = Boolean(
    selectedItem?.lotStatus && TERMINAL_STATUSES.has(selectedItem.lotStatus),
  );
  const effectiveStatus = selectedItem?.lotStatus ?? auction?.status;
  const effectiveEndTime = selectedItem?.endTime ?? auction?.endTime;

  const isTimeOver =
    timeLeft !== undefined && timeLeft !== null
      ? timeLeft <= 0
      : Boolean(effectiveEndTime && new Date(effectiveEndTime).getTime() <= Date.now());

  const isEnded =
    isAuctionTerminal || isLotTerminal || (isTimeOver && effectiveStatus !== 'SCHEDULED');

  const isLive = !isEnded && (effectiveStatus === 'ACTIVE' || effectiveStatus === 'EXTENDED');

  const isScheduled =
    !isLive &&
    !isEnded &&
    (effectiveStatus === 'SCHEDULED' ||
      (auction?.startTime ? new Date(auction.startTime).getTime() > Date.now() : false));

  const hasItems =
    _hasItems ??
    Boolean(selectedItem || auction?.product || (auction?.items && auction.items.length > 0));

  const displayTitle =
    selectedItem?.title || auction?.product?.title || auction?.title || t('terminal.defaultTitle');

  const lotNumber = selectedItem?.lotNumber
    ? t('terminal.lotPrefix', { number: selectedItem.lotNumber })
    : auction?.id
      ? t('terminal.batchPrefix', { code: formatShortCode(auction.id, 'AUC').replace(/^#/, '') })
      : t('terminal.awaitingListing');

  const isViewOnly = !isEligible || isFlaggedViewOnly;
  const controlsDisabled = isScheduled || isEnded || isViewOnly || timeLeft <= 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Title & Reference */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-extrabold tracking-wider text-[var(--color-primary)] uppercase">
            {auction?.product?.id ? t('terminal.verifiedCollection') : t('terminal.officialRoom')}
          </span>
          <Badge variant="secondary" className="font-mono font-bold tabular-nums">
            {lotNumber}
          </Badge>
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)] leading-snug m-0">
          {displayTitle}
        </h1>
        {auction?.description && (
          <p className="text-[13px] text-[var(--text-secondary)] line-clamp-2 m-0">
            {auction.description}
          </p>
        )}
      </div>

      {/* Countdown Banner (intentional high-contrast dark broadcast readout) */}
      <div
        className={`rounded-xl p-4 sm:p-5 flex items-center justify-between gap-3 shadow-lg text-white ${
          isEnded
            ? 'bg-slate-900 border border-slate-800'
            : isScheduled
              ? 'bg-gradient-to-br from-amber-950 via-slate-900 to-amber-900 border border-amber-600/30'
              : 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border border-slate-700/60'
        }`}
      >
        <div className="flex flex-col gap-1">
          <span className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">
            {isScheduled ? t('terminal.startsIn') : t('terminal.timeLeft')}
          </span>
          <span
            className={`font-mono text-2xl sm:text-3xl font-extrabold tracking-wider tabular-nums ${
              isEnded ? 'text-slate-400' : isScheduled ? 'text-amber-400' : 'text-rose-400'
            }`}
          >
            {isEnded
              ? t('terminal.ended')
              : timeLeft > 0
                ? formatTimer(timeLeft)
                : isScheduled
                  ? t('terminal.preparing')
                  : t('terminal.ended')}
          </span>
        </div>
        <div className="text-right flex flex-col gap-1">
          <span className="text-sm font-bold text-white tabular-nums">
            {isScheduled ? t('terminal.notOpenYet') : t('terminal.bidsCount', { count: bidsCount })}
          </span>
          <span
            className={`text-[11px] flex items-center gap-1.5 justify-end ${
              isEnded ? 'text-slate-400' : isScheduled ? 'text-amber-400' : 'text-sky-400'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isEnded
                  ? 'bg-slate-500'
                  : isScheduled
                    ? 'bg-amber-400'
                    : 'bg-cyan-400 animate-ping motion-reduce:animate-none'
              }`}
            />
            {isEnded
              ? t('terminal.statusEnded')
              : isScheduled
                ? t('terminal.statusUpcoming')
                : t('terminal.statusLive')}
          </span>
        </div>
      </div>

      {/* Price & Terminal Box */}
      {!hasItems ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
              {t('terminal.sessionStatus')}
            </span>
            <Badge variant="warning">{t('terminal.awaitingListingTag')}</Badge>
          </div>

          <div className="mb-3">
            <span className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] leading-none">
              {t('terminal.noProductTitle')}
            </span>
            <p className="text-xs text-[var(--text-secondary)] mt-2 m-0">
              {startPriceVal > 0 ? (
                <>
                  {t('terminal.expectedStartPrice')}{' '}
                  <strong className="text-[var(--text-primary)] tabular-nums">
                    {formatVND(startPriceVal)}
                  </strong>
                </>
              ) : (
                <>{t('terminal.pendingStartPriceNote')}</>
              )}
            </p>
          </div>

          <div className="bg-[var(--bg-elevated)] rounded-xl p-3 text-xs text-[var(--text-secondary)] flex items-center gap-2 mb-4 border border-[var(--border-default)]">
            <AlertCircle
              className="w-4 h-4 text-[var(--color-warning)] shrink-0"
              aria-hidden="true"
            />
            <span>{t('terminal.biddingDisabledNote')}</span>
          </div>

          <div className="flex flex-col gap-2.5 mt-4">
            <Button type="button" variant="secondary" disabled className="w-full font-extrabold">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{t('terminal.noProductButton')}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setIsReminderSet(!isReminderSet)}
              aria-pressed={isReminderSet}
              className={`w-full font-bold text-xs ${
                isReminderSet
                  ? 'border-[var(--color-success)]/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : ''
              }`}
            >
              <Bell
                className={`w-4 h-4 ${
                  isReminderSet
                    ? 'fill-current text-[var(--color-success)]'
                    : 'text-[var(--text-muted)]'
                }`}
                aria-hidden="true"
              />
              <span>
                {isReminderSet ? t('terminal.reminderActive') : t('terminal.reminderSet')}
              </span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
              {t('terminal.currentBidLabel')}
            </span>
            <Badge variant="primary" className="tabular-nums">
              {t('terminal.liveFx')}
            </Badge>
          </div>

          <div className="flex items-baseline gap-3 flex-wrap mb-3">
            <span className="text-3xl sm:text-4xl font-black text-[var(--color-danger)] leading-none tabular-nums">
              {formatVND(currentPrice)}
            </span>
            <span className="text-[15px] font-bold text-[var(--color-primary)] tabular-nums">
              {formatUSD(currentPrice)}
            </span>
          </div>

          <div className="text-xs text-[var(--text-secondary)] mb-4 tabular-nums">
            {t('terminal.startingPriceLabel')}{' '}
            <strong className="text-[var(--text-primary)]">{formatVND(startPriceVal)}</strong> •{' '}
            {t('terminal.minIncrementLabel')}{' '}
            <strong className="text-[var(--text-primary)]">+{formatVND(minIncrement)}</strong>
          </div>

          {/* Explicit Leading vs. Outbid Status Banner */}
          {bidsCount > 0 && isCurrentUserLeading && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-[var(--color-success)]/40 bg-emerald-500/12 p-3 text-xs flex items-start gap-2.5 text-emerald-800 dark:text-emerald-300"
            >
              <CheckCircle2
                className="w-4 h-4 text-[var(--color-success)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="font-bold m-0">{t('terminal.statusLeadingTitle')}</p>
                <p className="text-[11px] opacity-90 mt-0.5 m-0">
                  {t('terminal.statusLeadingDesc')}
                </p>
              </div>
            </div>
          )}

          {bidsCount > 0 && hasCurrentUserBid && !isCurrentUserLeading && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-[var(--color-danger)]/40 bg-red-500/12 p-3 text-xs flex flex-wrap items-center justify-between gap-2.5 text-red-700 dark:text-red-300"
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--color-danger)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-bold m-0">{t('terminal.statusOutbidTitle')}</p>
                  <p className="text-[11px] opacity-90 mt-0.5 m-0 tabular-nums">
                    {t('terminal.statusOutbidDesc', {
                      bidder: leadingBidder,
                      minBid: formatVND(minValidBid),
                    })}
                  </p>
                </div>
              </div>
              {!controlsDisabled && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setCustomBidAmount(minValidBid);
                    setShowBidModal(true);
                  }}
                  className="shrink-0 font-bold tabular-nums"
                >
                  {t('terminal.rebidAction', { amount: formatVND(minValidBid) })}
                </Button>
              )}
            </div>
          )}

          {/* Leading Bidder Summary Row */}
          <div className="bg-[var(--bg-elevated)] rounded-lg p-2.5 text-xs text-[var(--text-secondary)] flex items-center justify-between gap-2 mb-4 border-l-3 border-[var(--color-success)]">
            <span>{t('terminal.leadingBidderLabel')}</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
              <Trophy
                className="w-3.5 h-3.5 text-[var(--color-warning)] shrink-0"
                aria-hidden="true"
              />
              <span>{leadingBidder}</span>
            </span>
          </div>

          {/* Buyer Reputation & Eligibility Badge */}
          {buyerReputationScore !== undefined && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl px-3.5 py-2.5 text-xs mb-4">
              <div className="flex items-center gap-2">
                <Award
                  className="w-4 h-4 text-[var(--color-warning)] shrink-0"
                  aria-hidden="true"
                />
                <div className="tabular-nums">
                  <span className="text-[var(--text-secondary)]">
                    {t('terminal.yourReputation')}{' '}
                  </span>
                  <strong className="text-[var(--text-primary)] font-extrabold">
                    {t('terminal.pointsUnit', { score: buyerReputationScore })}
                  </strong>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono ml-1.5">
                    {t('terminal.requiredScore', { score: requiredReputationScore ?? 40 })}
                  </span>
                </div>
              </div>
              {buyerReputationScore >= (requiredReputationScore ?? 40) && !isViewOnly ? (
                <Badge variant="success">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> {t('terminal.eligible')}
                </Badge>
              ) : (
                <Badge variant="warning">
                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />{' '}
                  {t('terminal.viewOnlyBadge')}
                </Badge>
              )}
            </div>
          )}

          {/* View-only eligibility warning */}
          {isViewOnly && (
            <div className="mb-4 bg-amber-500/12 border border-amber-500/35 text-amber-800 dark:text-amber-300 rounded-xl p-3 text-xs flex items-start gap-2.5">
              <AlertTriangle
                className="w-4 h-4 text-[var(--color-warning)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold m-0">{t('terminal.viewOnlyTitle')}</p>
                <p className="text-[11px] opacity-90 mt-0.5 m-0">
                  {eligibilityReason || t('terminal.viewOnlyFallback')}
                </p>
              </div>
            </div>
          )}

          {/* Scheduled notice for upcoming auctions */}
          {isScheduled && (
            <div className="mb-4 bg-amber-500/12 border border-amber-500/35 text-amber-800 dark:text-amber-300 rounded-xl p-3.5 text-xs flex items-start gap-2.5">
              <Clock
                className="w-4 h-4 text-[var(--color-warning)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold m-0">{t('terminal.scheduledTitle')}</p>
                <p className="text-[11px] opacity-90 mt-0.5 m-0">
                  <Trans
                    ns="auction"
                    i18nKey="terminal.scheduledDesc"
                    values={{
                      time: auction?.startTime
                        ? new Date(auction.startTime).toLocaleString(getIntlLocale(i18n.language))
                        : t('terminal.upcomingTimeFallback'),
                    }}
                    components={{ bold: <strong /> }}
                  />
                </p>
              </div>
            </div>
          )}

          {/* Plain-Language Anti-Sniping Protection Notice */}
          <div className="mb-4 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl p-3 text-xs flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <Clock
                className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-bold text-[var(--text-primary)] m-0">
                  {t('terminal.antiSnipingTitle')}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 m-0 leading-relaxed">
                  {t('terminal.antiSnipingDesc')}
                </p>
              </div>
            </div>
            {auction?.isExtended && (
              <Badge variant="warning" className="shrink-0">
                {t('terminal.antiSnipingActiveBadge')}
              </Badge>
            )}
          </div>

          {/* Quick Bid Increment Buttons */}
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {quickButtons.map((btn, idx) => {
                const isSelected = customBidAmount === btn.targetAmount;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={controlsDisabled}
                    aria-pressed={isSelected}
                    className={`min-h-11 p-2 rounded-xl cursor-pointer transition text-center flex flex-col items-center justify-center gap-0.5 border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                      isSelected
                        ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-sm'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-default)] hover:bg-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/50'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                    onClick={() => handleQuickIncrement(btn.targetAmount)}
                  >
                    <span className="font-extrabold text-xs tabular-nums">{btn.label}</span>
                    <span
                      className={`text-[10px] font-medium tabular-nums ${
                        isSelected ? 'text-white/85' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      = {formatVND(btn.targetAmount)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Bid Input & Action */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-2">
              <div className="flex-1">
                <Input
                  type="text"
                  inputMode="numeric"
                  aria-label={t('terminal.customBidAria')}
                  disabled={controlsDisabled}
                  className="font-extrabold text-base tabular-nums pr-14 bg-[var(--bg-elevated)]"
                  value={formatBidInput(customBidAmount)}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    setCustomBidAmount(Number(raw) || 0);
                  }}
                  rightAddon={
                    <span className="text-xs font-semibold text-[var(--text-muted)] pointer-events-none">
                      {t('terminal.currencyUnit')}
                    </span>
                  }
                />
              </div>

              <Button
                type="button"
                size="lg"
                disabled={controlsDisabled || customBidAmount < minValidBid}
                className="font-extrabold whitespace-nowrap shrink-0"
                onClick={() => setShowBidModal(true)}
              >
                <Gavel className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isScheduled
                    ? t('terminal.btnScheduled')
                    : isEnded
                      ? t('terminal.btnEnded')
                      : isViewOnly
                        ? t('terminal.btnViewOnly')
                        : t('terminal.btnPlaceBid')}
                </span>
              </Button>
            </div>

            <p className="text-[11px] text-[var(--text-muted)] m-0 text-center">
              {t('terminal.escrowLockNote')}
            </p>
          </div>
        </div>
      )}

      {/* Shipping & Policies */}
      <div className="flex flex-col gap-3">
        <div className="flex items-start gap-3.5 p-3.5 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-xl shadow-xs">
          <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-red-500/12 text-[var(--color-danger)]">
            <Truck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h4 className="text-[13px] font-bold text-[var(--text-primary)] m-0">
              {t('terminal.shippingTitle')}
            </h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0 mt-0.5">
              {t('terminal.shippingDesc')}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5 p-3.5 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-xl shadow-xs">
          <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h4 className="text-[13px] font-bold text-[var(--text-primary)] m-0">
              {t('terminal.escrowTitle')}
            </h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0 mt-0.5">
              {t('terminal.escrowDesc')}
            </p>
          </div>
        </div>
      </div>

      {/* BID CONFIRMATION DIALOG */}
      <Dialog
        open={showBidModal}
        onOpenChange={(nextOpen) => {
          if (!isSubmittingBid) {
            setShowBidModal(nextOpen);
          }
        }}
        size="md"
        closeOnEsc={!isSubmittingBid}
        closeOnOverlay={!isSubmittingBid}
        showCloseButton={!isSubmittingBid}
        closeLabel={t('terminal.modalCancel')}
      >
        <DialogHeader>
          <DialogTitle>{t('terminal.modalTitle')}</DialogTitle>
        </DialogHeader>

        <div className="px-6 py-4 space-y-4 overflow-y-auto">
          <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-xs">
            <p className="font-bold text-[var(--text-primary)] mb-1 m-0">{displayTitle}</p>
            <p className="m-0 text-[var(--text-secondary)] font-mono tabular-nums">{lotNumber}</p>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between gap-2 py-2 border-b border-[var(--border-default)]">
              <span className="text-[var(--text-secondary)]">{t('terminal.modalBidAmount')}</span>
              <span className="font-bold text-[var(--color-danger)] text-base tabular-nums">
                {formatVND(customBidAmount)}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-2 border-b border-[var(--border-default)]">
              <span className="text-[var(--text-secondary)]">{t('terminal.modalDepositLock')}</span>
              <span className="font-bold text-[var(--color-primary)] tabular-nums">
                {formatVND(Math.round(customBidAmount))}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-2 border-b border-[var(--border-default)]">
              <span className="text-[var(--text-secondary)]">
                {t('terminal.modalEscrowProvider')}
              </span>
              <span className="font-semibold text-[var(--color-success)]">
                {t('terminal.modalEscrowName')}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-[var(--text-secondary)] m-0 leading-relaxed bg-[var(--bg-elevated)] p-2.5 rounded-lg border border-[var(--border-default)]">
            {t('terminal.modalFootnote')}
          </p>
        </div>

        <DialogFooter>
          <div className="flex w-full gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmittingBid}
              className="flex-1"
              onClick={() => setShowBidModal(false)}
            >
              {t('terminal.modalCancel')}
            </Button>
            <Button
              type="button"
              loading={isSubmittingBid}
              className="flex-1 font-bold"
              onClick={handleConfirmBidClick}
            >
              {isSubmittingBid ? t('terminal.modalSubmitting') : t('terminal.modalConfirm')}
            </Button>
          </div>
        </DialogFooter>
      </Dialog>

      {/* HIGH-VALUE JUMP BID CONFIRMATION GUARDRAIL */}
      <ConfirmDialog
        open={showHighValueConfirm}
        onOpenChange={(nextOpen) => {
          if (!isSubmittingBid) {
            setShowHighValueConfirm(nextOpen);
          }
        }}
        title={t('terminal.highValueTitle')}
        description={t('terminal.highValueDesc', {
          amount: formatVND(customBidAmount),
          minBid: formatVND(minValidBid),
          deposit: formatVND(Math.round(customBidAmount)),
        })}
        confirmLabel={t('terminal.highValueConfirm')}
        cancelLabel={t('terminal.modalCancel')}
        loading={isSubmittingBid}
        onConfirm={executeBidSubmission}
      />
    </div>
  );
};

export default AuctionBidTerminal;
