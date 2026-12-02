import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../../i18n/config';
import { formatCurrency } from '../../../i18n/formatters';
import Popup from '../../Popup';
import { Checkbox } from '../../ui/checkbox';
import { Textarea } from '../../ui/textarea';
import { Button } from '../shared/AdminUI';
import {
  canConfirmAwardAction,
  type AdminAuctionAward,
  type AwardAction,
} from '@/features/admin/types/admin-auction-operations.types';

type Props = {
  award: AdminAuctionAward;
  action: AwardAction;
  pending: boolean;
  blocked: boolean;
  error: string;
  onClose: () => void;
  onConfirm: (note: string) => void;
};

export default function AuctionAwardActionDialog({
  award,
  action,
  pending,
  blocked,
  error,
  onClose,
  onConfirm,
}: Props) {
  const { t, i18n } = useTranslation('admin');
  const locale = getIntlLocale(i18n.language);
  const paymentDefault = action === 'payment-default';
  const eligible = canConfirmAwardAction(award, action);
  return (
    <Popup
      isOpen
      size="lg"
      title={
        paymentDefault
          ? t('auctions.awardDialog.titleDefault')
          : t('auctions.awardDialog.titleWithdraw')
      }
      onClose={() => {
        if (!pending) onClose();
      }}
      closeOnEsc={!pending}
      closeOnOverlay={!pending}
      showCloseButton={!pending}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (pending || blocked || !eligible) return;
          onConfirm(String(new FormData(event.currentTarget).get('note') ?? ''));
        }}
      >
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 text-sm text-[var(--text-primary)]">
          <p className="font-semibold">
            {award.auctionItem?.lotNumber
              ? `${t('auctions.common.lotPrefix', { number: award.auctionItem.lotNumber })} · `
              : ''}
            {award.auctionItem?.title ?? t('auctions.awardsPanel.fallbackItemTitle')}
          </p>
          <p className="mt-1 text-[var(--text-secondary)]">
            {t('auctions.awardDialog.buyer', { name: award.buyer?.fullName ?? '—' })}
          </p>
          <p className="mt-1 tabular-nums text-[var(--text-secondary)]">
            {t('auctions.awardDialog.deposit', {
              amount: formatCurrency(Number(award.depositAmount), i18n.language),
            })}
          </p>
          <p className="mt-1 tabular-nums text-[var(--text-secondary)]">
            {t('auctions.awardDialog.deadline', {
              time: new Date(award.expiresAt).toLocaleString(locale),
            })}
          </p>
        </div>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          {paymentDefault
            ? t('auctions.awardDialog.warningDefault')
            : t('auctions.awardDialog.warningWithdraw')}
        </p>
        <label className="block text-sm font-medium text-[var(--text-primary)]">
          {t('auctions.awardDialog.noteLabel')}
          <Textarea
            name="note"
            maxLength={1000}
            rows={3}
            disabled={pending}
            placeholder={t('auctions.awardDialog.notePlaceholder')}
            className="mt-2 font-normal"
          />
        </label>
        <Checkbox required disabled={pending} label={t('auctions.awardDialog.confirmCheckbox')} />
        {!eligible && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {t('auctions.awardDialog.ineligible')}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3 border-t border-[var(--border-default)] pt-4">
          <Button type="button" variant="secondary" disabled={pending} onClick={onClose}>
            {t('auctions.common.cancel')}
          </Button>
          <Button type="submit" variant="danger" disabled={pending || blocked || !eligible}>
            {pending
              ? t('auctions.reviewForm.processing')
              : paymentDefault
                ? t('auctions.awardDialog.titleDefault')
                : t('auctions.awardDialog.confirmWithdrawBtn')}
          </Button>
        </div>
      </form>
    </Popup>
  );
}
