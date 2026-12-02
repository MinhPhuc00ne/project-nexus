import type { Dispatch, SetStateAction } from 'react';
import type { TFunction } from 'i18next';
import { CheckCircle2, LoaderCircle, Save } from 'lucide-react';
import { Button, Skeleton, Textarea } from '../../components/ui';
import type {
  AdminAuctionAward,
  AdminAuctionComplaint,
} from '@/features/admin/types/admin-auction-operations.types';
import type {
  AdminAuctionItem,
  StaffAuctionOverviewResponse,
} from '@/features/auction/types/auction-api.types';
import { canEndStaffAuctionLot } from './auctionSupport.helpers';

type StaffAuctionSession = StaffAuctionOverviewResponse['auctions'][number];
type SessionSupportDetails = {
  items: AdminAuctionItem[];
  awards: AdminAuctionAward[];
  complaints: AdminAuctionComplaint[];
};

type StaffAuctionSessionDetailsProps = {
  selectedAuction: StaffAuctionSession;
  onCloseDetails: () => void;
  selectedSupportDetails?: SessionSupportDetails;
  detailsLoadingId: string | null;
  detailsError: string;
  noteDrafts: Record<string, string>;
  setNoteDrafts: Dispatch<SetStateAction<Record<string, string>>>;
  actionId: string | null;
  savingNoteId: string | null;
  noteSavedId: string | null;
  t: TFunction<'staff'>;
  locale: string;
  formatSessionTime: (value: string, t: TFunction<'staff'>, locale: string) => string;
  formatAuctionAmount: (value: number | string | null | undefined, locale: string) => string;
  reviewConsignment: (item: AdminAuctionItem, decision: 'APPROVE' | 'REJECT') => Promise<void>;
  saveStaffNote: (item: AdminAuctionItem) => Promise<void>;
  endLot: (auctionId: string, itemId: string) => Promise<void>;
};

