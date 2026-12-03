import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Ban,
  Check,
  CheckCircle,
  Clock,
  CreditCard,
  Flame,
  Gavel,
  MessageSquare,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Trophy,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { Button, Card, EmptyState, Skeleton } from '@/components/ui';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { formatCurrency } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import {
  formatAuctionImage,
  getMyAuctionAwardsApi,
  getMyBidsApi,
  requestAuctionSupportChatApi,
  respondSecondChanceAwardApi,
  type AuctionAwardItem,
} from '@/features/auction/services/auction.service';
import { getBuyerWalletApi } from '@/features/wallet/services/wallet.service';
import AuctionAwardCheckoutModal from '../../components/auction/AuctionAwardCheckoutModal';
import AuctionComplaintModal from '../../components/auction/AuctionComplaintModal';
import { openChatConversation } from '../../components/chat/chatEvents';
import { useToast } from '../../components/ToastNotification/useToast';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { getStoredUser } from '@/features/auth/services/auth';

export type BuyerBidStatus = 'ALL' | 'WINNING' | 'ACTIVE' | 'OUTBID' | 'WON' | 'LOST' | 'ENDED';

export interface BuyerBidItem {
  id: string;
  auctionId: string;
  productName: string;
  img: string;
  myBid: number;
  currentBid: number;
  startPrice: number;
  status: Exclude<BuyerBidStatus, 'ALL'>;
  endTime: string;
  totalBids: number;
  shopName: string;
}

const statusConfig = {
  WINNING: {
    labelKey: 'bidsPage.status.winningLabel',
    icon: <Trophy size={11} aria-hidden="true" />,
    cls: 'border-amber-500/30 bg-amber-500/12 text-amber-800 dark:text-amber-300',
    descKey: 'bidsPage.status.winningDesc',
  },
  ACTIVE: {
    labelKey: 'bidsPage.status.activeLabel',
    icon: <TrendingUp size={11} aria-hidden="true" />,
    cls: 'border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
    descKey: 'bidsPage.status.activeDesc',
  },
  OUTBID: {
    labelKey: 'bidsPage.status.outbidLabel',
    icon: <AlertCircle size={11} aria-hidden="true" />,
    cls: 'border-red-500/30 bg-red-500/12 text-red-700 dark:text-red-300',
    descKey: 'bidsPage.status.outbidDesc',
  },
  WON: {
    labelKey: 'bidsPage.status.wonLabel',
    icon: <CheckCircle size={11} aria-hidden="true" />,
    cls: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    descKey: 'bidsPage.status.wonDesc',
  },
  LOST: {
    labelKey: 'bidsPage.status.lostLabel',
    icon: <XCircle size={11} aria-hidden="true" />,
    cls: 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
    descKey: 'bidsPage.status.lostDesc',
  },
  ENDED: {
    labelKey: 'bidsPage.status.endedLabel',
    icon: <Clock size={11} aria-hidden="true" />,
    cls: 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
    descKey: 'bidsPage.status.endedDesc',
  },
} as const;

const tabs = [
  { key: 'ALL', labelKey: 'bidsPage.tabs.all' },
  { key: 'WINNING', labelKey: 'bidsPage.tabs.winning' },
  { key: 'ACTIVE', labelKey: 'bidsPage.tabs.active' },
  { key: 'OUTBID', labelKey: 'bidsPage.tabs.outbid' },
  { key: 'WON', labelKey: 'bidsPage.tabs.won' },
  { key: 'LOST', labelKey: 'bidsPage.tabs.lost' },
] as const satisfies { key: BuyerBidStatus; labelKey: string }[];

