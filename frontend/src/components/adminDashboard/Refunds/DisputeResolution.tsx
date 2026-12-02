import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveAdminDispute } from '@/features/admin/services/admin';
import { toUserErrorMessage } from '../../../lib/apiErrors';
import { formatShortCode } from '../../../lib/formatters';
import { Textarea } from '../../ui/textarea';
import { Button } from '../shared/AdminUI';

export default function DisputeResolution({
  orderId,
  decision,
  onDecisionChange,
  onResolved,
  onBusyChange,
}: {
  orderId: string;
  decision: 'BUYER' | 'SELLER' | null;
  onDecisionChange: (decision: 'BUYER' | 'SELLER' | null) => void;
  onResolved: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const { t } = useTranslation('admin');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const validReason = reason.trim().length >= 5;

  async function submit() {
    if (submitting.current || !decision || !validReason) return;
    submitting.current = true;
    setSaving(true);
    onBusyChange(true);
    setError('');
    try {
      await resolveAdminDispute(orderId, decision, reason.trim());
      onResolved();
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('refunds.resolution.resolveErr')));
    } finally {
      submitting.current = false;
      setSaving(false);
      onBusyChange(false);
    }
  }

  const choose = (value: 'BUYER' | 'SELLER' | null) => {
    setError('');
    onDecisionChange(value);
  };

  if (decision)
    return (
      <div className="space-y-4">
        <p className="text-sm text-[var(--text-primary)]">
          {t('refunds.resolution.confirmPrefix')}
          <strong>
            {decision === 'BUYER'
              ? t('refunds.resolution.confirmApproveVerb')
              : t('refunds.resolution.confirmRejectVerb')}
          </strong>
          {t('refunds.resolution.confirmSuffix')}
          <strong className="break-all tabular-nums">{formatShortCode(orderId, 'ORD')}</strong>?
        </p>
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 text-sm">
          <p className="mb-1 font-semibold text-[var(--text-primary)]">
            {t('refunds.resolution.reasonTitle')}
          </p>
          <p className="whitespace-pre-wrap break-words text-[var(--text-secondary)]">
            {reason.trim()}
          </p>
        </div>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          {decision === 'BUYER'
            ? t('refunds.resolution.buyerFavorHint')
            : t('refunds.resolution.sellerFavorHint')}
        </p>
        {error && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" disabled={saving} onClick={() => choose(null)}>
            {t('refunds.resolution.backBtn')}
          </Button>
          <Button
            type="button"
            variant={decision === 'SELLER' ? 'danger' : 'primary'}
            disabled={saving}
            onClick={() => void submit()}
          >
            {saving
              ? t('refunds.resolution.processing')
              : decision === 'BUYER'
                ? t('refunds.resolution.confirmApproveBtn')
                : t('refunds.resolution.confirmRejectBtn')}
          </Button>
        </div>
      </div>
    );

  return (
    <div className="space-y-3 border-t border-[var(--border-default)] pt-4">
      <label className="block text-sm text-[var(--text-primary)]">
        {t('refunds.resolution.reasonLabel')}
        <Textarea
          required
          minLength={5}
          maxLength={2000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="mt-1 min-h-24"
        />
      </label>
      <p className="text-xs text-[var(--text-muted)]">{t('refunds.resolution.reasonHint')}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!validReason} onClick={() => choose('BUYER')}>
          {t('refunds.resolution.approveRefundBtn')}
        </Button>
        <Button
          type="button"
          variant="danger"
          disabled={!validReason}
          onClick={() => choose('SELLER')}
        >
          {t('refunds.resolution.dismissBtn')}
        </Button>
      </div>
    </div>
  );
}
