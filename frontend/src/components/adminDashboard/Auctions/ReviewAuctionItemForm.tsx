import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../../i18n/formatters';
import { toUserErrorMessage, UserFacingError } from '../../../lib/apiErrors';
import type {
  AdminAuctionItem,
  ReviewAuctionItemInput,
} from '@/features/auction/services/auction.service';
import { Input } from '../../ui/input';
import { Textarea } from '../../ui/textarea';
import { Button } from '../shared/AdminUI';

export default function ReviewAuctionItemForm({
  item,
  busy,
  onReview,
}: {
  item: AdminAuctionItem;
  busy: boolean;
  onReview: (itemId: string, data: ReviewAuctionItemInput) => Promise<void>;
}) {
  const { t, i18n } = useTranslation('admin');
  const [rejecting, setRejecting] = useState(false);
  const [error, setError] = useState('');
  const money = (value: number | string) => formatCurrency(Number(value), i18n.language);

  async function submit(
    event: FormEvent<HTMLFormElement>,
    action: 'APPROVE' | 'REJECT',
  ): Promise<void> {
    event.preventDefault();
    if (busy) return;
    setError('');
    const values = new FormData(event.currentTarget);
    try {
      let payload: ReviewAuctionItemInput;
      if (action === 'REJECT') {
        const reason = String(values.get('reason') || '').trim();
        if (!reason) throw new UserFacingError(t('auctions.reviewForm.errRejectReason'));
        payload = { action, rejectionReason: reason };
      } else {
        const lot = String(values.get('lot') || '').trim();
        const lotNumber = lot ? Number(lot) : undefined;
        if (lotNumber !== undefined && (!Number.isSafeInteger(lotNumber) || lotNumber < 1))
          throw new UserFacingError(t('auctions.reviewForm.errLotNumber'));
        payload = lotNumber === undefined ? { action } : { action, lotNumber };
      }
      await onReview(item.id, payload);
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('auctions.reviewForm.errProcess')));
    }
  }

  return (
    <div className="mt-4 space-y-3 border-t border-[var(--border-default)] pt-4">
      <p className="text-xs font-semibold text-[var(--text-secondary)]">
        {t('auctions.reviewForm.sellerProposal')}
      </p>
      <dl className="grid gap-3 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-[var(--text-muted)]">{t('auctions.reviewForm.startingPrice')}</dt>
          <dd className="mt-1 font-medium tabular-nums text-[var(--text-primary)]">
            {money(item.proposedStartingPrice)}
          </dd>
        </div>
        <div>
          <dt className="text-[var(--text-muted)]">{t('auctions.reviewForm.reservePrice')}</dt>
          <dd className="mt-1 font-medium tabular-nums text-[var(--text-primary)]">
            {Number(item.proposedReservePrice) > 0
              ? money(item.proposedReservePrice!)
              : t('auctions.common.none')}
          </dd>
        </div>
        <div>
          <dt className="text-[var(--text-muted)]">{t('auctions.reviewForm.bidIncrement')}</dt>
          <dd className="mt-1 font-medium tabular-nums text-[var(--text-primary)]">
            {money(item.proposedBidIncrement)}
          </dd>
        </div>
        <div>
          <dt className="text-[var(--text-muted)]">{t('auctions.reviewForm.lotNumber')}</dt>
          <dd className="mt-1 font-medium tabular-nums text-[var(--text-primary)]">
            {item.lotNumber ?? t('auctions.reviewForm.autoAssign')}
          </dd>
        </div>
      </dl>
      <form onSubmit={(event) => void submit(event, 'APPROVE')}>
        <fieldset disabled={busy} className="space-y-3 disabled:opacity-60">
          <label className="block text-xs text-[var(--text-primary)]">
            {t('auctions.reviewForm.lotNumber')}
            <Input
              name="lot"
              type="number"
              min="1"
              step="1"
              defaultValue={item.lotNumber ?? ''}
              className="mt-1 tabular-nums"
            />
          </label>
          <div className="flex gap-3">
            <Button type="submit">
              {busy ? t('auctions.reviewForm.processing') : t('auctions.reviewForm.approve')}
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                setRejecting(!rejecting);
                setError('');
              }}
            >
              {t('auctions.reviewForm.reject')}
            </Button>
          </div>
        </fieldset>
      </form>
      {rejecting && (
        <form
          onSubmit={(event) => void submit(event, 'REJECT')}
          className="rounded-lg border border-rose-200 bg-rose-50 p-3 dark:border-rose-900/50 dark:bg-rose-950/40"
        >
          <fieldset disabled={busy} className="space-y-3 disabled:opacity-60">
            <label className="block text-xs text-[var(--text-primary)]">
              {t('auctions.reviewForm.rejectReasonLabel')}
              <Textarea autoFocus name="reason" required rows={3} className="mt-1" />
            </label>
            <div className="flex gap-3">
              <Button type="submit" variant="danger">
                {busy
                  ? t('auctions.reviewForm.processing')
                  : t('auctions.reviewForm.confirmReject')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setRejecting(false);
                  setError('');
                }}
              >
                {t('auctions.common.cancel')}
              </Button>
            </div>
          </fieldset>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
