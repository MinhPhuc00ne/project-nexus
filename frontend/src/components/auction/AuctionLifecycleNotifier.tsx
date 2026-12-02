import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuctionStatus, Role } from '@nexus/contracts';
import { Gavel, X, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { createAuctionSocket, getAuctionsApi } from '@/features/auction/services/auction.service';
import { useToast } from '../ToastNotification';
import { Button } from '../ui';

/**
 * Payload representing an active live auction floating alert banner.
 */
interface AuctionLiveAlert {
  auctionId: string;
  title: string;
}

/**
 * Shows real-time auction lifecycle alerts for the current session.
 * The server broadcasts `auction:started` to connected clients; subscribing to
 * the auction room afterwards also lets the current viewer receive `auction:ended`.
 *
 * @returns Floating live auction alert banner or null when inactive.
 */
export default function AuctionLifecycleNotifier(): React.ReactElement | null {
  const { t } = useTranslation('auction');
  const { user } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeAlert, setActiveAlert] = useState<AuctionLiveAlert | null>(null);
  const handledStarts = useRef(new Set<string>());
  const joinedAuctions = useRef(new Set<string>());
  const pathnameRef = useRef(location.pathname);
  const dismissTimerRef = useRef<number | null>(null);
  const tRef = useRef(t);
  tRef.current = t;
  const toastRef = useRef(toast);
  toastRef.current = toast;

  useEffect(() => {
    pathnameRef.current = location.pathname;
    setActiveAlert((curr) =>
      curr && location.pathname.includes(`/auction/${curr.auctionId}`) ? null : curr,
    );
  }, [location.pathname]);

  const userId = user?.id;
  const userRole = user?.role;
  const isSellerActive = user?.isSellerActive;

  useEffect(() => {
    const connection = createAuctionSocket();
    const joinedSet = joinedAuctions.current;
    let active = true;

    const joinAuctionRoom = (auctionId: string): void => {
      if (!auctionId || joinedSet.has(auctionId)) return;
      joinedSet.add(auctionId);
      connection.joinRoom(auctionId);
    };

    void Promise.all([
      getAuctionsApi({ status: AuctionStatus.ACTIVE, page: 1, limit: 100 }),
      getAuctionsApi({ status: AuctionStatus.EXTENDED, page: 1, limit: 100 }),
    ])
      .then((responses) => {
        if (!active) return;
        responses
          .flatMap((response) => response.items)
          .forEach((auction) => joinAuctionRoom(auction.id));
      })
      .catch(() => undefined);

    connection.onAuctionStarted((event) => {
      if (handledStarts.current.has(event.auctionId)) return;
      handledStarts.current.add(event.auctionId);
      joinAuctionRoom(event.auctionId);

      const isCurrentAuctionPage = pathnameRef.current.includes(`/auction/${event.auctionId}`);
      if (!isCurrentAuctionPage) {
        setActiveAlert({ auctionId: event.auctionId, title: event.title });
        if (dismissTimerRef.current !== null) {
          window.clearTimeout(dismissTimerRef.current);
        }
        dismissTimerRef.current = window.setTimeout(() => {
          setActiveAlert((curr) => (curr?.auctionId === event.auctionId ? null : curr));
          dismissTimerRef.current = null;
        }, 12000);
      }

      if (userRole === Role.ADMIN) {
        toastRef.current.success(tRef.current('notifier.adminStarted', { title: event.title }), {
          targetUrl: `/admin/auctions`,
          actionLabel: tRef.current('notifier.adminAction'),
        });
      } else if (userRole === Role.SUPPORT_STAFF) {
        toastRef.current.success(tRef.current('notifier.staffStarted', { title: event.title }), {
          targetUrl: `/staff/auction-support`,
          actionLabel: tRef.current('notifier.staffAction'),
        });
      } else if (userRole === Role.SELLER || isSellerActive) {
        toastRef.current.success(tRef.current('notifier.sellerStarted', { title: event.title }), {
          targetUrl: `/seller/auctions/${event.auctionId}`,
          actionLabel: tRef.current('notifier.sellerAction'),
        });
      } else {
        toastRef.current.success(tRef.current('notifier.buyerStarted', { title: event.title }), {
          targetUrl: `/auction/${event.auctionId}`,
          actionLabel: tRef.current('notifier.buyerAction'),
        });
      }
    });

    connection.socket.on(
      'auction:ended',
      (event: { auctionId: string; winningBidderId?: string | null }) => {
        if (!joinedSet.has(event.auctionId)) return;
        joinedSet.delete(event.auctionId);
        connection.leaveRoom(event.auctionId);

        setActiveAlert((curr) => (curr?.auctionId === event.auctionId ? null : curr));

        if (userId && event.winningBidderId === userId) {
          toastRef.current.success(tRef.current('notifier.endedWinner'), {
            targetUrl: `/auction/${event.auctionId}`,
            actionLabel: tRef.current('notifier.viewDetails'),
          });
        } else if (userRole === Role.SELLER || isSellerActive) {
          toastRef.current.success(tRef.current('notifier.endedSeller'), {
            targetUrl: `/seller/auctions/${event.auctionId}`,
            actionLabel: tRef.current('notifier.viewResults'),
          });
        } else {
          toastRef.current.success(tRef.current('notifier.endedViewer'), {
            targetUrl: `/auction/${event.auctionId}`,
            actionLabel: tRef.current('notifier.viewResults'),
          });
        }
      },
    );

    return () => {
      active = false;
      if (dismissTimerRef.current !== null) {
        window.clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      joinedSet.forEach((auctionId) => connection.leaveRoom(auctionId));
      joinedSet.clear();
      connection.disconnect();
    };
  }, [userId, userRole, isSellerActive]);

  if (!activeAlert) return null;

  return (
    <aside
      aria-label={t('notifier.bannerAria')}
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 z-[2600] flex sm:w-full sm:max-w-md items-center gap-3.5 rounded-2xl border border-[var(--color-warning)]/60 bg-[var(--bg-surface)] p-4 text-[var(--text-primary)] shadow-2xl backdrop-blur-md motion-safe:animate-fade-in"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-warning)] text-white shadow-md">
        <Gavel size={22} aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping motion-reduce:animate-none rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
          </span>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--color-warning)]">
            {t('notifier.liveBadge')}
          </span>
        </div>
        <p
          className="mt-0.5 truncate text-xs font-bold text-[var(--text-primary)] m-0"
          title={activeAlert.title}
        >
          {activeAlert.title}
        </p>
        <p className="text-[11px] text-[var(--text-secondary)] m-0">{t('notifier.bannerDesc')}</p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <Button
          type="button"
          size="sm"
          onClick={() => {
            navigate(`/auction/${activeAlert.auctionId}`);
            setActiveAlert(null);
          }}
          className="font-bold"
        >
          <span>{t('notifier.enterRoom')}</span>
          <ArrowRight size={13} aria-hidden="true" />
        </Button>

        <button
          type="button"
          onClick={() => setActiveAlert(null)}
          className="inline-flex min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          title={t('notifier.dismissTitle')}
          aria-label={t('notifier.dismissTitle')}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
