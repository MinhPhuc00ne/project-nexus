import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Rotate3d, Scale, ShieldCheck, Truck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '../../routes/paths';

const PILLARS = [
  {
    icon: Rotate3d,
    titleKey: 'staticPages.aboutPillar1Title',
    descKey: 'staticPages.aboutPillar1Desc',
  },
  {
    icon: ShieldCheck,
    titleKey: 'staticPages.aboutPillar2Title',
    descKey: 'staticPages.aboutPillar2Desc',
  },
  {
    icon: Truck,
    titleKey: 'staticPages.aboutPillar3Title',
    descKey: 'staticPages.aboutPillar3Desc',
  },
] as const;

export default function AboutPage() {
  const { t } = useTranslation('guest');

  return (
    <main className="min-h-[70vh] bg-[var(--bg-canvas)] px-4 py-10 text-[var(--text-primary)] sm:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <Card className="p-6 sm:p-8">
          <div className="space-y-4">
            <Badge variant="primary" size="md">
              {t('staticPages.aboutBadge')}
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t('staticPages.aboutTitle')}
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {t('staticPages.aboutDesc')}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={ROUTES.SEARCH}
                className="inline-flex h-10 min-h-11 items-center justify-center rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10"
              >
                {t('staticPages.aboutCtaCatalog')}
              </Link>
              <Link
                to={ROUTES.AUCTION}
                className="inline-flex h-10 min-h-11 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10"
              >
                {t('staticPages.aboutCtaAuction')}
              </Link>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {PILLARS.map(({ icon: Icon, titleKey, descKey }) => (
            <Card key={titleKey}>
              <CardHeader className="space-y-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
                  <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <CardTitle className="text-base">{t(titleKey)}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="leading-relaxed">{t(descKey)}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2 space-y-0">
            <Scale
              size={18}
              strokeWidth={1.75}
              className="text-[var(--color-primary)]"
              aria-hidden="true"
            />
            <CardTitle className="text-base">{t('staticPages.aboutGovernanceTitle')}</CardTitle>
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
              to={ROUTES.CONTACT}
              className="inline-flex h-8 min-h-11 items-center justify-center rounded-md px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8"
            >
              {t('staticPages.contactTitle')}
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
