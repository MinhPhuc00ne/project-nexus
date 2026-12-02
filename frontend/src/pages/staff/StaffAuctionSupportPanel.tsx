import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import type { TFunction } from 'i18next';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Gavel,
  LockKeyhole,
  Play,
  LoaderCircle,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { WS_AUCTION_EVENTS } from '@nexus/contracts';
import { AuctionShowcaseHUD } from '../../components/auction/showcase/AuctionShowcaseHUD';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  FormField,
  Skeleton,
  Textarea,
} from '../../components/ui';
import { getIntlLocale } from '../../i18n/config';
import { toUserErrorMessage } from '../../lib/apiErrors';
import type {
  AdminAuctionAward,
  AdminAuctionComplaint,
} from '@/features/admin/types/admin-auction-operations.types';
import {
  createAuctionSocket,
  getAdminAuctionItemsApi,
  getAuctionIntroShowcaseApi,
  listAdminAuctionAwardsApi,
  listAdminAuctionComplaintsApi,
  adminEndAuctionLotApi,
  adminLockConsignmentApi,
  adminStartAuctionApi,
  reviewAuctionItemApi,
  saveAdminAuctionLotNoteApi,
  getStaffAuctionOverviewApi,
} from '@/features/auction/services/auction.service';
import type {
  AdminAuctionItem,
  AuctionIntroShowcaseResponse,
  StaffAuctionOverviewResponse,
} from '@/features/auction/types/auction-api.types';
import StaffAuctionSessionDetails from './StaffAuctionSessionDetails';

type StaffAuctionSession = StaffAuctionOverviewResponse['auctions'][number];
type SessionSupportDetails = {
  items: AdminAuctionItem[];
  awards: AdminAuctionAward[];
  complaints: AdminAuctionComplaint[];
};

const LIVE_STATUSES = new Set(['ACTIVE', 'EXTENDED']);

