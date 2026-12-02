import { ArrowLeft, Scale, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '../../routes/paths';
import LegalDocumentView, { type LegalDocType } from './LegalDocumentView';

export interface LegalPageShellProps {
  docType: LegalDocType;
}

/**
 * Standalone guest page shell for Terms of Use & Platform Rules and Privacy Policy.
 */
export default function LegalPageShell({ docType }: LegalPageShellProps) {
  const { t } = useTranslation('guest');
  const otherType: LegalDocType = docType === 'terms' ? 'privacy' : 'terms';
  const otherRoute = otherType === 'terms' ? ROUTES.TERMS : ROUTES.PRIVACY;
  const OtherIcon = otherType === 'terms' ? Scale : ShieldCheck;
  const switchLabel =
    otherType === 'terms'
      ? t('legalDocs.shared.switchToTerms')
      : t('legalDocs.shared.switchToPrivacy');

  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] px-4 py-8 text-[var(--text-primary)] sm:px-8 sm:py-10">
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
            <Link
              to={ROUTES.HOME}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t('legalDocs.shared.backToHome')}
            </Link>
            <Link
              to={ROUTES.REGISTER}
              className="inline-flex min-h-11 items-center rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-3 py-1.5 text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9"
            >
              {t('legalDocs.shared.backToRegister')}
            </Link>
          </div>

          <Link
            to={otherRoute}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--color-primary)]/50 hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9"
          >
            <OtherIcon className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            {switchLabel}
          </Link>
        </div>

        <LegalDocumentView docType={docType} />
      </div>
    </main>
  );
}
