import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, MessageSquare, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '../../routes/paths';

export default function ContactPage() {
  const { t } = useTranslation('guest');

  return (
    <main className="min-h-[70vh] bg-[var(--bg-canvas)] px-4 py-10 text-[var(--text-primary)] sm:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <Card className="p-6 sm:p-8">
          <div className="space-y-4">
            <Badge variant="primary" size="md">
              {t('staticPages.contactBadge')}
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t('staticPages.contactTitle')}
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {t('staticPages.contactDesc')}
            </p>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
                <Phone size={20} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <CardTitle className="text-base">{t('staticPages.contactHotlineTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <CardDescription className="leading-relaxed">
                {t('staticPages.contactHotlineDesc')}
              </CardDescription>
              <a
                href="tel:19008822"
                className="inline-flex min-h-11 items-center text-sm font-bold tabular-nums text-[var(--color-primary)] hover:underline sm:min-h-0"
              >
                1900 8822
              </a>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="space-y-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/12 text-[var(--color-success)]">
                <Mail size={20} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <CardTitle className="text-base">{t('staticPages.contactEmailTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <CardDescription className="leading-relaxed">
                {t('staticPages.contactEmailDesc')}
              </CardDescription>
              <div className="flex flex-col gap-1">
                <a
                  href="mailto:support@nexus.vn"
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-primary)] hover:underline sm:min-h-0"
                >
                  support@nexus.vn
                </a>
                <a
                  href="mailto:legal@nexus.vn"
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-primary)] hover:underline sm:min-h-0"
                >
                  legal@nexus.vn
                </a>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="space-y-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/12 text-[var(--color-warning)]">
                <MessageSquare size={20} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <CardTitle className="text-base">{t('staticPages.contactHoursTitle')}</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="leading-relaxed">
                {t('staticPages.contactHoursDesc')}
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('staticPages.contactQuickLinksTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Link
              to={ROUTES.TERMS}
              className="inline-flex h-8 min-h-11 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8"
            >
              {t('legalDocs.shared.switchToTerms')}
            </Link>
            <Link
              to={ROUTES.PRIVACY}
              className="inline-flex h-8 min-h-11 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8"
            >
              {t('legalDocs.shared.switchToPrivacy')}
            </Link>
            <Link
              to={ROUTES.HOME}
              className="inline-flex h-8 min-h-11 items-center justify-center rounded-md px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8"
            >
              {t('notFound.backHome')}
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
