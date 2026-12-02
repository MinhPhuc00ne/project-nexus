import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../../i18n/config';
import {
  listAdminAuctionComplaintsApi,
  resolveAdminAuctionComplaintApi,
} from '@/features/auction/services/auction.service';
import {
  AUCTION_COMPLAINT_STATES,
  type AuctionComplaintState,
} from '@/features/admin/types/admin-auction-operations.types';
import { Select } from '../../ui/select';
import { Textarea } from '../../ui/textarea';
import { Badge, Button, EmptyState, Panel } from '../shared/AdminUI';
import { useAuctionOperationResource } from './useAuctionOperationResource';

export default function AuctionComplaintsPanel({
  auctionId,
  refreshKey,
  realtimeConnected,
}: {
  auctionId: string;
  refreshKey: number;
  realtimeConnected: boolean;
}) {
  const { t, i18n } = useTranslation('admin');
  const locale = getIntlLocale(i18n.language);
  const [status, setStatus] = useState<AuctionComplaintState | ''>('');
  const [selection, setSelection] = useState<{
    id: string;
    decision: 'ACCEPTED' | 'REJECTED';
  } | null>(null);
  const load = useCallback(
    () => listAdminAuctionComplaintsApi(auctionId, status),
    [auctionId, status],
  );
  const resource = useAuctionOperationResource(load, refreshKey, realtimeConnected);
  return (
    <Panel
      title={t('auctions.complaintsPanel.title')}
      subtitle={t('auctions.complaintsPanel.subtitle')}
      action={
        <Button
          variant="secondary"
          disabled={resource.loading || resource.pending}
          onClick={resource.refresh}
        >
          {t('auctions.common.refresh')}
        </Button>
      }
    >
      <Select
        aria-label={t('auctions.complaintsPanel.filterAria')}
        value={status}
        disabled={resource.pending}
        onChange={(event) => {
          setStatus(event.target.value as AuctionComplaintState | '');
          setSelection(null);
        }}
        containerClassName="mb-4 w-auto min-w-44"
        className="text-xs"
      >
        <option value="">{t('auctions.complaintsPanel.allStatuses')}</option>
        {AUCTION_COMPLAINT_STATES.map((value) => (
          <option key={value} value={value}>
            {t(`auctions.complaintStates.${value}`)}
          </option>
        ))}
      </Select>
      {resource.loading && (
        <p role="status" className="mb-3 text-sm text-[var(--text-muted)]">
          {t('auctions.complaintsPanel.loading')}
        </p>
      )}
      {(resource.error || resource.actionError) && (
        <p
          role="alert"
          className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {resource.error || resource.actionError}
        </p>
      )}
      {resource.notice && (
        <p role="status" className="mb-3 text-sm text-emerald-700 dark:text-emerald-300">
          {resource.notice}
        </p>
      )}
      {!resource.loading && !resource.error && !resource.rows.length && (
        <EmptyState text={t('auctions.complaintsPanel.empty')} />
      )}
      <div className="space-y-4">
        {resource.rows.map((complaint) => (
          <article
            key={complaint.id}
            className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <h3 className="font-semibold text-[var(--text-primary)]">
                  {complaint.reporter.fullName}
                </h3>
                <p className="text-xs tabular-nums text-[var(--text-muted)]">
                  {complaint.reporter.email} ·{' '}
                  {new Date(complaint.createdAt).toLocaleString(locale)}
                </p>
              </div>
              <Badge
                tone={
                  complaint.status === 'OPEN'
                    ? 'amber'
                    : complaint.status === 'ACCEPTED'
                      ? 'green'
                      : 'red'
                }
              >
                {t(`auctions.complaintStates.${complaint.status}`)}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {complaint.auctionItem
                ? `${t('auctions.common.lotPrefix', { number: complaint.auctionItem.lotNumber ?? '—' })} · ${complaint.auctionItem.title}`
                : t('auctions.complaintsPanel.generalComplaint')}
            </p>
            <p className="whitespace-pre-wrap break-words text-sm text-[var(--text-primary)]">
              {complaint.reason}
            </p>
            {!!complaint.evidenceUrls.length && (
              <div className="flex flex-wrap gap-3">
                {complaint.evidenceUrls.map(
                  (url, index) =>
                    /^https?:\/\//i.test(url) && (
                      <a
                        key={`${url}-${index}`}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center text-xs text-[var(--color-primary)] underline sm:min-h-8"
                      >
                        {t('auctions.complaintsPanel.evidence', { index: index + 1 })}
                      </a>
                    ),
                )}
              </div>
            )}
            {complaint.adminNote && (
              <p className="rounded-lg bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-secondary)]">
                {t('auctions.complaintsPanel.adminNote', { note: complaint.adminNote })}
              </p>
            )}
            {complaint.handledBy && (
              <p className="text-xs tabular-nums text-[var(--text-muted)]">
                {t('auctions.complaintsPanel.handledBy', { name: complaint.handledBy.fullName })}
                {complaint.handledAt
                  ? ` · ${new Date(complaint.handledAt).toLocaleString(locale)}`
                  : ''}
              </p>
            )}
            {complaint.status === 'OPEN' && (
              <div className="flex gap-2">
                <Button
                  disabled={resource.pending || resource.loading || !!resource.error}
                  onClick={() => setSelection({ id: complaint.id, decision: 'ACCEPTED' })}
                >
                  {t('auctions.complaintsPanel.acceptBtn')}
                </Button>
                <Button
                  variant="danger"
                  disabled={resource.pending || resource.loading || !!resource.error}
                  onClick={() => setSelection({ id: complaint.id, decision: 'REJECTED' })}
                >
                  {t('auctions.complaintsPanel.rejectBtn')}
                </Button>
              </div>
            )}
            {complaint.status === 'OPEN' && selection?.id === complaint.id && (
              <form
                className="space-y-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (resource.loading || resource.error) return;
                  const note = String(new FormData(event.currentTarget).get('adminNote') ?? '');
                  void resource
                    .run(() =>
                      resolveAdminAuctionComplaintApi(complaint.id, selection.decision, note),
                    )
                    .then((success) => {
                      if (success) setSelection(null);
                    });
                }}
              >
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {selection.decision === 'ACCEPTED'
                    ? t('auctions.complaintsPanel.confirmAccept')
                    : t('auctions.complaintsPanel.confirmReject')}
                </p>
                <label className="block text-xs text-[var(--text-primary)]">
                  {t('auctions.complaintsPanel.noteLabel')}
                  <Textarea
                    name="adminNote"
                    rows={3}
                    maxLength={1000}
                    disabled={resource.pending}
                    className="mt-1"
                  />
                </label>
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={resource.pending || resource.loading || !!resource.error}
                  >
                    {resource.pending
                      ? t('auctions.reviewForm.processing')
                      : t('auctions.complaintsPanel.confirmBtn')}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={resource.pending}
                    onClick={() => setSelection(null)}
                  >
                    {t('auctions.common.cancel')}
                  </Button>
                </div>
              </form>
            )}
          </article>
        ))}
      </div>
    </Panel>
  );
}
