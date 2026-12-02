import { useId, useState, type FormEvent } from 'react';
import { Landmark, ShieldCheck, WalletCards } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
  Textarea,
} from '@/components/ui';
import { formatCurrency } from '../../i18n/formatters';
import type { UserProfile } from '@/features/account/types/user.types';
import type { BuyerWithdrawalInput } from '@/features/wallet/services/wallet.service';

interface BuyerWithdrawalModalProps {
  balance: number;
  profile: UserProfile | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (input: BuyerWithdrawalInput) => void;
}

export default function BuyerWithdrawalModal({
  balance,
  profile,
  submitting,
  onClose,
  onSubmit,
}: BuyerWithdrawalModalProps) {
  const { t, i18n } = useTranslation('buyer');
  const baseId = useId();
  const hasSavedBankInfo = Boolean(
    profile?.bankName && profile.accountNumber && profile.accountHolderName,
  );
  const [useCustomBankInfo, setUseCustomBankInfo] = useState(false);
  const lockSavedBankFields = hasSavedBankInfo && !useCustomBankInfo;
  const [amount, setAmount] = useState('');
  const [bankName, setBankName] = useState(profile?.bankName ?? '');
  const [accountNumber, setAccountNumber] = useState(profile?.accountNumber ?? '');
  const [accountHolderName, setAccountHolderName] = useState(
    profile?.accountHolderName ?? profile?.fullName?.toUpperCase() ?? '',
  );
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const quickAmounts = [100000, 500000, 1000000];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const withdrawAmount = Number(amount);
    if (!Number.isSafeInteger(withdrawAmount) || withdrawAmount <= 0) {
      setFormError(t('walletPage.invalidWithdrawalAmount'));
      return;
    }
    if (withdrawAmount > balance) {
      setFormError(t('walletPage.insufficientWithdrawalBalance'));
      return;
    }
    if (!bankName.trim() || !accountNumber.trim() || !accountHolderName.trim()) {
      setFormError(t('walletPage.missingBankDetails'));
      return;
    }
    setFormError('');
    onSubmit({
      amount: withdrawAmount,
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      accountHolderName: accountHolderName.trim().toUpperCase(),
      ...(note.trim() ? { note: note.trim() } : {}),
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !submitting) onClose();
      }}
      size="md"
      closeOnEsc={!submitting}
      closeOnOverlay={!submitting}
      showCloseButton={!submitting}
    >
      <DialogHeader className="bg-[var(--bg-elevated)]/60">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
            <WalletCards size={19} aria-hidden="true" />
          </span>
          <div>
            <DialogTitle className="text-sm font-bold">
              {t('walletPage.withdrawalTitle')}
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-[11px] leading-5">
              {t('walletPage.withdrawalSubtitle')}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col overflow-hidden"
        aria-busy={submitting}
      >
        <div className="space-y-3.5 overflow-y-auto px-6 py-4">
          <div className="flex items-center justify-between rounded-xl border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 p-3.5">
            <div>
              <span className="text-[11px] font-medium text-[var(--color-primary)]">
                {t('walletPage.availableBalance')}
              </span>
              <strong className="mt-1 block text-lg leading-tight text-[var(--text-primary)] tabular-nums">
                {formatCurrency(balance, i18n.language)}
              </strong>
            </div>
            <span className="flex size-9 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--color-primary)]">
              <Landmark size={17} aria-hidden="true" />
            </span>
          </div>

          <FormField label={t('walletPage.withdrawalAmount')} htmlFor={`${baseId}-amount`} required>
            <Input
              id={`${baseId}-amount`}
              className="text-base font-semibold tabular-nums"
              type="number"
              min="1"
              max={balance}
              step="1"
              inputMode="numeric"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              disabled={submitting}
            />
          </FormField>

          <div className="flex flex-wrap gap-2">
            {quickAmounts.map((quickAmount) => (
              <button
                key={quickAmount}
                type="button"
                disabled={submitting || quickAmount > balance}
                onClick={() => setAmount(String(quickAmount))}
                className={`inline-flex min-h-11 items-center rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums transition sm:min-h-8 ${
                  amount === String(quickAmount)
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--bg-elevated)]'
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {formatCurrency(quickAmount, i18n.language)}
              </button>
            ))}
            {balance > 0 && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setAmount(String(balance))}
                className={`inline-flex min-h-11 items-center rounded-full border px-3 py-1.5 text-[11px] font-semibold transition sm:min-h-8 ${
                  amount === String(balance)
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {t('walletPage.withdrawAll')}
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t('walletPage.bankName')} htmlFor={`${baseId}-bank-name`} required>
              <Input
                id={`${baseId}-bank-name`}
                maxLength={120}
                required
                value={bankName}
                onChange={(event) => setBankName(event.target.value)}
                disabled={submitting || lockSavedBankFields}
              />
            </FormField>
            <FormField
              label={t('walletPage.accountNumber')}
              htmlFor={`${baseId}-account-number`}
              required
            >
              <Input
                id={`${baseId}-account-number`}
                maxLength={50}
                inputMode="numeric"
                required
                value={accountNumber}
                onChange={(event) => setAccountNumber(event.target.value)}
                disabled={submitting || lockSavedBankFields}
                className="font-mono tabular-nums"
              />
            </FormField>
          </div>

          <FormField
            label={t('walletPage.accountHolderName')}
            htmlFor={`${baseId}-account-holder`}
            required
          >
            <Input
              id={`${baseId}-account-holder`}
              className="uppercase"
              maxLength={150}
              required
              value={accountHolderName}
              onChange={(event) => setAccountHolderName(event.target.value)}
              disabled={submitting || lockSavedBankFields}
            />
          </FormField>

          {hasSavedBankInfo ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
              <span>{t('walletPage.savedBankInfoNotice')}</span>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  if (useCustomBankInfo) {
                    setBankName(profile?.bankName ?? '');
                    setAccountNumber(profile?.accountNumber ?? '');
                    setAccountHolderName(
                      profile?.accountHolderName ?? profile?.fullName?.toUpperCase() ?? '',
                    );
                    setUseCustomBankInfo(false);
                  } else {
                    setUseCustomBankInfo(true);
                  }
                }}
                className="inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)] hover:underline disabled:opacity-50 sm:min-h-0"
              >
                {useCustomBankInfo
                  ? t('walletPage.useSavedBankAccount')
                  : t('walletPage.useCustomBankAccount')}
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-[var(--text-secondary)]">
              {t('walletPage.bankInfoSaveNotice')}
            </p>
          )}

          <FormField label={t('walletPage.withdrawalNote')} htmlFor={`${baseId}-note`}>
            <Textarea
              id={`${baseId}-note`}
              rows={2}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              disabled={submitting}
            />
          </FormField>

          <p className="flex gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 text-[11px] leading-5 text-[var(--text-secondary)]">
            <ShieldCheck
              size={15}
              className="mt-0.5 shrink-0 text-[var(--color-primary)]"
              aria-hidden="true"
            />
            <span>{t('walletPage.withdrawalHoldNotice')}</span>
          </p>

          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-[var(--color-danger)]/35 bg-red-500/12 p-3 text-xs text-red-700 dark:text-red-300"
            >
              {formError}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            {t('walletPage.cancel')}
          </Button>
          <Button type="submit" loading={submitting} disabled={submitting || balance <= 0}>
            {submitting ? t('walletPage.submittingWithdrawal') : t('walletPage.submitWithdrawal')}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
