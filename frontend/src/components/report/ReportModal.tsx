import React, { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CheckCircle2, Flag, Upload, X } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Radio,
  Textarea,
} from '@/components/ui';
import { toUserErrorMessage } from '@/lib/apiErrors';
import { formatShortCode } from '@/lib/formatters';
import {
  PRODUCT_REPORT_REASONS,
  SHOP_REPORT_REASONS,
  submitReportApi,
  uploadReportEvidence,
  type ReportTargetType,
} from '@/features/reviews/services/reports.service';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string;
  targetName: string;
  onReported?: (message: string) => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetName,
  onReported,
}) => {
  const { t } = useTranslation('common');
  const baseId = useId();
  const rawReasons = targetType === 'PRODUCT' ? PRODUCT_REPORT_REASONS : SHOP_REPORT_REASONS;
  const reasonsKey = targetType === 'PRODUCT' ? 'productReasons' : 'shopReasons';
  const reasons = rawReasons.map((fallback, idx) =>
    t(`reportModal.${reasonsKey}.${idx}`, { defaultValue: fallback }),
  );
  const [selectedReasonIdx, setSelectedReasonIdx] = useState(0);
  const selectedReason = reasons[selectedReasonIdx] ?? reasons[0];
  const [description, setDescription] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState('');
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const isProduct = targetType === 'PRODUCT';
  const titleLabel = isProduct ? t('reportModal.titleProduct') : t('reportModal.titleShop');
  const targetNoun = isProduct ? t('reportModal.productNoun') : t('reportModal.shopNoun');

  const handleResetAndClose = () => {
    if (submitting) return;
    setSubmittedCode(null);
    setError('');
    setDescription('');
    setEvidenceFiles([]);
    setSelectedReasonIdx(0);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submittingRef.current) return;
    setError('');
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const evidenceUrls = await Promise.all(evidenceFiles.map(uploadReportEvidence));
      const result = await submitReportApi({
        targetType,
        targetId,
        targetName,
        reason: selectedReason,
        description: description.trim(),
        evidenceUrls,
      });
      const shortReportCode = result.id ? formatShortCode(result.id, 'RPT').replace(/^#/, '') : '';
      setSubmittedCode(shortReportCode || t('reportModal.receivedFallback'));
      if (onReported) {
        onReported(
          t('reportModal.reportedToast', {
            targetType: targetNoun,
            name: targetName,
            id: shortReportCode,
          }),
        );
      }
    } catch (err: unknown) {
      setError(toUserErrorMessage(err, t('reportModal.submitFailed')));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleResetAndClose();
      }}
      size="md"
      closeOnEsc={!submitting}
      closeOnOverlay={!submitting}
      showCloseButton={!submitting}
      closeLabel={t('reportModal.close')}
    >
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base">
          <Flag className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
          <span>{titleLabel}</span>
        </DialogTitle>
      </DialogHeader>

      {submittedCode ? (
        <>
          <div className="space-y-4 px-6 py-5">
            <div className="flex items-start gap-3 rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-4">
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0 text-[var(--color-primary)]"
                aria-hidden="true"
              />
              <div className="space-y-1 text-xs text-[var(--text-secondary)]">
                <p className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                  {t('reportModal.successTitle', { code: submittedCode })}
                </p>
                <p>{t('reportModal.successDesc', { targetType: targetNoun, name: targetName })}</p>
                <p className="text-[var(--text-muted)]">{t('reportModal.successEta')}</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" onClick={handleResetAndClose}>
              {t('reportModal.close')}
            </Button>
          </DialogFooter>
        </>
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col overflow-hidden"
          aria-busy={submitting}
        >
          <div className="space-y-4 overflow-y-auto px-6 py-4">
            <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
              <span className="text-[var(--text-secondary)]">
                {isProduct ? t('reportModal.targetProductLabel') : t('reportModal.targetShopLabel')}
              </span>{' '}
              <strong className="text-[var(--text-primary)]">{targetName}</strong>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-[var(--color-danger)]/35 bg-red-500/12 p-3 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <fieldset className="space-y-2">
              <legend className="mb-1 text-xs font-semibold text-[var(--text-primary)]">
                {t('reportModal.reasonLabel')}{' '}
                <span aria-hidden="true" className="text-[var(--color-danger)]">
                  *
                </span>
              </legend>
              <div className="space-y-1.5">
                {reasons.map((r, idx) => (
                  <div
                    key={r}
                    className={`rounded-lg border px-2.5 transition ${
                      selectedReasonIdx === idx
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10'
                        : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <Radio
                      name="report-reason"
                      value={r}
                      checked={selectedReasonIdx === idx}
                      disabled={submitting}
                      onChange={() => setSelectedReasonIdx(idx)}
                      label={<span className="text-xs">{r}</span>}
                    />
                  </div>
                ))}
              </div>
            </fieldset>

            <FormField label={t('reportModal.detailsLabel')} htmlFor={`${baseId}-details`} required>
              <Textarea
                id={`${baseId}-details`}
                required
                rows={3}
                maxLength={1000}
                disabled={submitting}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('reportModal.detailsPlaceholder')}
                className="text-xs"
              />
            </FormField>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-[var(--text-primary)]">
                {t('reportModal.evidenceLabel')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-[var(--color-primary)]/50 bg-[var(--color-primary)]/10 px-3 py-1.5 text-xs font-medium text-[var(--color-primary)] transition hover:bg-[var(--color-primary)]/15 sm:min-h-9">
                  <Upload className="size-3.5" aria-hidden="true" />
                  <span>{t('reportModal.uploadEvidence')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={submitting}
                    className="sr-only"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      setEvidenceFiles((prev) => [...prev, ...files].slice(0, 3));
                    }}
                  />
                </label>
                {evidenceFiles.map((file, idx) => (
                  <span
                    key={`${file.name}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                  >
                    <span className="max-w-[130px] truncate">{file.name}</span>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setEvidenceFiles((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={t('actions.delete')}
                      className="inline-flex min-h-8 min-w-8 items-center justify-center rounded text-[var(--text-muted)] transition hover:text-[var(--color-danger)] sm:min-h-5 sm:min-w-5"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetAndClose}
              disabled={submitting}
            >
              {t('reportModal.cancel')}
            </Button>
            <Button type="submit" loading={submitting} disabled={submitting}>
              {submitting ? t('reportModal.submitting') : t('reportModal.submit')}
            </Button>
          </DialogFooter>
        </form>
      )}
    </Dialog>
  );
};

export default ReportModal;
