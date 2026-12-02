import { useId, useRef, useState, type FormEvent } from 'react';
import { Landmark, Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
} from '@/components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { updateSellerBankAccount } from '@/features/account/services/profile';
import type { UserProfile } from '@/features/account/types/user.types';
import { useToast } from '../ToastNotification';

interface BankFormState {
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
}

/**
 * Displays the Buyer's saved payout bank account and allows linking or updating it.
 */
export default function BuyerLinkedBankCard({ profile }: { profile: UserProfile | null }) {
  const { t } = useTranslation('buyer');
  const { refreshProfile, setProfile } = useAuth();
  const toast = useToast();
  const baseId = useId();
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<BankFormState>({
    bankName: profile?.bankName ?? '',
    accountNumber: profile?.accountNumber ?? '',
    accountHolderName: profile?.accountHolderName ?? '',
  });

  if (!profile) return null;

  const hasLinkedBank = Boolean(
    profile.bankName && profile.accountNumber && profile.accountHolderName,
  );

  const openModal = () => {
    setForm({
      bankName: profile.bankName ?? '',
      accountNumber: profile.accountNumber ?? '',
      accountHolderName: profile.accountHolderName ?? '',
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || submittingRef.current) return;

    const bankName = form.bankName.trim();
    const accountNumber = form.accountNumber.replace(/[\s-]+/g, '').trim();
    const accountHolderName = form.accountHolderName.trim().toUpperCase();

    if (!bankName || !accountNumber || !accountHolderName) {
      setError(t('walletPage.linkedBank.missingFieldsErr'));
      return;
    }
    if (!/^[A-Za-z0-9]{4,50}$/.test(accountNumber)) {
      setError(t('walletPage.linkedBank.invalidAccountNumberErr'));
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      await updateSellerBankAccount({ bankName, accountNumber, accountHolderName });
      setProfile((current) =>
        current?.id === profile.id
          ? { ...current, bankName, accountNumber, accountHolderName }
          : current,
      );
      await refreshProfile();
      toast.success(t('walletPage.linkedBank.saveSuccess'));
      setModalOpen(false);
    } catch (cause) {
      const msg = toUserErrorMessage(cause, t('walletPage.linkedBank.saveError'));
      setError(msg);
      toast.error(msg);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
            <Landmark size={17} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              {t('walletPage.linkedBank.title')}
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {t('walletPage.linkedBank.subtitle')}
            </p>
          </div>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={openModal}>
          <Pencil size={13} aria-hidden="true" />
          <span>
            {hasLinkedBank
              ? t('walletPage.linkedBank.editBtn')
              : t('walletPage.linkedBank.linkBtn')}
          </span>
        </Button>
      </div>

      {hasLinkedBank ? (
        <div className="mt-4 grid gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/70 p-3.5 text-xs sm:grid-cols-3">
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">{t('walletPage.bankName')}</p>
            <p className="mt-0.5 font-semibold text-[var(--text-primary)]">{profile.bankName}</p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">{t('walletPage.accountNumber')}</p>
            <p className="mt-0.5 font-mono font-semibold text-[var(--text-primary)] tabular-nums">
              {profile.accountNumber}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">
              {t('walletPage.accountHolderName')}
            </p>
            <p className="mt-0.5 font-semibold text-[var(--text-primary)]">
              {profile.accountHolderName}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-xs text-[var(--text-secondary)]">
          {t('walletPage.linkedBank.emptyDesc')}
        </p>
      )}

      <Dialog
        open={modalOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !submitting) setModalOpen(false);
        }}
        size="md"
        closeOnEsc={!submitting}
        closeOnOverlay={!submitting}
        showCloseButton={!submitting}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Landmark className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>
              {hasLinkedBank
                ? t('walletPage.linkedBank.editTitle')
                : t('walletPage.linkedBank.linkTitle')}
            </span>
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col overflow-hidden"
          aria-busy={submitting}
        >
          <div className="space-y-4 overflow-y-auto px-6 py-4">
            <FormField label={t('walletPage.bankName')} htmlFor={`${baseId}-bank-name`} required>
              <Input
                id={`${baseId}-bank-name`}
                type="text"
                required
                maxLength={120}
                disabled={submitting}
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                placeholder={t('walletPage.linkedBank.bankPlaceholder')}
              />
            </FormField>

            <FormField
              label={t('walletPage.accountNumber')}
              htmlFor={`${baseId}-account-number`}
              required
            >
              <Input
                id={`${baseId}-account-number`}
                type="text"
                required
                maxLength={50}
                disabled={submitting}
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                placeholder={t('walletPage.linkedBank.accountNumberPlaceholder')}
                className="font-mono tabular-nums"
              />
            </FormField>

            <FormField
              label={t('walletPage.accountHolderName')}
              htmlFor={`${baseId}-account-holder`}
              required
            >
              <Input
                id={`${baseId}-account-holder`}
                type="text"
                required
                maxLength={150}
                disabled={submitting}
                value={form.accountHolderName}
                onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
                placeholder={t('walletPage.linkedBank.accountHolderPlaceholder')}
                className="uppercase"
              />
            </FormField>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[var(--color-danger)]/35 bg-red-500/12 p-2.5 text-xs text-red-700 dark:text-red-300"
              >
                {error}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => setModalOpen(false)}
            >
              {t('walletPage.linkedBank.cancel')}
            </Button>
            <Button type="submit" loading={submitting} disabled={submitting}>
              {submitting ? t('walletPage.linkedBank.saving') : t('walletPage.linkedBank.save')}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </Card>
  );
}
