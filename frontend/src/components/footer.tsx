import { CheckCircle2, Film, ShieldCheck, ShieldHalf, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { ROUTES } from '../routes/paths';
import SafeImage from './common/SafeImage';

const commitmentDefs = [
  {
    icon: ShieldCheck,
    titleKey: 'footer.assurances.authenticTitle',
    descKey: 'footer.assurances.authenticDesc',
  },
  {
    icon: ShieldHalf,
    titleKey: 'footer.assurances.paymentTitle',
    descKey: 'footer.assurances.paymentDesc',
  },
  {
    icon: Truck,
    titleKey: 'footer.assurances.shippingTitle',
    descKey: 'footer.assurances.shippingDesc',
  },
  {
    icon: Film,
    titleKey: 'footer.assurances.videoTitle',
    descKey: 'footer.assurances.videoDesc',
  },
] as const;

const customerCareLinks = [
  { key: 'footer.customerCareLinks.help', to: ROUTES.CONTACT },
  { key: 'footer.customerCareLinks.guide', to: ROUTES.AUCTION },
  { key: 'footer.customerCareLinks.refundPolicy', to: ROUTES.TERMS },
  { key: 'footer.customerCareLinks.insurance', to: ROUTES.TERMS },
  { key: 'footer.customerCareLinks.warranty', to: ROUTES.CONTACT },
] as const;

const platformLegalLinks = [
  { key: 'footer.legalLinks.about', to: ROUTES.ABOUT },
  { key: 'footer.legalLinks.auctionGuidelines', to: ROUTES.TERMS },
  { key: 'footer.legalLinks.privacy', to: ROUTES.PRIVACY },
  { key: 'footer.legalLinks.escrowTerms', to: ROUTES.TERMS },
  { key: 'footer.legalLinks.contact', to: ROUTES.CONTACT },
] as const;

const FOOTER_LINK_CLASS =
  'inline-flex min-h-11 items-center text-xs leading-4 text-[var(--text-secondary)] no-underline transition-colors hover:text-[var(--color-primary)] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-primary)] sm:min-h-0';

const PARTNER_CHIP_CLASS =
  'inline-flex items-center justify-center gap-1.5 rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] shadow-xs';

export interface FooterProps {
  className?: string;
  showAssurances?: boolean;
  year?: number;
}

export function Footer({ className = '', showAssurances = true, year = 2026 }: FooterProps) {
  const { t } = useTranslation('common');
  return (
    <footer
      className={cn(
        'w-full border-t border-[var(--border-default)] bg-[var(--bg-surface)] font-sans text-[var(--text-primary)]',
        className,
      )}
    >
      {showAssurances && (
        <div className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
          <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-x-3 gap-y-3 px-4 py-4 sm:gap-x-6 sm:gap-y-5 sm:px-8 sm:py-5 lg:grid-cols-4">
            {commitmentDefs.map(({ icon: Icon, titleKey, descKey }) => (
              <div
                className="flex min-w-0 items-start gap-2 sm:items-center sm:gap-3"
                key={titleKey}
              >
                <Icon
                  className="size-5 shrink-0 text-[var(--color-primary)] sm:size-6"
                  aria-hidden="true"
                  strokeWidth={2}
                />
                <div className="min-w-0">
                  <p className="m-0 text-xs font-semibold leading-4 text-[var(--text-primary)]">
                    {t(titleKey)}
                  </p>
                  <p className="m-0 text-[11px] leading-4 text-[var(--text-secondary)]">
                    {t(descKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-x-4 gap-y-5 px-4 py-5 sm:gap-8 sm:px-8 sm:py-8 lg:grid-cols-[1.8fr_1fr_1fr_1.2fr]">
        {/* Brand column */}
        <div className="col-span-full min-w-0 [overflow-wrap:anywhere] lg:col-span-1 lg:max-w-sm">
          <div className="mb-2 flex items-center gap-2">
            <Link
              to={ROUTES.HOME}
              className="inline-flex min-h-11 items-center text-[var(--text-primary)] no-underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-primary)] sm:min-h-0"
            >
              <SafeImage
                src="/images/logo.png"
                fallbackSrc="/images/NEXUS.png"
                alt="NEXUS"
                className="h-11 w-auto object-contain"
              />
            </Link>
            <div className="ml-1 flex items-center gap-1.5">
              <span className="rounded bg-[#ee4d2d] px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-white">
                MALL
              </span>
              <span className="rounded bg-[var(--color-primary)] px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-white">
                3D BID
              </span>
            </div>
          </div>

          <p className="mb-0 mt-2.5 max-w-xs text-xs leading-[1.65] text-[var(--text-secondary)] max-sm:mt-2 max-sm:max-w-none max-sm:leading-normal">
            {t('footer.description')}
          </p>

          <div className="mt-3.5 flex items-center gap-2 text-[11px] font-medium text-[var(--text-secondary)]">
            <ShieldCheck
              className="size-4 shrink-0 text-[var(--color-primary)]"
              aria-hidden="true"
            />
            <span>{t('footer.association')}</span>
          </div>
        </div>

        {/* Customer Care column */}
        <nav className="min-w-0" aria-label={t('footer.customerCare')}>
          <h4 className="mb-3 mt-0 text-xs font-bold uppercase leading-5 tracking-wider text-[var(--text-primary)]">
            {t('footer.customerCare')}
          </h4>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 sm:gap-2">
            {customerCareLinks.map(({ key, to }) => (
              <li key={key}>
                <Link className={FOOTER_LINK_CLASS} to={to}>
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Legal and About column */}
        <nav className="min-w-0" aria-label={t('footer.aboutNexus')}>
          <h4 className="mb-3 mt-0 text-xs font-bold uppercase leading-5 tracking-wider text-[var(--text-primary)]">
            {t('footer.aboutNexus')}
          </h4>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 sm:gap-2">
            {platformLegalLinks.map(({ key, to }) => (
              <li key={key}>
                <Link className={FOOTER_LINK_CLASS} to={to}>
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Partners and Payment column */}
        <div className="col-span-full flex min-w-0 flex-col sm:col-span-1 lg:col-span-1">
          <h4 className="mb-3 mt-0 text-xs font-bold leading-5 tracking-wider text-[var(--text-primary)]">
            {t('footer.partnersTitle')}
          </h4>
          <div className="mb-3 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={PARTNER_CHIP_CLASS}>PayOS VietQR</span>
              <span className={PARTNER_CHIP_CLASS}>{t('footer.nexusPayWallet')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={PARTNER_CHIP_CLASS}>{t('footer.codCash')}</span>
            </div>
          </div>

          <p className="mb-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            {t('footer.expressShippingLabel')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <div className={cn(PARTNER_CHIP_CLASS, 'font-semibold')}>
              <Truck className="size-4 shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
              <span>GHN Express</span>
            </div>
            <div className={cn(PARTNER_CHIP_CLASS, 'font-semibold')}>
              <span>NEXUS Secure Cargo</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-[var(--border-default)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-3 text-xs text-[var(--text-muted)] sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <CheckCircle2
              className="size-4 shrink-0 text-[var(--color-primary)]"
              aria-hidden="true"
            />
            <span>{t('footer.bctCertified')}</span>
            <span className="text-[var(--border-strong)]" aria-hidden="true">
              •
            </span>
            <span>{t('footer.businessLicense')}</span>
          </div>
          <div className="text-xs text-[var(--text-muted)]">
            <span>{t('footer.copyright', { year })}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
