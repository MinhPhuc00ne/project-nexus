import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { formatCurrency } from '../../i18n/formatters';
import { Heart, Share2, AlertCircle, Layers, Gavel, RefreshCw, WifiOff } from 'lucide-react';
import { BidStatus, AuctionStatus, WS_AUCTION_EVENTS } from '@nexus/contracts';
import type {
  AuctionViewerMode,
  AuctionTabKey,
  SimilarWatch,
} from '@/features/auction/types/auction.types';
import AuctionGallery from '../../components/auction/AuctionGallery';
import AuctionBidTerminal from '../../components/auction/AuctionBidTerminal';
import AuctionSupportRequest from '../../components/auction/AuctionSupportRequest';
import AuctionDetailTabs from '../../components/auction/AuctionDetailTabs';
import { getLotBidHistory, mergeBidHistory } from '../../components/auction/bidHistory';
import SimilarAuctionsSection from '../../components/auction/SimilarAuctionsSection';
import { CinematicAuctionIntro } from '../../components/auction/CinematicAuctionIntro';
import { AuctionShowcaseHUD } from '../../components/auction/showcase/AuctionShowcaseHUD';
import {
  getAuctionsApi,
  getAuctionDetailApi,
  getAuctionIntroShowcaseApi,
  placeBidApi,
  createAuctionSocket,
  checkBuyerEligibilityApi,
  formatAuctionImage,
  type AuctionEntity,
  type AuctionConsignmentItem,
  type BuyerEligibilityResponse,
  type AuctionBidItem,
} from '@/features/auction/services/auction.service';
import { getStoredToken } from '@/features/auth/services/auth';
import { toUserErrorMessage } from '@/lib/apiErrors';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/ToastNotification';
import { SafeImage, DEFAULT_IMAGE_FALLBACK } from '../../components/common/SafeImage';
import { Badge, Button, EmptyState, Skeleton } from '../../components/ui';

type SocketConnectionStatus = 'connected' | 'reconnecting' | 'disconnected';

const TERMINAL_AUCTION_STATUSES = new Set<string>(['ENDED', 'SETTLED', 'CANCELLED', 'FAILED']);

function computeAuctionTimeLeft(
  auction: AuctionEntity,
  selectedItem?: AuctionConsignmentItem | null,
): number {
  if (
    TERMINAL_AUCTION_STATUSES.has(auction.status) ||
    (selectedItem?.lotStatus && TERMINAL_AUCTION_STATUSES.has(selectedItem.lotStatus))
  ) {
    return 0;
  }
  const effectiveEndTime = selectedItem?.endTime ?? auction.endTime;
  const effectiveStatus = selectedItem?.lotStatus ?? auction.status;
  const isTimeOver = Boolean(
    effectiveEndTime && new Date(effectiveEndTime).getTime() <= Date.now(),
  );
  if (isTimeOver && effectiveStatus !== 'SCHEDULED') {
    return 0;
  }
  const isLiveSession = effectiveStatus === 'ACTIVE' || effectiveStatus === 'EXTENDED';
  const isScheduled =
    !isLiveSession &&
    (effectiveStatus === 'SCHEDULED' ||
      (auction.startTime ? new Date(auction.startTime).getTime() > Date.now() : false));
  const targetDateStr = isScheduled
    ? (selectedItem?.startTime ?? auction.startTime)
    : effectiveEndTime;
  if (!targetDateStr) return 0;
  const targetMs = new Date(targetDateStr).getTime();
  if (!Number.isFinite(targetMs)) return 0;
  return Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
}

/**
 * Live auction room page for guests and buyers with real-time bidding,
 * 3D showcase playback, and lot-level bid terminal synchronization.
 */