export default function StaffAuctionSessionDetails({
  selectedAuction,
  onCloseDetails,
  selectedSupportDetails,
  detailsLoadingId,
  detailsError,
  noteDrafts,
  setNoteDrafts,
  actionId,
  savingNoteId,
  noteSavedId,
  t,
  locale,
  formatSessionTime,
  formatAuctionAmount,
  reviewConsignment,
  saveStaffNote,
  endLot,
}: StaffAuctionSessionDetailsProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] px-5 py-4">
        <div>
          <h3 className="font-bold text-[var(--text-primary)]">
            {t('auctionSupport.detailsTitle')}
          </h3>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{selectedAuction.title}</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onCloseDetails}>
          {t('auctionSupport.closeDetails')}
        </Button>
      </div>

      {detailsLoadingId === selectedAuction.id ? (
        <div
          role="status"
          aria-label={t('auctionSupport.loadingDetails')}
          className="grid gap-5 p-5 xl:grid-cols-3"
        >
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : detailsError ? (
        <div
          role="alert"
          className="m-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {detailsError}
        </div>
      ) : selectedSupportDetails ? (
        <div className="grid gap-5 p-5 xl:grid-cols-3">
          <section className="space-y-3" aria-label={t('auctionSupport.itemsTitle')}>
            <h4 className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
              {t('auctionSupport.itemsTitle')} ({selectedSupportDetails.items.length})
            </h4>
            {selectedSupportDetails.items.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">{t('auctionSupport.noItems')}</p>
            ) : (
              selectedSupportDetails.items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 p-3"
                >
                  <p className="font-semibold text-[var(--text-primary)]">{item.title}</p>
                  <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                    {t('auctionSupport.sellerLabel')}: {item.seller.fullName} · {item.status}
                    {item.lotNumber ? ` · ${t('auctionSupport.lotLabel')} ${item.lotNumber}` : ''}
                  </p>
                  {item.status === 'PENDING_REVIEW' && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={actionId === item.id}
                        onClick={() => void reviewConsignment(item, 'APPROVE')}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        {t('auctionSupport.approveItem')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={actionId === item.id}
                        onClick={() => void reviewConsignment(item, 'REJECT')}
                        className="border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/40"
                      >
                        {t('auctionSupport.rejectItem')}
                      </Button>
                    </div>
                  )}
                  <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                    {t('auctionSupport.startingPrice')}:{' '}
                    {formatAuctionAmount(item.startingPrice ?? item.proposedStartingPrice, locale)}
                  </p>
                  <label className="mt-3 block text-xs font-medium text-[var(--text-secondary)]">
                    {t('auctionSupport.noteLabel')}
                    <Textarea
                      value={noteDrafts[item.id] ?? ''}
                      maxLength={2000}
                      rows={3}
                      onChange={(event) =>
                        setNoteDrafts((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                      className="mt-1"
                    />
                  </label>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingNoteId === item.id}
                      onClick={() => void saveStaffNote(item)}
                    >
                      <Save size={13} aria-hidden="true" />
                      {savingNoteId === item.id
                        ? t('auctionSupport.savingNote')
                        : t('auctionSupport.saveNote')}
                    </Button>
                    {noteSavedId === item.id && (
                      <span
                        role="status"
                        className="text-xs font-medium text-emerald-700 dark:text-emerald-300"
                      >
                        {t('auctionSupport.noteSaved')}
                      </span>
                    )}
                  </div>
                  {canEndStaffAuctionLot(item.lotStatus ?? '') && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={actionId === item.id}
                      onClick={() => void endLot(selectedAuction.id, item.id)}
                      className="mt-3 border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/40"
                    >
                      {actionId === item.id ? (
                        <LoaderCircle size={13} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 size={13} aria-hidden="true" />
                      )}
                      {t('auctionSupport.endLot')}
                    </Button>
                  )}
                </article>
              ))
            )}
          </section>

          <section className="space-y-3" aria-label={t('auctionSupport.awardsTitle')}>
            <h4 className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
              {t('auctionSupport.awardsTitle')} ({selectedSupportDetails.awards.length})
            </h4>
            {selectedSupportDetails.awards.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">{t('auctionSupport.noAwards')}</p>
            ) : (
              <ul className="space-y-2">
                {selectedSupportDetails.awards.map((award) => (
                  <li
                    key={award.id}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 p-3 text-xs"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">
                      {award.auctionItem?.title ?? t('auctionSupport.unknownItem')} · {award.status}
                    </p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {t('auctionSupport.buyerLabel')}: {award.buyer?.fullName ?? '—'}
                    </p>
                    <p className="mt-1 tabular-nums text-[var(--text-secondary)]">
                      {t('auctionSupport.offerAmount')}:{' '}
                      {formatAuctionAmount(award.offerAmount, locale)} ·{' '}
                      {t('auctionSupport.depositAmount')}:{' '}
                      {formatAuctionAmount(award.depositAmount, locale)}
                    </p>
                    <p className="mt-1 break-all tabular-nums text-[var(--text-muted)]">
                      {t('auctionSupport.expiresAt')}:{' '}
                      {formatSessionTime(award.expiresAt, t, locale)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3" aria-label={t('auctionSupport.complaintsTitle')}>
            <h4 className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
              {t('auctionSupport.complaintsTitle')} ({selectedSupportDetails.complaints.length})
            </h4>
            {selectedSupportDetails.complaints.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">{t('auctionSupport.noComplaints')}</p>
            ) : (
              <ul className="space-y-2">
                {selectedSupportDetails.complaints.map((complaint) => (
                  <li
                    key={complaint.id}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 p-3 text-xs"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">
                      {complaint.auctionItem?.title ?? t('auctionSupport.unknownItem')} ·{' '}
                      {complaint.status}
                    </p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {t('auctionSupport.reporterLabel')}: {complaint.reporter.fullName}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-[var(--text-primary)]">
                      {complaint.reason}
                    </p>
                    <p className="mt-2 tabular-nums text-[var(--text-muted)]">
                      {formatSessionTime(complaint.createdAt, t, locale)}
                    </p>
                    {complaint.evidenceUrls.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {complaint.evidenceUrls.map((url) => (
                          <li key={url}>
                            <a
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="break-all text-[var(--color-primary)] hover:underline"
                            >
                              {t('auctionSupport.viewEvidence')}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
