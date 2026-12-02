import { Check, ExternalLink, Scale, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import LegalDocumentView, { type LegalDocType } from '../legal/LegalDocumentView';
import { ROUTES } from '../../routes/paths';

export interface RegisterLegalModalProps {
  activeTab: LegalDocType | null;
  onTabChange: (tab: LegalDocType) => void;
  onClose: () => void;
  onAgree: () => void;
}

/**
 * In-place legal document dialog opened from the registration agreement checkbox.
 * Allows switching between Terms and Privacy without navigating away or losing form inputs.
 */
export default function RegisterLegalModal({
  activeTab,
  onTabChange,
  onClose,
  onAgree,
}: RegisterLegalModalProps) {
  const { t } = useTranslation('auth');
  const currentTab: LegalDocType = activeTab ?? 'terms';
  const fullPagePath = currentTab === 'terms' ? ROUTES.TERMS : ROUTES.PRIVACY;

  return (
    <Dialog
      open={activeTab !== null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      size="xl"
      closeLabel={t('registerForm.legalClose')}
    >
      <DialogHeader>
        <DialogTitle>{t('registerForm.legalModalTitle')}</DialogTitle>
        <DialogDescription>{t('registerForm.legalModalSubtitle')}</DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label={t('registerForm.legalModalTitle')}
            className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-1.5 sm:grid-cols-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={currentTab === 'terms'}
              onClick={() => onTabChange('terms')}
              className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9 ${
                currentTab === 'terms'
                  ? 'bg-[var(--bg-surface)] text-[var(--color-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('registerForm.legalTabTerms')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={currentTab === 'privacy'}
              onClick={() => onTabChange('privacy')}
              className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9 ${
                currentTab === 'privacy'
                  ? 'bg-[var(--bg-surface)] text-[var(--color-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('registerForm.legalTabPrivacy')}</span>
            </button>
          </div>

          <LegalDocumentView docType={currentTab} compact />
        </div>
      </div>

      <DialogFooter className="justify-between">
        <a
          href={fullPagePath}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--color-primary)] sm:min-h-0"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          {t('registerForm.legalOpenFullPage')}
        </a>

        <div className="ml-auto flex items-center gap-2.5">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {t('registerForm.legalClose')}
          </Button>
          <Button type="button" size="sm" onClick={onAgree}>
            <Check className="h-4 w-4" aria-hidden="true" />
            {t('registerForm.legalAgreeAndClose')}
          </Button>
        </div>
      </DialogFooter>
    </Dialog>
  );
}
