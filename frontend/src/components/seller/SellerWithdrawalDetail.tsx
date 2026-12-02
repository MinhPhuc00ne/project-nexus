import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { formatShortCode } from '../../i18n/formatters';
import Popup from '../Popup';
import type { SellerWithdrawal } from '@/features/wallet/types/seller-finance.types';
import { financeDate, financeMoney, getWithdrawalLabel } from './financeFormat';

export default function SellerWithdrawalDetail({
  item,
  onClose,
}: {
  item: SellerWithdrawal;
  onClose: () => void;
}): ReactElement {
  const { t } = useTranslation('seller');
  return (
    <Popup isOpen onClose={onClose} title={t('finance.withdrawalDetail.title')}>
      <dl className="divide-y divide-[var(--border-default)] text-sm tabular-nums">
        {[
          [t('finance.withdrawalDetail.requestId'), formatShortCode(item.id, 'WDR')],
          [t('finance.withdrawalDetail.amount'), financeMoney(item.amount)],
          [t('finance.withdrawalDetail.status'), getWithdrawalLabel(item.status)],
          [t('finance.withdrawalDetail.bank'), item.bankName],
          [t('finance.withdrawalDetail.accountNumber'), item.accountNumber],
          [t('finance.withdrawalDetail.accountHolder'), item.accountHolderName],
          [t('finance.withdrawalDetail.createdAt'), financeDate(item.createdAt)],
          [
            t('finance.withdrawalDetail.reviewedAt'),
            item.reviewedAt
              ? financeDate(item.reviewedAt)
              : t('finance.withdrawalDetail.notReviewed'),
          ],
          [t('finance.withdrawalDetail.reviewedBy'), item.reviewedBy?.fullName || '—'],
          [t('finance.withdrawalDetail.note'), item.adminNote || '—'],
          [t('finance.withdrawalDetail.rejectionReason'), item.rejectionReason || '—'],
        ].map(([label, value]) => (
          <div className="grid gap-1 py-3 sm:grid-cols-[140px_1fr]" key={label}>
            <dt className="text-[var(--text-muted)]">{label}</dt>
            <dd className="m-0 break-words font-medium text-[var(--text-primary)]">{value}</dd>
          </div>
        ))}
      </dl>
    </Popup>
  );
}