export const AuctionPage: React.FC = () => {
  const { t, i18n } = useTranslation('auction');
  const { user } = useAuth();
  const toast = useToast();
  const userRef = useRef(user);
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const { id } = useParams<{ id: string }>();
  const [activeAuction, setActiveAuction] = useState<AuctionEntity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);
  const [activeTab, setActiveTab] = useState<AuctionTabKey>('certs');
  const [viewerMode, setViewerMode] = useState<AuctionViewerMode>('photo');
  const [selectedThumb, setSelectedThumb] = useState(0);
  const [selectedLotIndex, setSelectedLotIndex] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [likedSimilar, setLikedSimilar] = useState<Record<string, boolean>>({});
  const [showCinematicIntro, setShowCinematicIntro] = useState<boolean>(false);
  const [show3DShowcase, setShow3DShowcase] = useState<boolean>(false);
  const [playbackMode, setPlaybackMode] = useState<'live' | 'admin-replay'>('live');
  const [initialElapsedMs, setInitialElapsedMs] = useState<number>(0);
  const [videoPlaybackTime, setVideoPlaybackTime] = useState<number>(0);

  const [currentPrice, setCurrentPrice] = useState(0);
  const [leadingBidder, setLeadingBidder] = useState(() => t('page.noBidsYet'));
  const [connectionStatus, setConnectionStatus] = useState<SocketConnectionStatus>('connected');
  const wasDisconnectedRef = useRef(false);
  const [eligibility, setEligibility] = useState<BuyerEligibilityResponse | null>(null);
  const [similarList, setSimilarList] = useState<SimilarWatch[]>([]);

  const [rotationAngle, setRotationAngle] = useState(0);
  const selectedLotIdRef = useRef<string | undefined>(undefined);
  const selectedLotIndexRef = useRef<number>(0);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    selectedLotIndexRef.current = selectedLotIndex;
    selectedLotIdRef.current =
      activeAuction?.items?.[selectedLotIndex]?.id ?? activeAuction?.items?.[0]?.id;
  }, [activeAuction, selectedLotIndex]);

  const resolveLeadingBidderLabel = useCallback(
    (lot: AuctionConsignmentItem | undefined, auction: AuctionEntity | null): string => {
      const currentUser = userRef.current;
      const lotBids = getLotBidHistory(auction, lot);
      const hasLotBids = Boolean(
        (lot && Number(lot.totalBidsCount) > 0) ||
        (lot && Number(lot.currentHighestBid) > 0) ||
        lotBids.length > 0,
      );
      const explicitLeaderId = lot
        ? lot.currentHighestBidderId?.trim() || undefined
        : auction?.currentHighestBidderId?.trim() || undefined;

      if (explicitLeaderId && hasLotBids) {
        if (currentUser?.id && explicitLeaderId === currentUser.id) {
          return `${currentUser.fullName || t('page.youLabel')} ${t('page.youSuffix')}`;
        }
        const matchedBid =
          lotBids.find((b) => b.bidder?.id === explicitLeaderId) ??
          lotBids.find(
            (b) => !b.bidder?.id && lot && Number(b.bidAmount) === Number(lot.currentHighestBid),
          );
        if (matchedBid?.bidder?.fullName) {
          return matchedBid.bidder.fullName;
        }
        return t('page.anonymousBidder');
      }
      if (lotBids.length > 0) {
        const topBid = lotBids[0];
        const isMe =
          (currentUser?.id && topBid.bidder?.id === currentUser.id) ||
          (currentUser?.fullName && topBid.bidder?.fullName === currentUser.fullName);
        return isMe
          ? `${topBid.bidder?.fullName || t('page.youLabel')} ${t('page.youSuffix')}`
          : topBid.bidder?.fullName || t('page.anonymousBidder');
      }
      return t('page.noBidsYet');
    },
    [t],
  );

  const upsertBidList = useCallback(
    (currentBids: AuctionBidItem[] | undefined, incomingBid: AuctionBidItem): AuctionBidItem[] => {
      return mergeBidHistory(currentBids, [incomingBid]);
    },
    [],
  );

  useEffect(() => {
    if (!activeAuction) return;
    const lot = activeAuction.items?.[selectedLotIndex] || activeAuction.items?.[0];
    setLeadingBidder(resolveLeadingBidderLabel(lot, activeAuction));
    if (lot) {
      setCurrentPrice(Number(lot.currentHighestBid) || 0);
    }
  }, [user, activeAuction, selectedLotIndex, resolveLeadingBidderLabel]);

  const tRef = useRef(t);
  tRef.current = t;
  const languageRef = useRef(i18n.language);
  languageRef.current = i18n.language;
  const resolveLeadingBidderLabelRef = useRef(resolveLeadingBidderLabel);
  resolveLeadingBidderLabelRef.current = resolveLeadingBidderLabel;

  useEffect(() => {
    let socketClient: ReturnType<typeof createAuctionSocket> | null = null;
    let cleanupSocketListeners: (() => void) | undefined;
    let isMounted = true;

    async function loadAuction(): Promise<void> {
      setIsLoading(true);
      setSelectedLotIndex(0);
      selectedLotIndexRef.current = 0;
      selectedLotIdRef.current = undefined;
      setSelectedThumb(0);
      setViewerMode('photo');
      setActiveTab('certs');
      setEligibility(null);
      setShow3DShowcase(false);
      setShowCinematicIntro(false);
      setVideoPlaybackTime(0);
      setIsLiked(false);
      setRotationAngle(0);
      setConnectionStatus('connected');
      wasDisconnectedRef.current = false;
      try {
        let auctionData: AuctionEntity | null = null;
        if (id) {
          auctionData = await getAuctionDetailApi(id);
        } else {
          const list = await getAuctionsApi({ limit: 10 });
          if (list?.items && list.items.length > 0) {
            const target =
              list.items.find((a) => a.status === 'ACTIVE' || a.status === 'EXTENDED') ||
              list.items.find((a) => a.status === 'SCHEDULED') ||
              list.items[0];
            if (target) {
              auctionData = await getAuctionDetailApi(target.id);
            }
          }
        }

        if (!isMounted) return;

        if (auctionData) {
          setActiveAuction(auctionData);
          selectedLotIdRef.current = auctionData.items?.[0]?.id;
          if (auctionData.videoUrl && auctionData.videoUrl.trim().length > 0) {
            setShowCinematicIntro(true);
          } else {
            setShowCinematicIntro(false);
          }
          const firstLot = auctionData.items?.[0];
          const hasBids = Boolean(
            (auctionData.bids && auctionData.bids.length > 0) ||
            (firstLot && Number(firstLot.totalBidsCount) > 0) ||
            (auctionData.totalBidsCount && Number(auctionData.totalBidsCount) > 0) ||
            (firstLot && Number(firstLot.currentHighestBid) > 0) ||
            Number(auctionData.currentHighestBid) > 0,
          );
          const price = hasBids
            ? Number(firstLot?.currentHighestBid) || Number(auctionData.currentHighestBid) || 0
            : 0;
          setCurrentPrice(price);
          setLeadingBidder(resolveLeadingBidderLabelRef.current(firstLot, auctionData));
          setTimeLeft(computeAuctionTimeLeft(auctionData, firstLot));

          if (getStoredToken()) {
            checkBuyerEligibilityApi(auctionData.id)
              .then((elig) => {
                if (isMounted) setEligibility(elig);
              })
              .catch(() => {});
          }

          try {
            const showcase = await getAuctionIntroShowcaseApi(auctionData.id);
            if (isMounted && showcase?.isIntroActive) {
              setPlaybackMode('live');
              setInitialElapsedMs(showcase.elapsedMs || 0);
              setShow3DShowcase(true);
            }
          } catch {
            setShow3DShowcase(false);
          }

          if (!isMounted) return;
          socketClient = createAuctionSocket(auctionData.id);

          const rawSocket = socketClient.socket as
            | {
                on?: (event: string, cb: (...args: unknown[]) => void) => void;
                off?: (event: string, cb: (...args: unknown[]) => void) => void;
                io?: {
                  on?: (event: string, cb: (...args: unknown[]) => void) => void;
                  off?: (event: string, cb: (...args: unknown[]) => void) => void;
                };
              }
            | undefined;

          const handleConnect = () => {
            if (!isMounted) return;
            setConnectionStatus('connected');
            if (wasDisconnectedRef.current) {
              wasDisconnectedRef.current = false;
              void getAuctionDetailApi(auctionData.id)
                .then((fresh) => {
                  if (isMounted && fresh) {
                    setActiveAuction(fresh);
                    const freshLot = fresh.items?.[selectedLotIndexRef.current] ?? fresh.items?.[0];
                    setTimeLeft(computeAuctionTimeLeft(fresh, freshLot));
                  }
                })
                .catch(() => {});
            }
          };

          const handleDisconnect = (reason?: unknown) => {
            if (!isMounted || reason === 'io client disconnect') return;
            wasDisconnectedRef.current = true;
            setConnectionStatus(
              reason === 'io server disconnect' ? 'disconnected' : 'reconnecting',
            );
          };

          const handleConnectError = () => {
            if (!isMounted) return;
            wasDisconnectedRef.current = true;
            setConnectionStatus('reconnecting');
          };

          const handleReconnectAttempt = () => {
            if (isMounted) setConnectionStatus('reconnecting');
          };

          const handleReconnectFailed = () => {
            if (isMounted) setConnectionStatus('disconnected');
          };

          const handleAuctionEnded = (rawPayload: unknown) => {
            if (!isMounted) return;
            const payload = rawPayload as {
              auctionId?: string;
              winningBidderId?: string | null;
              winningPrice?: number;
            };
            if (payload?.auctionId && payload.auctionId !== auctionData.id) return;
            setTimeLeft(0);
            setActiveAuction((prev) => {
              if (!prev) return null;
              return {
                ...prev,
                status:
                  prev.status === AuctionStatus.SETTLED
                    ? AuctionStatus.SETTLED
                    : AuctionStatus.ENDED,
                ...(payload?.winningPrice !== undefined
                  ? { currentHighestBid: payload.winningPrice }
                  : {}),
                ...(payload?.winningBidderId !== undefined
                  ? { currentHighestBidderId: payload.winningBidderId }
                  : {}),
              };
            });
          };

          rawSocket?.on?.('connect', handleConnect);
          rawSocket?.on?.('disconnect', handleDisconnect);
          rawSocket?.on?.('connect_error', handleConnectError);
          rawSocket?.on?.(WS_AUCTION_EVENTS.SERVER.AUCTION_ENDED, handleAuctionEnded);
          rawSocket?.io?.on?.('reconnect_attempt', handleReconnectAttempt);
          rawSocket?.io?.on?.('reconnect', handleConnect);
          rawSocket?.io?.on?.('reconnect_failed', handleReconnectFailed);

          cleanupSocketListeners = () => {
            rawSocket?.off?.('connect', handleConnect);
            rawSocket?.off?.('disconnect', handleDisconnect);
            rawSocket?.off?.('connect_error', handleConnectError);
            rawSocket?.off?.(WS_AUCTION_EVENTS.SERVER.AUCTION_ENDED, handleAuctionEnded);
            rawSocket?.io?.off?.('reconnect_attempt', handleReconnectAttempt);
            rawSocket?.io?.off?.('reconnect', handleConnect);
            rawSocket?.io?.off?.('reconnect_failed', handleReconnectFailed);
          };

          socketClient.onAuctionStarted((payload) => {
            if (!isMounted) return;
            if (payload.auctionId === auctionData.id) {
              setActiveAuction((prev) =>
                prev
                  ? {
                      ...prev,
                      status: AuctionStatus.ACTIVE,
                      endTime: payload.endTime || prev.endTime,
                      items:
                        payload.items && payload.items.length > 0
                          ? (payload.items as unknown as AuctionConsignmentItem[])
                          : prev.items,
                    }
                  : prev,
              );
              toastRef.current.success(
                tRef.current('page.auctionStartedToast', { title: payload.title }),
              );
              const effectiveEndTime = payload.endTime || auctionData.endTime;
              if (effectiveEndTime) {
                const rem = Math.max(
                  0,
                  Math.floor((new Date(effectiveEndTime).getTime() - Date.now()) / 1000),
                );
                setTimeLeft(rem);
              }

              if (payload.items && payload.items.length > 0) {
                setPlaybackMode('live');
                setInitialElapsedMs(0);
                setShow3DShowcase(true);
              } else if (auctionData.videoUrl) {
                setShowCinematicIntro(true);
              }
            }
          });

          socketClient.onBidPlaced((payload) => {
            if (!isMounted) return;
            const validBid = Number(payload.bidAmount) || 0;
            const activeLotId = selectedLotIdRef.current;
            const matchesActiveLot =
              !payload.auctionItemId || !activeLotId || payload.auctionItemId === activeLotId;

            if (matchesActiveLot) {
              setCurrentPrice(validBid);
              const currentUser = userRef.current;
              const isMe =
                (currentUser?.id && payload.bidderId === currentUser.id) ||
                (currentUser?.fullName && payload.bidderName === currentUser.fullName);
              setLeadingBidder(
                isMe
                  ? `${payload.bidderName} ${tRef.current('page.youSuffix')}`
                  : payload.bidderName,
              );
            }

            setActiveAuction((prev) => {
              if (!prev) return null;
              const fallbackLot = prev.items?.[selectedLotIndexRef.current] ?? prev.items?.[0];
              const targetLotId = payload.auctionItemId ?? fallbackLot?.id;
              const newBid: AuctionBidItem = {
                id: payload.bidId,
                auctionItemId: targetLotId,
                bidAmount: validBid,
                status: BidStatus.ACCEPTED,
                placedAt: payload.placedAt || new Date().toISOString(),
                bidder: {
                  id: payload.bidderId,
                  fullName: payload.bidderName,
                },
              };
              const updatedBids = upsertBidList(prev.bids, newBid);

              const updatedItems = prev.items?.map((item, idx) => {
                const isTargetItem = payload.auctionItemId
                  ? item.id === payload.auctionItemId
                  : targetLotId
                    ? item.id === targetLotId
                    : idx === 0;
                if (isTargetItem) {
                  const updatedItemBids = upsertBidList(item.bids, newBid);
                  const lotBidsCount = getLotBidHistory(
                    { ...prev, bids: updatedBids },
                    { ...item, bids: updatedItemBids },
                  ).length;
                  const isExistingBid =
                    item.bids?.some((b) => b.id === newBid.id) ||
                    prev.bids?.some((b) => b.id === newBid.id && b.auctionItemId === item.id);
                  const incrementedCount =
                    Number(item.totalBidsCount ?? 0) + (isExistingBid ? 0 : 1);
                  const nextLotTotalBidsCount =
                    payload.totalBidsCount ?? Math.max(incrementedCount, lotBidsCount);
                  return {
                    ...item,
                    bids: updatedItemBids,
                    currentHighestBid: validBid,
                    currentHighestBidderId: payload.bidderId,
                    totalBidsCount: nextLotTotalBidsCount,
                  };
                }
                return item;
              });

              const sessionCount = payload.totalBidsCount ?? updatedBids.length;

              return {
                ...prev,
                ...(matchesActiveLot
                  ? {
                      currentHighestBid: validBid,
                      currentHighestBidderId: payload.bidderId,
                      totalBidsCount: sessionCount,
                    }
                  : {}),
                bids: updatedBids,
                items: updatedItems || prev.items,
              };
            });
          });

          socketClient.onTimeExtended((payload) => {
            if (!isMounted) return;
            const activeLotId = selectedLotIdRef.current;
            const matchesActiveLot =
              !payload.auctionItemId || !activeLotId || payload.auctionItemId === activeLotId;
            if (matchesActiveLot) {
              if (payload.newEndTime) {
                const rem = Math.max(
                  0,
                  Math.floor((new Date(payload.newEndTime).getTime() - Date.now()) / 1000),
                );
                setTimeLeft(rem);
              } else {
                setTimeLeft((prev) => prev + payload.extendedBySeconds);
              }
              toastRef.current.success(
                tRef.current('page.antiSnipingExtendedToast', {
                  seconds: payload.extendedBySeconds,
                }),
              );
            }
            setActiveAuction((prev) => {
              if (!prev) return null;
              const updatedItems = prev.items?.map((item) =>
                payload.auctionItemId && item.id === payload.auctionItemId
                  ? {
                      ...item,
                      endTime: payload.newEndTime || item.endTime,
                      lotStatus: AuctionStatus.EXTENDED,
                      isExtended: true,
                    }
                  : item,
              );
              return {
                ...prev,
                ...(matchesActiveLot
                  ? {
                      endTime: payload.newEndTime || prev.endTime,
                      status: AuctionStatus.EXTENDED,
                      isExtended: true,
                    }
                  : {}),
                items: updatedItems || prev.items,
              };
            });
          });

          socketClient.onLotEnded?.((payload) => {
            if (!isMounted || payload.auctionId !== auctionData.id) return;
            if (payload.auctionItemId === selectedLotIdRef.current) {
              setTimeLeft(0);
              if (payload.winningPrice !== undefined) {
                setCurrentPrice(Number(payload.winningPrice) || 0);
              }
            }
            setActiveAuction((prev) => {
              if (!prev) return null;
              const updatedItems = prev.items?.map((item) =>
                item.id === payload.auctionItemId
                  ? {
                      ...item,
                      lotStatus: payload.status,
                      ...(payload.winningPrice !== undefined
                        ? { currentHighestBid: payload.winningPrice }
                        : {}),
                      ...(payload.winningBidderId !== undefined
                        ? { currentHighestBidderId: payload.winningBidderId }
                        : {}),
                    }
                  : item,
              );
              return {
                ...prev,
                items: updatedItems || prev.items,
              };
            });
          });
        } else {
          setActiveAuction(null);
        }

        const res = await getAuctionsApi({ limit: 8 });
        if (isMounted && res?.items && res.items.length > 0) {
          const otherAuctions = res.items.filter((a) => a.id !== auctionData?.id);
          if (otherAuctions.length > 0) {
            const mapped: SimilarWatch[] = otherAuctions.map((a) => {
              const isLive = a.status === 'ACTIVE' || a.status === 'EXTENDED';
              const aHasItems = Boolean(a.items && a.items.length > 0) || Boolean(a.product);
              const img =
                (a.imageUrl && a.imageUrl.trim().length > 0
                  ? formatAuctionImage(a.imageUrl)
                  : null) ||
                (a.items?.[0]?.images?.[0] ? formatAuctionImage(a.items[0].images[0]) : null) ||
                (a.product?.images?.[0]?.imageUrl
                  ? formatAuctionImage(a.product.images[0].imageUrl)
                  : null) ||
                '';
              const currentBid = Number(a.currentHighestBid) || Number(a.startingPrice) || 0;
              return {
                id: a.id,
                badge: {
                  text: isLive
                    ? tRef.current('page.badgeLive')
                    : a.status === 'SCHEDULED'
                      ? tRef.current('page.badgeUpcoming')
                      : tRef.current('page.badgeEnded'),
                  type: isLive ? 'live' : a.status === 'SCHEDULED' ? 'upcoming' : 'buy-now',
                },
                brand: a.product?.category?.name || tRef.current('page.defaultBrand'),
                title: a.title,
                image: img,
                priceLabel: isLive
                  ? tRef.current('page.priceLabelCurrent')
                  : tRef.current('page.priceLabelStart'),
                price: formatCurrency(currentBid, languageRef.current),
                usdPrice: (() => {
                  if (currentBid <= 0) return '≈ $0 USD';
                  const rawUsd = currentBid / 24000;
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
                })(),
                statusLabel: isLive
                  ? tRef.current('page.statusLabelLive')
                  : tRef.current('page.statusLabelTime'),
                statusVal: isLive
                  ? tRef.current('page.statusLive')
                  : a.status === 'SCHEDULED'
                    ? tRef.current('page.statusUpcoming')
                    : tRef.current('page.statusEnded'),
                statusType: isLive ? 'blue' : 'green',
                hasItems: aHasItems,
                hasVideo: Boolean(a.videoUrl && a.videoUrl.trim().length > 0),
              };
            });
            setSimilarList(mapped);
          } else {
            setSimilarList([]);
          }
        } else if (isMounted) {
          setSimilarList([]);
        }
      } catch (err: unknown) {
        console.error('Failed to load auction session:', err);
        if (isMounted) setActiveAuction(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void loadAuction();

    return () => {
      isMounted = false;
      cleanupSocketListeners?.();
      socketClient?.disconnect();
    };
  }, [id, upsertBidList]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatVND = (amount: number): string => {
    return formatCurrency(Number(amount) || 0, i18n.language);
  };

  const handleCloseShowcase = useCallback((): void => {
    setShow3DShowcase(false);
    setPlaybackMode('admin-replay');
  }, []);

  const handleSelectLot = useCallback(
    (idx: number): void => {
      setSelectedLotIndex(idx);
      selectedLotIndexRef.current = idx;
      setSelectedThumb(0);
      const targetLot = activeAuction?.items?.[idx];
      selectedLotIdRef.current = targetLot?.id;
      const hasLotBids = Boolean(
        (targetLot && Number(targetLot.totalBidsCount) > 0) ||
        (targetLot && Number(targetLot.currentHighestBid) > 0),
      );
      setCurrentPrice(hasLotBids ? Number(targetLot?.currentHighestBid) || 0 : 0);
      setLeadingBidder(resolveLeadingBidderLabel(targetLot, activeAuction));
      if (activeAuction) {
        setTimeLeft(computeAuctionTimeLeft(activeAuction, targetLot));
      }
    },
    [activeAuction, resolveLeadingBidderLabel],
  );

  const currentLot = activeAuction?.items?.[selectedLotIndex] || activeAuction?.items?.[0];

  const handleBidSuccess = async (amount: number): Promise<void> => {
    if (!activeAuction?.id) return;

    try {
      const res = await placeBidApi(activeAuction.id, {
        bidAmount: amount,
        auctionItemId: currentLot?.id,
      });
      const newPrice = Number(res?.bidAmount ?? res?.currentHighestBid ?? amount);
      setCurrentPrice(newPrice);
      const currentUser = userRef.current;
      const myName = currentUser?.fullName || t('page.youLabel');
      setLeadingBidder(`${myName} ${t('page.youSuffix')}`);

      const myNewBid: AuctionBidItem = {
        id: res.bidId,
        auctionItemId: currentLot?.id,
        bidAmount: newPrice,
        status: BidStatus.ACCEPTED,
        placedAt: new Date().toISOString(),
        bidder: {
          id: currentUser?.id || 'current-user',
          fullName: myName,
        },
      };

      setActiveAuction((prev) => {
        if (!prev) return null;
        const updatedBids = upsertBidList(prev.bids, myNewBid);
        const sessionCount = res.totalBidsCount ?? updatedBids.length;

        const updatedItems = prev.items?.map((item, idx) => {
          if (item.id === currentLot?.id || (!currentLot?.id && idx === 0)) {
            const updatedItemBids = upsertBidList(item.bids, myNewBid);
            const lotBidsCount = getLotBidHistory(
              { ...prev, bids: updatedBids },
              { ...item, bids: updatedItemBids },
            ).length;
            const isExistingBid =
              item.bids?.some((b) => b.id === myNewBid.id) ||
              prev.bids?.some((b) => b.id === myNewBid.id && b.auctionItemId === item.id);
            const incrementedCount = Number(item.totalBidsCount ?? 0) + (isExistingBid ? 0 : 1);
            const nextLotTotalBidsCount =
              res.totalBidsCount ?? Math.max(incrementedCount, lotBidsCount);
            return {
              ...item,
              bids: updatedItemBids,
              currentHighestBid: newPrice,
              currentHighestBidderId: currentUser?.id || 'current-user',
              totalBidsCount: nextLotTotalBidsCount,
            };
          }
          return item;
        });

        const isoEndTime = res.endTime
          ? typeof res.endTime === 'string'
            ? res.endTime
            : new Date(res.endTime).toISOString()
          : prev.endTime;

        return {
          ...prev,
          currentHighestBid: newPrice,
          currentHighestBidderId: currentUser?.id || 'current-user',
          totalBidsCount: sessionCount,
          bids: updatedBids,
          items: updatedItems || prev.items,
          endTime: isoEndTime,
          ...(res.extended ? { status: AuctionStatus.EXTENDED, isExtended: true } : {}),
        };
      });

      toast.success(t('page.bidSuccessToast', { amount: formatVND(newPrice) }));
    } catch (err: unknown) {
      toast.error(toUserErrorMessage(err, t('page.bidFailedToast')));
      throw err;
    }
  };

  const handleToggleSimilarLike = (targetId: string): void => {
    setLikedSimilar((prev) => ({ ...prev, [targetId]: !prev[targetId] }));
  };

  const handleShareRoom = async (): Promise<void> => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t('page.linkCopied'));
    } catch {
      toast.error(t('page.linkCopyFailed'));
    }
  };

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={t('page.loadingAria')}
        className="min-h-[70vh] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
      >
        <span className="sr-only">{t('page.loadingRoom')}</span>
        <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Skeleton variant="text" className="w-64 h-5" />
            <div className="flex items-center gap-2">
              <Skeleton variant="rectangular" className="w-24 h-10 rounded-lg" />
              <Skeleton variant="rectangular" className="w-24 h-10 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-8">
            <div className="space-y-4">
              <Skeleton variant="card" className="aspect-square h-auto rounded-3xl" />
              <div className="grid grid-cols-5 gap-2.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton
                    key={i}
                    variant="rectangular"
                    className="aspect-square h-auto rounded-xl"
                  />
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <Skeleton variant="text" lines={2} />
              <Skeleton variant="rectangular" className="h-24 rounded-xl" />
              <Skeleton variant="card" className="h-72 rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!activeAuction) {
    return (
      <div className="min-h-[70vh] bg-[var(--bg-canvas)] flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <EmptyState
            icon={<Gavel className="size-7 text-[var(--color-primary)]" aria-hidden="true" />}
            title={t('page.emptyTitle')}
            description={t('page.emptyDesc')}
            action={
              <Link
                to="/"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                {t('page.backHome')}
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const lotImages = (currentLot?.images || [])
    .filter((u) => Boolean(u && typeof u === 'string' && u.trim().length > 0))
    .map((u) => formatAuctionImage(u));

  const productImages = (activeAuction.product?.images || [])
    .filter((img) => Boolean(img?.imageUrl && img.imageUrl.trim().length > 0))
    .map((img) => ({
      ...img,
      imageUrl: formatAuctionImage(img.imageUrl),
    }));

  let rawThumbnails: Array<{ label: string; src: string }> = [];

  if (lotImages.length > 0) {
    rawThumbnails = lotImages.map((url, i) => ({
      label:
        i === 0
          ? t('page.lotMainPhoto', { number: currentLot?.lotNumber ?? selectedLotIndex + 1 })
          : t('page.lotAnglePhoto', { index: i + 1 }),
      src: url,
    }));
  } else if (activeAuction.imageUrl && activeAuction.imageUrl.trim().length > 0) {
    rawThumbnails = [
      {
        label: t('page.adminBannerLabel'),
        src: formatAuctionImage(activeAuction.imageUrl),
      },
    ];
  } else if (productImages.length > 0) {
    rawThumbnails = productImages.map((img, i) => ({
      label: img.isThumbnail
        ? t('page.productMainPhoto')
        : t('page.lotAnglePhoto', { index: i + 1 }),
      src: img.imageUrl,
    }));
  }

  const dynamicThumbnails = rawThumbnails;
  const hasLots = Boolean(activeAuction.items && activeAuction.items.length > 0);
  const hasItems = hasLots || Boolean(activeAuction.product);
  const hasBanner = Boolean(activeAuction.imageUrl && activeAuction.imageUrl.trim().length > 0);
  const hasVideo = Boolean(activeAuction.videoUrl && activeAuction.videoUrl.trim().length > 0);

  const currentLotBids = getLotBidHistory(activeAuction, currentLot);
  const isCurrentUserBidMatch = (bidderId?: string | null, bidderName?: string | null) =>
    Boolean(
      user &&
      ((user.id && bidderId === user.id) ||
        bidderId === 'current-user' ||
        (user.fullName && bidderName === user.fullName)),
    );

  const hasLotBidActivity = Boolean(
    (currentLot && Number(currentLot.totalBidsCount) > 0) ||
    (currentLot && Number(currentLot.currentHighestBid) > 0) ||
    currentLotBids.length > 0 ||
    currentPrice > 0,
  );

  const topLotBid = currentLotBids[0];
  const explicitLeaderId = currentLot
    ? currentLot.currentHighestBidderId?.trim() || undefined
    : activeAuction.currentHighestBidderId?.trim() || undefined;
  const isCurrentUserLeading = Boolean(
    user &&
    hasLotBidActivity &&
    (explicitLeaderId
      ? Boolean(user.id && explicitLeaderId === user.id)
      : Boolean(
          topLotBid && isCurrentUserBidMatch(topLotBid.bidder?.id, topLotBid.bidder?.fullName),
        )),
  );

  const hasCurrentUserBid = Boolean(
    isCurrentUserLeading ||
    (user &&
      currentLotBids.some((bid) => isCurrentUserBidMatch(bid.bidder?.id, bid.bidder?.fullName))),
  );

  const rawEligibility = eligibility as
    | (Partial<BuyerEligibilityResponse> & {
        eligible?: boolean;
        reasons?: string[];
        reputationScore?: number;
        minBuyerReputation?: number;
        isSellerActive?: boolean;
      })
    | null;
  const isBuyerEligible = rawEligibility
    ? (rawEligibility.eligible ?? rawEligibility.isEligible ?? true)
    : true;
  const eligibilityReasons = rawEligibility?.reasons?.length
    ? rawEligibility.reasons.join(' ')
    : rawEligibility?.reason;
  const isFlaggedViewOnly = rawEligibility
    ? !isBuyerEligible || Boolean(rawEligibility.isSellerActive || rawEligibility.isFlaggedViewOnly)
    : false;
  const buyerReputationScore = rawEligibility?.reputationScore ?? rawEligibility?.currentScore;
  const requiredReputationScore =
    rawEligibility?.minBuyerReputation ??
    rawEligibility?.requiredScore ??
    activeAuction.minBuyerReputation ??
    40;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {show3DShowcase && activeAuction && (
        <AuctionShowcaseHUD
          auctionTitle={activeAuction.title}
          auctionDescription={activeAuction.description ?? undefined}
          items={activeAuction.items ?? []}
          playbackMode={playbackMode}
          initialElapsedMs={initialElapsedMs}
          onComplete={handleCloseShowcase}
          onCancel={handleCloseShowcase}
        />
      )}

      <CinematicAuctionIntro
        isOpen={showCinematicIntro}
        onClose={() => setShowCinematicIntro(false)}
        auction={activeAuction}
        currentLot={currentLot}
        selectedLotIndex={selectedLotIndex}
        onSelectLot={handleSelectLot}
        initialTime={videoPlaybackTime}
        onTimeSync={(val) => setVideoPlaybackTime(val)}
      />

      <main className="max-w-7xl mx-auto px-4 py-5 pb-14">
        {connectionStatus !== 'connected' && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
              connectionStatus === 'reconnecting'
                ? 'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300'
                : 'border-[var(--color-danger)]/40 bg-red-500/12 text-red-700 dark:text-red-300'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {connectionStatus === 'reconnecting' ? (
                <RefreshCw
                  className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <WifiOff className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {connectionStatus === 'reconnecting'
                  ? t('page.reconnectingBanner')
                  : t('page.disconnectedBanner')}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
            >
              {t('page.refreshConnection')}
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 text-[13px] text-[var(--text-secondary)]">
          <nav
            className="flex items-center gap-2 flex-wrap min-w-0"
            aria-label={t('page.breadcrumbAria')}
          >
            <Link
              to="/"
              className="text-[var(--text-secondary)] hover:text-[var(--color-primary)] transition"
            >
              {t('page.breadcrumbHome')}
            </Link>
            <span className="text-[var(--text-muted)]" aria-hidden="true">
              /
            </span>
            <Link
              to="/auction"
              className="text-[var(--text-secondary)] hover:text-[var(--color-primary)] transition"
            >
              {t('page.breadcrumbAuctions')}
            </Link>
            <span className="text-[var(--text-muted)]" aria-hidden="true">
              /
            </span>
            <span className="text-[var(--text-primary)] font-semibold truncate max-w-[200px] sm:max-w-md">
              {currentLot?.title || activeAuction.title}
            </span>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={isLiked}
              aria-label={isLiked ? t('page.favoriteActiveAria') : t('page.favoriteAria')}
              className={
                isLiked
                  ? 'border-[var(--color-danger)]/40 bg-red-500/10 text-[var(--color-danger)]'
                  : ''
              }
              onClick={() => setIsLiked(!isLiked)}
            >
              <Heart
                className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{isLiked ? t('page.saved') : t('page.favorite')}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={t('page.shareAria')}
              onClick={() => {
                void handleShareRoom();
              }}
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('page.share')}</span>
            </Button>
          </div>
        </div>

        {activeAuction.items && activeAuction.items.length > 1 && (
          <div className="mb-6 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-2xl p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)]/12 text-[var(--color-primary)] flex items-center justify-center font-bold">
                  <Layers size={17} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                    {t('page.lotsTitle', { count: activeAuction.items.length })}
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)] m-0">
                    {t('page.lotsSubtitle')}
                  </p>
                </div>
              </div>
              <Badge variant="primary" className="tabular-nums">
                {t('page.viewingLot', { number: currentLot?.lotNumber ?? selectedLotIndex + 1 })}
              </Badge>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto pb-1 pt-1">
              {activeAuction.items.map((lot, idx) => {
                const isSelected = selectedLotIndex === idx;
                const thumb = lot.images?.[0]
                  ? formatAuctionImage(lot.images[0])
                  : DEFAULT_IMAGE_FALLBACK;
                return (
                  <button
                    key={lot.id || idx}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectLot(idx)}
                    className={`flex min-h-11 items-center gap-3 p-2.5 px-3.5 rounded-xl border text-left cursor-pointer transition shrink-0 max-w-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                      isSelected
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-sm ring-2 ring-[var(--color-primary)]/25'
                        : 'border-[var(--border-default)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    <SafeImage
                      src={thumb}
                      fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                      alt={lot.title}
                      loading="lazy"
                      aspectRatio="square"
                      containerClassName="w-12 h-12 rounded-lg shrink-0 border border-[var(--border-default)]"
                      className="w-full h-full object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] tabular-nums">
                          {t('page.lotBadge', { number: lot.lotNumber ?? idx + 1 })}
                        </span>
                        {lot.threeModelKey && (
                          <Badge variant="primary" size="sm" className="px-1.5 py-0 text-[9px]">
                            3D
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate mt-1 max-w-[150px] m-0">
                        {lot.title}
                      </p>
                      <p className="text-[11px] font-extrabold text-[var(--color-primary)] mt-0.5 m-0 tabular-nums">
                        {lot.startingPrice
                          ? formatCurrency(Number(lot.startingPrice), i18n.language)
                          : t('page.awaitingValuation')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* NOTICE WHEN SESSION HAS NO CONSIGNED LOTS YET */}
        {(!activeAuction.items || activeAuction.items.length === 0) && !activeAuction.product && (
          <div className="mb-6 rounded-2xl border border-amber-500/35 bg-amber-500/12 p-4 text-amber-800 dark:text-amber-300 flex items-center gap-3.5 shadow-xs">
            <AlertCircle
              className="w-5 h-5 shrink-0 text-[var(--color-warning)]"
              aria-hidden="true"
            />
            <div className="text-xs">
              <p className="font-bold text-sm m-0">{t('page.awaitingConsignmentTitle')}</p>
              <p className="opacity-90 mt-0.5 m-0">
                <Trans
                  ns="auction"
                  i18nKey="page.awaitingConsignmentDesc"
                  components={{ bold: <b /> }}
                />
              </p>
            </div>
          </div>
        )}

        {/* TOP SECTION: 2 COLUMNS (GALLERY & TERMINAL) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-8 mb-10">
          {/* LEFT: GALLERY & INTEGRATED VIDEO STAGE (COMBINED STAGE) */}
          <AuctionGallery
            auction={activeAuction}
            currentLot={currentLot}
            viewerMode={viewerMode}
            setViewerMode={setViewerMode}
            selectedThumb={selectedThumb}
            setSelectedThumb={setSelectedThumb}
            rotationAngle={rotationAngle}
            setRotationAngle={setRotationAngle}
            thumbnails={dynamicThumbnails}
            videoTime={videoPlaybackTime}
            onTimeUpdate={(val) => setVideoPlaybackTime(val)}
            onOpenCinematic={() => setShowCinematicIntro(true)}
            hasItems={hasItems}
            hasBanner={hasBanner}
            hasVideo={hasVideo}
            timeLeft={timeLeft}
          />

          {/* RIGHT: BID TERMINAL */}
          <AuctionBidTerminal
            auction={activeAuction}
            selectedItem={currentLot}
            timeLeft={timeLeft}
            currentPrice={currentPrice}
            leadingBidder={leadingBidder}
            onBidSuccess={handleBidSuccess}
            isEligible={isBuyerEligible}
            eligibilityReason={eligibilityReasons}
            isFlaggedViewOnly={isFlaggedViewOnly}
            totalBidsCount={currentLot?.totalBidsCount ?? activeAuction.totalBidsCount ?? 0}
            buyerReputationScore={buyerReputationScore}
            requiredReputationScore={requiredReputationScore}
            hasItems={hasItems}
            isCurrentUserLeading={isCurrentUserLeading}
            hasCurrentUserBid={hasCurrentUserBid}
          />
        </div>

        <AuctionSupportRequest auctionId={activeAuction.id} />

        {/* TABS SECTION */}
        <AuctionDetailTabs
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          auction={activeAuction}
          selectedItem={currentLot}
          hasItems={hasItems}
        />

        {/* SIMILAR AUCTIONS SECTION */}
        <SimilarAuctionsSection
          watches={similarList}
          likedSimilar={likedSimilar}
          onToggleLike={handleToggleSimilarLike}
        />
      </main>
    </div>
  );
};

export default AuctionPage;