export default function BuyerBidsPage({ purchasesOnly = false }: { purchasesOnly?: boolean }) {
  const { t, i18n } = useTranslation('buyer');
  const user = getStoredUser();
  const navigate = useNavigate();
  const toast = useToast();

  const [bids, setBids] = useState<BuyerBidItem[]>([]);
  const [awards, setAwards] = useState<AuctionAwardItem[]>([]);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<BuyerBidStatus>('ALL');
  const [actionError, setActionError] = useState<string | null>(null);

  const [activeCheckoutAward, setActiveCheckoutAward] = useState<AuctionAwardItem | null>(null);
  const [activeComplaintData, setActiveComplaintData] = useState<{
    auctionId: string;
    auctionItemId?: string | null;
    lotTitle?: string;
  } | null>(null);

  const [respondingAwardId, setRespondingAwardId] = useState<string | null>(null);
  const respondingRef = useRef(false);
  const [pendingTopupPrompt, setPendingTopupPrompt] = useState<{
    requiredDeposit: number;
    missing: number;
  } | null>(null);
  const [pendingDeclineAward, setPendingDeclineAward] = useState<AuctionAwardItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setActionError(null);
    try {
      const [bidsData, awardsData, walletData] = await Promise.all([
        purchasesOnly ? Promise.resolve([]) : getMyBidsApi().catch(() => []),
        getMyAuctionAwardsApi(),
        getBuyerWalletApi().catch(() => null),
      ]);

      setAwards(Array.isArray(awardsData) ? awardsData : []);
      if (walletData) {
        setWalletBalance(Number(walletData.balance ?? 0));
      }

      const mapped: BuyerBidItem[] = (Array.isArray(bidsData) ? bidsData : []).map((b) => {
        const lotItem = (
          b as unknown as {
            auctionItem?: {
              title?: string;
              images?: string[];
              lotStatus?: string;
              currentHighestBid?: number | string;
              currentHighestBidderId?: string | null;
            } | null;
          }
        )?.auctionItem;

        const effectiveStatus = lotItem?.lotStatus ?? b.auction.status;
        const isHighestBidder = Boolean(
          (user?.id && lotItem?.currentHighestBidderId === user.id) ||
          (!lotItem?.currentHighestBidderId && (b.auction.isLeading || b.status === 'WINNING')),
        );

        let bidStatus: Exclude<BuyerBidStatus, 'ALL'>;
        if (effectiveStatus === 'FAILED') {
          bidStatus = 'LOST';
        } else if (
          effectiveStatus === 'ENDED' ||
          effectiveStatus === 'SETTLED' ||
          effectiveStatus === 'CANCELLED'
        ) {
          bidStatus = isHighestBidder ? 'WON' : 'LOST';
        } else if (effectiveStatus === 'ACTIVE' || effectiveStatus === 'EXTENDED') {
          bidStatus = isHighestBidder ? 'WINNING' : 'OUTBID';
        } else {
          bidStatus = 'ACTIVE';
        }

        const rawImg =
          lotItem?.images?.[0] ||
          b.auction.product?.images?.[0]?.imageUrl ||
          (b.auction as unknown as { items?: Array<{ images?: string[] }> })?.items?.[0]
            ?.images?.[0];
        const firstImg = rawImg ? formatAuctionImage(rawImg) : DEFAULT_IMAGE_FALLBACK;

        const productName = lotItem?.title
          ? `${lotItem.title} · ${b.auction.title}`
          : b.auction.product?.title || b.auction.title;

        return {
          id: b.id,
          auctionId: b.auction.id,
          productName,
          img: firstImg,
          myBid: Number(b.bidAmount),
          currentBid:
            Number(lotItem?.currentHighestBid) ||
            Number(b.auction.currentHighestBid) ||
            Number(b.bidAmount),
          startPrice: Number(b.auction.product?.basePrice || 0),
          status: bidStatus,
          endTime: b.auction.endTime,
          totalBids: (b.auction as unknown as { totalBidsCount?: number })?.totalBidsCount || 0,
          shopName:
            (b.auction as unknown as { seller?: { fullName?: string } })?.seller?.fullName ||
            t('bidsPage.defaultShopName'),
        };
      });
      setBids(mapped);
    } catch (err) {
      setActionError(toUserErrorMessage(err, t('bidsPage.loadError')));
    } finally {
      setLoading(false);
    }
  }, [purchasesOnly, t, user?.id]);

  useEffect(() => {
    void loadData();
    const refresh = () => {
      void loadData();
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [loadData]);

  const executeSecondChanceResponse = async (award: AuctionAwardItem, accept: boolean) => {
    if (respondingRef.current || respondingAwardId) return;
    respondingRef.current = true;
    setRespondingAwardId(award.id);
    setActionError(null);
    try {
      const res = await respondSecondChanceAwardApi(award.id, accept);
      if (accept) {
        if (res?.status === 'AWAITING_DEPOSIT') {
          const requiredDeposit = Number(award.depositAmount);
          setPendingTopupPrompt({
            requiredDeposit,
            missing: Math.max(0, requiredDeposit - walletBalance),
          });
          toast.error(
            t('bidsPage.awaitingDepositToast', {
              deposit: formatCurrency(requiredDeposit, i18n.language),
            }),
            { targetUrl: '/buyer/wallet' },
          );
        } else {
          toast.success(t('bidsPage.acceptSuccessToast'));
        }
      } else {
        toast.success(t('bidsPage.declineSuccessToast'));
      }
      setPendingDeclineAward(null);
      void loadData();
    } catch (err: unknown) {
      setActionError(toUserErrorMessage(err, t('bidsPage.respondError')));
      setTimeout(() => setActionError(null), 5000);
    } finally {
      respondingRef.current = false;
      setRespondingAwardId(null);
    }
  };

  const handleRequestSecondChance = (award: AuctionAwardItem, accept: boolean) => {
    if (respondingRef.current || respondingAwardId) return;
    if (!accept) {
      setPendingDeclineAward(award);
      return;
    }

    if (award.status === 'AWAITING_DEPOSIT') {
      const requiredDeposit = Number(award.depositAmount);
      setPendingTopupPrompt({
        requiredDeposit,
        missing: Math.max(0, requiredDeposit - walletBalance),
      });
      return;
    }

    void executeSecondChanceResponse(award, true);
  };

  const handleOpenSupportChat = async (auctionId: string, shopTitle?: string) => {
    try {
      const conversation = await requestAuctionSupportChatApi(
        auctionId,
        t('bidsPage.supportChatMessage', {
          title: shopTitle || t('bidsPage.auctionItemFallback'),
        }),
      );
      toast.success(t('bidsPage.supportChatToast'));
      openChatConversation(conversation.id);
    } catch (error) {
      toast.error(toUserErrorMessage(error, t('bidsPage.supportChatFailed')));
    }
  };

  const pendingCheckoutAwards = awards.filter((a) => a.status === 'AWAITING_CHECKOUT');
  const secondChanceOffers = awards.filter(
    (a) =>
      a.tier === 'SECOND_CHANCE' &&
      (a.status === 'AWAITING_ACCEPTANCE' || a.status === 'AWAITING_DEPOSIT'),
  );
  const defaultedAwards = awards.filter((a) => a.status === 'PAYMENT_DEFAULT');

  const safeBids = Array.isArray(bids) ? bids : [];
  const filtered = safeBids.filter((b) => activeTab === 'ALL' || b?.status === activeTab);
  const winningCount = safeBids.filter((b) => b?.status === 'WINNING').length;
  const activeCount = safeBids.filter(
    (b) => b?.status === 'ACTIVE' || b?.status === 'WINNING',
  ).length;
  const wonCount = safeBids.filter((b) => b?.status === 'WON').length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)]">
            <Gavel size={18} className="text-violet-600 dark:text-violet-400" aria-hidden="true" />
            <span>
              {purchasesOnly ? t('bidsPage.purchasesOnlyTitle') : t('bidsPage.myAuctionsTitle')}
            </span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {purchasesOnly ? t('bidsPage.purchasesOnlySubtitle') : t('bidsPage.myAuctionsSubtitle')}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => void loadData()}
          disabled={loading}
          aria-label={t('bidsPage.refreshTitle')}
          title={t('bidsPage.refreshTitle')}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
        </Button>
      </div>

      {!purchasesOnly && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/12 p-3.5">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <Trophy size={13} aria-hidden="true" />
              <span>{t('bidsPage.status.winningLabel')}</span>
            </div>
            <p className="text-xl font-extrabold text-amber-900 tabular-nums dark:text-amber-200">
              {winningCount}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 p-3.5">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)]">
              <Flame size={13} aria-hidden="true" />
              <span>{t('bidsPage.status.activeLabel')}</span>
            </div>
            <p className="text-xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {activeCount}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/12 p-3.5">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle size={13} aria-hidden="true" />
              <span>{t('bidsPage.wonOrRightsCard')}</span>
            </div>
            <p className="text-xl font-extrabold text-emerald-800 tabular-nums dark:text-emerald-200">
              {wonCount + pendingCheckoutAwards.length}
            </p>
          </div>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-danger)]/35 bg-red-500/12 p-3 text-xs text-red-700 dark:text-red-300"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label={t('bidsPage.dismissError')}
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md text-red-600 transition hover:bg-red-500/15 dark:text-red-300"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* SECTION 1: SECOND CHANCE OFFERS */}
      {secondChanceOffers.length > 0 && (
        <div className="space-y-3 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-[var(--color-primary)] font-bold text-white">
              <Sparkles size={16} aria-hidden="true" />
            </span>
            <div>
              <h2 className="m-0 text-sm font-bold text-[var(--text-primary)] tabular-nums">
                {t('bidsPage.secondChanceTitle', { count: secondChanceOffers.length })}
              </h2>
              <p className="m-0 text-[11px] text-[var(--text-secondary)]">
                {t('bidsPage.secondChanceDesc')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {secondChanceOffers.map((award) => {
              const deposit = Number(award.depositAmount);
              const isAwaitingDeposit = award.status === 'AWAITING_DEPOSIT';
              const missingDeposit = Math.max(0, deposit - walletBalance);
              const isResponding = respondingAwardId === award.id;
              const lotTitle =
                award.auctionItem?.title || award.auction?.title || t('bidsPage.lotFallback');

              return (
                <Card
                  key={award.id}
                  className="flex flex-col justify-between space-y-3 border-[var(--color-primary)]/30 p-3.5"
                >
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 px-2 py-0.5 text-[10px] font-bold text-[var(--color-primary)]">
                        {t('bidsPage.top2Badge')}
                      </span>
                      <span className="rounded-md border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 px-2 py-0.5 text-[11px] font-bold text-[var(--color-primary)] tabular-nums">
                        {t('bidsPage.deposit30', {
                          amount: formatCurrency(deposit, i18n.language),
                        })}
                      </span>
                    </div>

                    <h4 className="mb-1 line-clamp-1 text-xs font-bold text-[var(--text-primary)]">
                      {lotTitle}
                    </h4>

                    <p className="mb-2 text-[11px] text-[var(--text-secondary)]">
                      {award.auction?.title}
                    </p>
                    <p className="mb-2 text-[11px] font-semibold text-amber-700 tabular-nums dark:text-amber-300">
                      {t('bidsPage.responseDeadline', {
                        date: new Date(award.expiresAt).toLocaleString(
                          getIntlLocale(i18n.language),
                        ),
                      })}
                    </p>

                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {t('bidsPage.proposedTotal')}{' '}
                      <strong className="text-[var(--text-primary)] tabular-nums">
                        {formatCurrency(
                          Number(award.offerAmount || award.bid?.bidAmount || 0),
                          i18n.language,
                        )}
                      </strong>
                    </p>

                    {isAwaitingDeposit ? (
                      <div className="mt-2 space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/12 p-2.5 text-[11px] text-amber-800 dark:text-amber-300">
                        <div className="flex items-center gap-1 font-bold">
                          <AlertTriangle size={12} aria-hidden="true" />
                          <span>{t('bidsPage.insufficientWalletTitle')}</span>
                        </div>
                        <p className="tabular-nums">
                          <Trans
                            ns="buyer"
                            i18nKey="bidsPage.insufficientWalletDesc"
                            values={{ amount: formatCurrency(missingDeposit, i18n.language) }}
                            components={{ bold: <strong /> }}
                          />
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                        {t('bidsPage.secondChanceNote')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-2.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleOpenSupportChat(award.auctionId, lotTitle)}
                      className="text-[11px]"
                    >
                      <MessageSquare size={12} aria-hidden="true" />
                      <span>{t('bidsPage.chatWithShop')}</span>
                    </Button>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isResponding}
                        onClick={() => handleRequestSecondChance(award, false)}
                        className="text-[11px] text-[var(--text-secondary)] hover:bg-red-500/12 hover:text-[var(--color-danger)]"
                        title={t('bidsPage.declineTitle')}
                      >
                        <Ban size={12} aria-hidden="true" />
                        <span>{t('bidsPage.decline')}</span>
                      </Button>

                      {isAwaitingDeposit ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => navigate('/buyer/wallet')}
                          className="bg-amber-600 text-[11px] text-white hover:bg-amber-700"
                        >
                          <Wallet size={12} aria-hidden="true" />
                          <span>{t('bidsPage.topUpNow')}</span>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isResponding}
                          loading={isResponding}
                          onClick={() => handleRequestSecondChance(award, true)}
                          className="text-[11px]"
                        >
                          {!isResponding && <Check size={12} aria-hidden="true" />}
                          <span>{t('bidsPage.confirmBuyDeposit')}</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: ACTIVE 24H CHECKOUT AWARDS */}
      {pendingCheckoutAwards.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-xl bg-amber-500 font-bold text-white">
              <Sparkles size={16} aria-hidden="true" />
            </span>
            <div>
              <h2 className="m-0 text-sm font-bold text-[var(--text-primary)] tabular-nums">
                {t('bidsPage.pendingCheckoutTitle', { count: pendingCheckoutAwards.length })}
              </h2>
              <p className="m-0 text-[11px] text-[var(--text-secondary)]">
                {t('bidsPage.pendingCheckoutDesc')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {pendingCheckoutAwards.map((award) => {
              const deposit = Number(award.depositAmount);
              const totalAmount = Number(award.offerAmount || award.order?.totalAmount || 0);
              const lotTitle =
                award.auctionItem?.title || award.auction?.title || t('bidsPage.lot3dFallback');
              const expiresDate = new Date(award.expiresAt);
              const intlLocale = getIntlLocale(i18n.language);

              return (
                <Card
                  key={award.id}
                  className="flex flex-col justify-between space-y-3 border-amber-500/30 p-3.5"
                >
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-800 tabular-nums dark:text-amber-300">
                        <Clock size={11} aria-hidden="true" />
                        {t('bidsPage.deadline', {
                          time: expiresDate.toLocaleTimeString(intlLocale),
                          date: expiresDate.toLocaleDateString(intlLocale),
                        })}
                      </span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                        {t('bidsPage.depositHeldBadge', {
                          amount: formatCurrency(deposit, i18n.language),
                        })}
                      </span>
                    </div>

                    <h4 className="mb-1 line-clamp-1 text-xs font-bold text-[var(--text-primary)]">
                      {lotTitle}
                    </h4>

                    <div className="space-y-0.5 text-[11px] text-[var(--text-secondary)]">
                      <p>
                        {t('bidsPage.winningPrice')}{' '}
                        <strong className="text-[var(--text-primary)] tabular-nums">
                          {formatCurrency(totalAmount, i18n.language)}
                        </strong>
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {t('bidsPage.remainingNote')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border-default)] pt-2.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleOpenSupportChat(award.auctionId, lotTitle)}
                      className="text-[11px]"
                    >
                      <MessageSquare size={12} aria-hidden="true" />
                      <span>{t('bidsPage.chatWithShop')}</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveCheckoutAward(award)}
                      className="bg-amber-600 text-[11px] text-white hover:bg-amber-700"
                    >
                      <CreditCard size={12} aria-hidden="true" />
                      <span>{t('bidsPage.payAndReceive')}</span>
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: DEFAULTED AWARDS */}
      {!purchasesOnly && defaultedAwards.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-xl bg-rose-600 font-bold text-white">
              <AlertTriangle size={16} aria-hidden="true" />
            </span>
            <div>
              <h2 className="m-0 text-sm font-bold text-[var(--text-primary)] tabular-nums">
                {t('bidsPage.defaultedTitle', { count: defaultedAwards.length })}
              </h2>
              <p className="m-0 text-[11px] text-rose-700 dark:text-rose-300">
                {t('bidsPage.defaultedDesc')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {defaultedAwards.map((award) => {
              const lotTitle =
                award.auctionItem?.title || award.auction?.title || t('bidsPage.lotFallback');
              return (
                <Card
                  key={award.id}
                  className="flex flex-col justify-between border-rose-500/30 p-3.5"
                >
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="rounded-full border border-rose-500/30 bg-rose-500/12 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                        {t('bidsPage.overdueBadge')}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                        {award.completedAt
                          ? new Date(award.completedAt).toLocaleDateString(
                              getIntlLocale(i18n.language),
                            )
                          : ''}
                      </span>
                    </div>

                    <h4 className="mb-1 line-clamp-1 text-xs font-bold text-[var(--text-primary)]">
                      {lotTitle}
                    </h4>

                    <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                      {t('bidsPage.forfeitedDeposit', {
                        amount: formatCurrency(Number(award.depositAmount), i18n.language),
                      })}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-default)] pt-2.5">
                    <span className="text-[10px] italic text-[var(--text-muted)]">
                      {t('bidsPage.complaintHint')}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setActiveComplaintData({
                          auctionId: award.auctionId,
                          auctionItemId: award.auctionItemId,
                          lotTitle,
                        })
                      }
                      className="border-rose-500/30 bg-rose-500/12 text-[11px] font-bold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                    >
                      {t('bidsPage.complainToAdmin')}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {!purchasesOnly && (
        <>
          {/* TABS FILTER FOR BID HISTORY */}
          <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-default)] pb-3">
            {tabs.map((tab) => {
              const count =
                tab.key === 'ALL' ? bids.length : bids.filter((b) => b.status === tab.key).length;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:min-h-9 ${
                    isActive
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span>{t(tab.labelKey)}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {loading && (
            <div
              role="status"
              aria-busy="true"
              aria-label={t('bidsPage.loadingBids')}
              className="space-y-3"
            >
              <span className="sr-only">{t('bidsPage.loadingBids')}</span>
              {Array.from({ length: 3 }).map((_, idx) => (
                <Card key={idx} className="space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <Skeleton variant="text" className="h-3.5 w-32" />
                    <Skeleton variant="text" className="h-5 w-20 rounded-full" />
                  </div>
                  <div className="flex items-start gap-4">
                    <Skeleton variant="rectangular" className="size-14 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton variant="text" className="h-4 w-2/3" />
                      <div className="grid grid-cols-2 gap-2">
                        <Skeleton variant="rectangular" className="h-12 rounded-lg" />
                        <Skeleton variant="rectangular" className="h-12 rounded-lg" />
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {!loading && filtered.length === 0 && (
            <EmptyState
              icon={
                <Gavel
                  size={28}
                  className="text-violet-600 dark:text-violet-400"
                  aria-hidden="true"
                />
              }
              title={t('bidsPage.emptyBidsTitle')}
              description={t('bidsPage.emptyBidsDesc')}
              action={
                <Link
                  to="/auction"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-violet-700 sm:min-h-10"
                >
                  <ShoppingBag size={14} aria-hidden="true" />
                  <span>{t('bidsPage.joinAuctionNow')}</span>
                </Link>
              }
            />
          )}

          {!loading && filtered.length > 0 && (
            <div className="space-y-3">
              {filtered.map((bid) => {
                const s = statusConfig[bid.status] ?? statusConfig.ACTIVE;
                return (
                  <Card
                    key={bid.id}
                    className="overflow-hidden transition hover:border-[var(--border-strong)] hover:shadow-md"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/60 px-4 py-2.5">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        {bid.shopName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${s.cls}`}
                      >
                        {s.icon} <span>{t(s.labelKey)}</span>
                      </span>
                    </div>
                    <div className="flex items-start gap-4 px-4 py-4">
                      <SafeImage
                        src={bid.img}
                        fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                        alt={bid.productName}
                        aspectRatio="square"
                        loading="lazy"
                        containerClassName="size-14 shrink-0 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]"
                        className="object-contain"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs font-bold text-[var(--text-primary)]">
                          {bid.productName}
                        </p>
                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                          <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                            <p className="mb-0.5 text-[10px] text-[var(--text-muted)]">
                              {t('bidsPage.myBidLabel')}
                            </p>
                            <p className="text-xs font-extrabold text-violet-700 tabular-nums dark:text-violet-300">
                              {formatCurrency(bid.myBid, i18n.language)}
                            </p>
                          </div>
                          <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                            <p className="mb-0.5 text-[10px] text-[var(--text-muted)]">
                              {t('bidsPage.currentBidLabel')}
                            </p>
                            <p className="text-xs font-extrabold text-[var(--text-primary)] tabular-nums">
                              {formatCurrency(bid.currentBid, i18n.language)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]/40 px-4 py-2.5">
                      <Link
                        to={`/auction/${bid.auctionId}`}
                        className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)] sm:min-h-8"
                      >
                        <span>{t('bidsPage.viewAuction')}</span>
                        <ArrowRight size={11} aria-hidden="true" />
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {purchasesOnly && loading && (
        <div
          role="status"
          aria-busy="true"
          aria-label={t('bidsPage.loadingRights')}
          className="space-y-3 py-4"
        >
          <span className="sr-only">{t('bidsPage.loadingRights')}</span>
          <Skeleton variant="card" className="h-36 w-full" />
        </div>
      )}

      {purchasesOnly &&
        !loading &&
        !actionError &&
        secondChanceOffers.length === 0 &&
        pendingCheckoutAwards.length === 0 && (
          <EmptyState
            icon={<Gavel size={24} aria-hidden="true" />}
            title={t('bidsPage.noOffersTitle')}
            description={t('bidsPage.noOffersDesc')}
          />
        )}

      {/* CONFIRM DIALOGS (TOP-UP & DECLINE) */}
      <ConfirmDialog
        open={Boolean(pendingTopupPrompt)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setPendingTopupPrompt(null);
        }}
        title={t('bidsPage.insufficientDepositTitle')}
        description={
          pendingTopupPrompt
            ? t('bidsPage.insufficientDepositConfirm', {
                balance: formatCurrency(walletBalance, i18n.language),
                deposit: formatCurrency(pendingTopupPrompt.requiredDeposit, i18n.language),
                missing: formatCurrency(pendingTopupPrompt.missing, i18n.language),
              })
            : ''
        }
        confirmLabel={t('bidsPage.topUpNow')}
        onConfirm={() => {
          setPendingTopupPrompt(null);
          navigate('/buyer/wallet');
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeclineAward)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !respondingAwardId) setPendingDeclineAward(null);
        }}
        title={t('bidsPage.declineConfirmTitle')}
        description={t('bidsPage.declineConfirm')}
        confirmLabel={t('bidsPage.declineConfirmAction')}
        variant="destructive"
        loading={Boolean(respondingAwardId)}
        onConfirm={async () => {
          if (pendingDeclineAward) {
            await executeSecondChanceResponse(pendingDeclineAward, false);
          }
        }}
      />

      {/* CHECKOUT MODAL (24H WINDOW: 70% + SHIPPING) */}
      {activeCheckoutAward && (
        <AuctionAwardCheckoutModal
          award={activeCheckoutAward}
          isOpen={Boolean(activeCheckoutAward)}
          onClose={() => setActiveCheckoutAward(null)}
          onSuccess={() => {
            setActiveCheckoutAward(null);
            void loadData();
          }}
        />
      )}

      {/* COMPLAINT MODAL */}
      {activeComplaintData && (
        <AuctionComplaintModal
          auctionId={activeComplaintData.auctionId}
          auctionItemId={activeComplaintData.auctionItemId}
          lotTitle={activeComplaintData.lotTitle}
          isOpen={Boolean(activeComplaintData)}
          onClose={() => setActiveComplaintData(null)}
          onSuccess={() => {
            setActiveComplaintData(null);
            void loadData();
          }}
        />
      )}
    </div>
  );
}
