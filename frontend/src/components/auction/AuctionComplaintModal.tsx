import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Send } from 'lucide-react';
import { createAuctionComplaintApi } from '@/features/auction/services/auction.service';
import { useToast } from '../ToastNotification/useToast';
import { toUserErrorMessage } from '@/lib/apiErrors';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Textarea,
} from '../ui';
import { ConfirmDialog } from '../common/ConfirmDialog';

/**
 * Props for the buyer auction complaint modal.
 */
interface AuctionComplaintModalProps {
  auctionId: string;
  auctionItemId?: string | null;
  lotTitle?: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

/**
 * Modal enabling a buyer to submit an auction or lot complaint to platform administrators.
 *
 * @param props - Component props specifying target auction, lot context, and modal callbacks.
 * @returns Rendered complaint modal or null when closed.
 */
export default function AuctionComplaintModal({
  auctionId,
  auctionItemId,
  lotTitle,
  isOpen,
  onClose,
  onSuccess,
}: AuctionComplaintModalProps): React.ReactElement | null {
  const { t } = useTranslation('auction');
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setReason('');
      setErrorMsg(null);
      setShowConfirm(false);
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRequestSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (submittingRef.current || submitting) {
      return;
    }
    if (!reason.trim()) {
      setErrorMsg(t('complaintModal.reasonRequired'));
      return;
    }
    setErrorMsg(null);
    setShowConfirm(true);
  };

  const executeComplaintSubmission = async (): Promise<void> => {
    if (submittingRef.current || submitting) {
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await createAuctionComplaintApi(auctionId, {
        auctionItemId: auctionItemId || undefined,
        reason: reason.trim(),
      });
      toast.success(t('complaintModal.submitSuccess'));
      setReason('');
      setShowConfirm(false);
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(toUserErrorMessage(err, t('complaintModal.submitError')));
      setShowConfirm(false);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !submitting && !showConfirm) {
            onClose();
          }
        }}
        size="md"
        closeOnEsc={!submitting && !showConfirm}
        closeOnOverlay={!submitting && !showConfirm}
        showCloseButton={!submitting}
        closeLabel={t('complaintModal.cancel')}
      >
        <DialogHeader className="bg-[var(--bg-elevated)]/60">
          <div className="flex items-center gap-2.5">
            <span
              className="p-2 rounded-xl bg-[var(--color-danger)] text-white shadow-xs shrink-0"
              aria-hidden="true"
            >
              <AlertCircle size={16} />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-base">{t('complaintModal.title')}</DialogTitle>
              <DialogDescription className="text-xs">
                {t('complaintModal.subtitle')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleRequestSubmit}
          noValidate
          className="flex flex-col flex-1 overflow-hidden"
        >
          <div className="p-5 space-y-4 overflow-y-auto">
            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-500/12 border border-[var(--color-danger)]/40 text-red-700 dark:text-red-300 text-xs"
              >
                {errorMsg}
              </div>
            )}

            {lotTitle && (
              <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs">
                <span className="text-[var(--text-secondary)] font-medium">
                  {t('complaintModal.relatedLot')}
                </span>{' '}
                <strong className="text-[var(--text-primary)]">{lotTitle}</strong>
              </div>
            )}

            <FormField
              label={t('complaintModal.reasonLabel')}
              required
              helperText={
                <span className="block text-right tabular-nums">
                  {t('complaintModal.charCount', { count: reason.length })}
                </span>
              }
            >
              <Textarea
                rows={4}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={t('complaintModal.reasonPlaceholder')}
                error={Boolean(errorMsg && !reason.trim())}
                className="resize-none text-xs"
                maxLength={2000}
              />
            </FormField>
          </div>

          <DialogFooter className="bg-[var(--bg-elevated)]/60">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              {t('complaintModal.cancel')}
            </Button>
            <Button type="submit" variant="destructive" loading={submitting}>
              {!submitting && <Send size={13} aria-hidden="true" />}
              <span>
                {submitting ? t('complaintModal.submitting') : t('complaintModal.submit')}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <ConfirmDialog
        open={showConfirm}
        onOpenChange={(nextOpen) => {
          if (!submitting) {
            setShowConfirm(nextOpen);
          }
        }}
        title={t('complaintModal.confirmTitle')}
        description={t('complaintModal.confirmDesc')}
        confirmLabel={t('complaintModal.confirmButton')}
        cancelLabel={t('complaintModal.cancel')}
        variant="destructive"
        loading={submitting}
        onConfirm={executeComplaintSubmission}
      />
    </>
  );
}