function formatSessionTime(value: string, t: TFunction<'staff'>, locale: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? t('auctionSupport.noTime')
    : new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

function getStatusLabel(status: string, t: TFunction<'staff'>): string {
  if (status === 'ACTIVE' || status === 'EXTENDED') return t('auctionSupport.statusLive');
  if (status === 'SCHEDULED') return t('auctionSupport.statusScheduled');
  if (status === 'ENDED') return t('auctionSupport.statusEnded');
  return status;
}

function formatAuctionAmount(value: number | string | null | undefined, locale: string): string {
  if (value === null || value === undefined || value === '') return '—';
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat(locale, { style: 'currency', currency: 'VND' }).format(amount)
    : '—';
}

export default function StaffAuctionSupportPanel() {
  const { t, i18n } = useTranslation('staff');
  const [searchParams] = useSearchParams();
  const locale = getIntlLocale(i18n.language);
  const [auctions, setAuctions] = useState<StaffAuctionSession[]>([]);
  const [activeIntro, setActiveIntro] = useState<AuctionIntroShowcaseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [introLoadingId, setIntroLoadingId] = useState<string | null>(null);
  const [selectedDetailsId, setSelectedDetailsId] = useState<string | null>(null);
  const [supportDetails, setSupportDetails] = useState<Record<string, SessionSupportDetails>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [detailsLoadingId, setDetailsLoadingId] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState('');
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [noteSavedId, setNoteSavedId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminAuctionItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const mountedRef = useRef(false);
  const selectedDetailsIdRef = useRef<string | null>(null);
  const detailsRequestRef = useRef(0);
  const handledTargetAuctionIdRef = useRef<string | null>(null);
  const lifecycleGenerationRef = useRef(0);
  const introRequestsRef = useRef(new Map<string, number>());
  const activeIntroRef = useRef<AuctionIntroShowcaseResponse | null>(null);
  selectedDetailsIdRef.current = selectedDetailsId;

  const loadIntro = useCallback(
    async (auctionId: string) => {
      const generation = lifecycleGenerationRef.current;
      if (introRequestsRef.current.get(auctionId) === generation) return;
      introRequestsRef.current.set(auctionId, generation);
      setIntroLoadingId(auctionId);

      try {
        const response = await getAuctionIntroShowcaseApi(auctionId);
        if (!mountedRef.current || lifecycleGenerationRef.current !== generation) return;

        if (response.isIntroActive) {
          activeIntroRef.current = response;
          setActiveIntro(response);
          setError('');
        } else if (activeIntroRef.current?.auctionId === auctionId) {
          activeIntroRef.current = null;
          setActiveIntro(null);
        }
      } catch (cause: unknown) {
        if (mountedRef.current && lifecycleGenerationRef.current === generation) {
          setError(toUserErrorMessage(cause, t('auctionSupport.loadIntroErr')));
        }
      } finally {
        if (introRequestsRef.current.get(auctionId) === generation) {
          introRequestsRef.current.delete(auctionId);
        }
        if (mountedRef.current && lifecycleGenerationRef.current === generation) {
          setIntroLoadingId(null);
        }
      }
    },
    [t],
  );

  const refreshOverview = useCallback(async () => {
    const generation = lifecycleGenerationRef.current;
    setRefreshing(true);
    setError('');

    try {
      const response = await getStaffAuctionOverviewApi();
      if (!mountedRef.current || lifecycleGenerationRef.current !== generation) return;

      const sessions = response.auctions ?? [];
      setAuctions(sessions);

      const liveSessions = sessions.filter((session) => LIVE_STATUSES.has(session.status));
      await Promise.all(liveSessions.map((session) => loadIntro(session.id)));
    } catch (cause: unknown) {
      if (mountedRef.current && lifecycleGenerationRef.current === generation) {
        setError(toUserErrorMessage(cause, t('auctionSupport.loadOverviewErr')));
      }
    } finally {
      if (mountedRef.current && lifecycleGenerationRef.current === generation) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [loadIntro, t]);

  useEffect(() => {
    lifecycleGenerationRef.current += 1;
    mountedRef.current = true;
    const connection = createAuctionSocket();
    const handleAuctionStarted = (payload: { auctionId: string }) => {
      if (payload?.auctionId) void loadIntro(payload.auctionId);
    };

    connection.onAuctionStarted(handleAuctionStarted);
    void refreshOverview();

    return () => {
      mountedRef.current = false;
      lifecycleGenerationRef.current += 1;
      introRequestsRef.current.clear();
      connection.socket.off(WS_AUCTION_EVENTS.SERVER.AUCTION_STARTED, handleAuctionStarted);
      connection.disconnect();
    };
  }, [loadIntro, refreshOverview]);

  const closeIntro = () => {
    activeIntroRef.current = null;
    setActiveIntro(null);
  };

  const loadSessionDetails = useCallback(
    async (auctionId: string): Promise<void> => {
      const requestId = ++detailsRequestRef.current;
      setDetailsError('');
      setNoteSavedId(null);
      setDetailsLoadingId(auctionId);
      try {
        const [itemsResult, awards, complaints] = await Promise.all([
          getAdminAuctionItemsApi(auctionId),
          listAdminAuctionAwardsApi(auctionId),
          listAdminAuctionComplaintsApi(auctionId, ''),
        ]);
        if (!mountedRef.current || detailsRequestRef.current !== requestId) return;
        setSupportDetails((current) => ({
          ...current,
          [auctionId]: { items: itemsResult.items, awards, complaints },
        }));
        setNoteDrafts((current) => ({
          ...current,
          ...Object.fromEntries(itemsResult.items.map((item) => [item.id, item.staffNote ?? ''])),
        }));
      } catch (cause: unknown) {
        if (mountedRef.current && detailsRequestRef.current === requestId) {
          setDetailsError(toUserErrorMessage(cause, t('auctionSupport.loadDetailsErr')));
        }
      } finally {
        if (mountedRef.current && detailsRequestRef.current === requestId)
          setDetailsLoadingId(null);
      }
    },
    [t],
  );

  const toggleSessionDetails = (auctionId: string): void => {
    if (selectedDetailsId === auctionId) {
      detailsRequestRef.current += 1;
      setSelectedDetailsId(null);
      setDetailsLoadingId(null);
      return;
    }

    setSelectedDetailsId(auctionId);
    void loadSessionDetails(auctionId);
  };

  useEffect(() => {
    const targetAuctionId = searchParams.get('auctionId');
    if (
      !targetAuctionId ||
      handledTargetAuctionIdRef.current === targetAuctionId ||
      !auctions.some((auction) => auction.id === targetAuctionId)
    )
      return;

    handledTargetAuctionIdRef.current = targetAuctionId;
    setSelectedDetailsId(targetAuctionId);
    void loadSessionDetails(targetAuctionId);
  }, [auctions, loadSessionDetails, searchParams]);

  const saveStaffNote = async (item: AdminAuctionItem): Promise<void> => {
    if (savingNoteId) return;
    const auctionId = selectedDetailsIdRef.current;
    if (!auctionId) return;
    setSavingNoteId(item.id);
    setDetailsError('');
    setNoteSavedId(null);
    const staffNote = (noteDrafts[item.id] ?? '').trim();
    try {
      await saveAdminAuctionLotNoteApi(item.id, staffNote);
      if (mountedRef.current) {
        setSupportDetails((current) => {
          const details = current[auctionId];
          if (!details) return current;
          return {
            ...current,
            [auctionId]: {
              ...details,
              items: details.items.map((entry) =>
                entry.id === item.id ? { ...entry, staffNote: staffNote || null } : entry,
              ),
            },
          };
        });
        if (selectedDetailsIdRef.current === auctionId) setNoteSavedId(item.id);
      }
    } catch (cause: unknown) {
      if (mountedRef.current && selectedDetailsIdRef.current === auctionId) {
        setDetailsError(toUserErrorMessage(cause, t('auctionSupport.saveNoteErr')));
      }
    } finally {
      if (mountedRef.current) setSavingNoteId(null);
    }
  };

  const runSessionAction = async (auction: StaffAuctionSession, action: 'lock' | 'start') => {
    if (actionId) return;
    setActionId(auction.id);
    setError('');
    try {
      if (action === 'lock') await adminLockConsignmentApi(auction.id);
      else await adminStartAuctionApi(auction.id);
      await refreshOverview();
      if (selectedDetailsIdRef.current === auction.id) await loadSessionDetails(auction.id);
    } catch (cause: unknown) {
      setError(toUserErrorMessage(cause, t('auctionSupport.actionError')));
    } finally {
      setActionId(null);
    }
  };

  const endLot = async (auctionId: string, itemId: string) => {
    if (actionId) return;
    setActionId(itemId);
    setDetailsError('');
    try {
      await adminEndAuctionLotApi(auctionId, itemId);
      await Promise.all([refreshOverview(), loadSessionDetails(auctionId)]);
    } catch (cause: unknown) {
      setDetailsError(toUserErrorMessage(cause, t('auctionSupport.actionError')));
    } finally {
      setActionId(null);
    }
  };

  const reviewConsignment = async (item: AdminAuctionItem, action: 'APPROVE' | 'REJECT') => {
    const auctionId = selectedDetailsIdRef.current;
    if (!auctionId || actionId) return;
    if (action === 'REJECT') {
      setRejectTarget(item);
      setRejectReason('');
      setRejectError('');
      return;
    }
    setActionId(item.id);
    setDetailsError('');
    try {
      await reviewAuctionItemApi(item.id, { action: 'APPROVE' });
      await loadSessionDetails(auctionId);
      await refreshOverview();
    } catch (cause: unknown) {
      setDetailsError(toUserErrorMessage(cause, t('auctionSupport.actionError')));
    } finally {
      setActionId(null);
    }
  };

  const submitRejectConsignment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const auctionId = selectedDetailsIdRef.current;
    const trimmed = rejectReason.trim();
    if (!rejectTarget || !auctionId || actionId) return;
    if (!trimmed) {
      setRejectError(t('auctionSupport.rejectReasonPrompt'));
      return;
    }
    setActionId(rejectTarget.id);
    setRejectError('');
    setDetailsError('');
    try {
      await reviewAuctionItemApi(rejectTarget.id, {
        action: 'REJECT',
        rejectionReason: trimmed,
      });
      setRejectTarget(null);
      setRejectReason('');
      await loadSessionDetails(auctionId);
      await refreshOverview();
    } catch (cause: unknown) {
      setRejectError(toUserErrorMessage(cause, t('auctionSupport.actionError')));
    } finally {
      setActionId(null);
    }
  };

  const selectedAuction = auctions.find((auction) => auction.id === selectedDetailsId);
  const selectedSupportDetails = selectedDetailsId ? supportDetails[selectedDetailsId] : undefined;

  const sortedAuctions = [...auctions].sort((left, right) => {
    const leftLive = LIVE_STATUSES.has(left.status) ? 0 : 1;
    const rightLive = LIVE_STATUSES.has(right.status) ? 0 : 1;
    return leftLive - rightLive || left.startTime.localeCompare(right.startTime);
  });

  const isRejectBusy = Boolean(rejectTarget && actionId === rejectTarget.id);

  return (
    <section className="mt-5 space-y-4" aria-label={t('auctionSupport.sectionAria')}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Gavel size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
            {t('auctionSupport.headerTitle')}
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t('auctionSupport.headerDesc')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refreshOverview()}
          disabled={refreshing}
          className="font-semibold"
        >
          {refreshing ? (
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw size={16} aria-hidden="true" />
          )}
          {t('auctionSupport.refresh')}
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-4">
          <h2 className="font-bold text-[var(--text-primary)]">{t('auctionSupport.listTitle')}</h2>
          <span className="text-xs tabular-nums text-[var(--text-muted)]">
            {t('auctionSupport.count', { count: auctions.length })}
          </span>
        </div>

        {loading ? (
          <div className="space-y-3 p-5" role="status" aria-label={t('auctionSupport.loading')}>
            <Skeleton variant="rectangular" className="h-20" />
            <Skeleton variant="rectangular" className="h-20" />
          </div>
        ) : sortedAuctions.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Gavel size={24} aria-hidden="true" />}
              title={t('auctionSupport.empty')}
            />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-default)]">
            {sortedAuctions.map((auction) => {
              const isLive = LIVE_STATUSES.has(auction.status);
              const isLoadingIntro = introLoadingId === auction.id;

              return (
                <li
                  key={auction.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-[var(--text-primary)]">{auction.title}</p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${
                          isLive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {isLive && <Radio size={12} aria-hidden="true" />}
                        {getStatusLabel(auction.status, t)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                      {t('auctionSupport.startsAt', {
                        date: formatSessionTime(auction.startTime, t, locale),
                      })}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {t(
                        auction.isConsignmentLocked
                          ? 'auctionSupport.registrationLocked'
                          : 'auctionSupport.registrationOpen',
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {auction.status === 'SCHEDULED' && !auction.isConsignmentLocked && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={actionId === auction.id}
                        onClick={() => void runSessionAction(auction, 'lock')}
                        className="border-amber-200 text-amber-800 hover:bg-amber-50 dark:border-amber-900/60 dark:text-amber-300 dark:hover:bg-amber-950/40"
                      >
                        {actionId === auction.id ? (
                          <LoaderCircle size={13} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <LockKeyhole size={13} aria-hidden="true" />
                        )}
                        {t('auctionSupport.lockConsignment')}
                      </Button>
                    )}
                    {auction.status === 'SCHEDULED' && auction.isConsignmentLocked && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={actionId === auction.id}
                        onClick={() => void runSessionAction(auction, 'start')}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        {actionId === auction.id ? (
                          <LoaderCircle size={13} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Play size={13} aria-hidden="true" />
                        )}
                        {t('auctionSupport.startSession')}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => toggleSessionDetails(auction.id)}
                      disabled={detailsLoadingId === auction.id}
                      aria-expanded={selectedDetailsId === auction.id}
                    >
                      {selectedDetailsId === auction.id ? (
                        <ChevronUp size={14} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={14} aria-hidden="true" />
                      )}
                      {t('auctionSupport.detailsBtn')}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void loadIntro(auction.id)}
                      disabled={!isLive || isLoadingIntro}
                      className="border-[var(--color-primary)]/40 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10"
                      title={
                        isLive ? t('auctionSupport.liveTitle') : t('auctionSupport.notLiveTitle')
                      }
                    >
                      {isLoadingIntro
                        ? t('auctionSupport.loadingBtn')
                        : t('auctionSupport.watchIntroBtn')}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {selectedAuction && (
        <StaffAuctionSessionDetails
          selectedAuction={selectedAuction}
          onCloseDetails={() => {
            detailsRequestRef.current += 1;
            setSelectedDetailsId(null);
            setDetailsLoadingId(null);
          }}
          selectedSupportDetails={selectedSupportDetails}
          detailsLoadingId={detailsLoadingId}
          detailsError={detailsError}
          noteDrafts={noteDrafts}
          setNoteDrafts={setNoteDrafts}
          actionId={actionId}
          savingNoteId={savingNoteId}
          noteSavedId={noteSavedId}
          t={t}
          locale={locale}
          formatSessionTime={formatSessionTime}
          formatAuctionAmount={formatAuctionAmount}
          reviewConsignment={reviewConsignment}
          saveStaffNote={saveStaffNote}
          endLot={endLot}
        />
      )}

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isRejectBusy) {
            setRejectTarget(null);
            setRejectError('');
          }
        }}
        size="sm"
        closeOnEsc={!isRejectBusy}
        closeOnOverlay={!isRejectBusy}
        showCloseButton={!isRejectBusy}
        closeLabel={t('header.closeAria')}
      >
        <DialogHeader>
          <DialogTitle>{t('auctionSupport.rejectModalTitle')}</DialogTitle>
          <DialogDescription>
            {rejectTarget ? t('auctionSupport.rejectModalDesc', { title: rejectTarget.title }) : ''}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void submitRejectConsignment(event)}>
          <div className="space-y-3 px-6 py-4">
            <FormField
              label={t('auctionSupport.rejectReasonLabel')}
              required
              error={rejectError || undefined}
            >
              <Textarea
                required
                rows={4}
                maxLength={1000}
                value={rejectReason}
                onChange={(event) => {
                  setRejectReason(event.target.value);
                  if (rejectError) setRejectError('');
                }}
                placeholder={t('auctionSupport.rejectReasonPlaceholder')}
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isRejectBusy}
              onClick={() => {
                setRejectTarget(null);
                setRejectError('');
              }}
            >
              {t('auctionSupport.cancel')}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              loading={isRejectBusy}
              disabled={!rejectReason.trim()}
            >
              {t('auctionSupport.rejectConfirm')}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {activeIntro && (
        <AuctionShowcaseHUD
          auctionTitle={activeIntro.title}
          auctionDescription={activeIntro.description ?? undefined}
          items={activeIntro.items}
          playbackMode="live"
          initialElapsedMs={activeIntro.elapsedMs}
          onComplete={closeIntro}
          onCancel={closeIntro}
        />
      )}
    </section>
  );
}
