import React from 'react';
import { ArrowLeft, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '../routes/paths';
import LanguageSwitcher from './common/LanguageSwitcher';
import SafeImage from './common/SafeImage';
import ThemeToggle from './common/ThemeToggle';

interface HeaderProps {
  backUrl?: string;
  backText?: string;
}

const Header: React.FC<HeaderProps> = ({ backUrl = ROUTES.HOME, backText }) => {
  const { t } = useTranslation('common');
  const targetUrl = !backUrl || backUrl === '#' ? ROUTES.HOME : backUrl;
  const resolvedBackText = backText ?? t('header.backToHome');

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 text-[var(--text-primary)] md:px-8 md:py-4">
      <div className="flex items-center gap-4">
        <Link
          to={ROUTES.HOME}
          className="flex min-h-11 shrink-0 items-center justify-center rounded-lg leading-none no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0"
        >
          <SafeImage
            src="/images/NEXUS.png"
            alt="NEXUS"
            className="block h-[42px] w-12 object-contain md:h-12 md:w-14"
          />
        </Link>
        <div className="hidden h-8 w-px bg-[var(--border-default)] md:block" />
        <p className="hidden text-sm font-medium text-[var(--text-secondary)] md:block">
          {t('brand.tagline')}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3 md:gap-5">
        <LanguageSwitcher compact />
        <ThemeToggle compact />
        <Link
          to={targetUrl}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0 sm:px-0"
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          <span>{resolvedBackText}</span>
        </Link>
        <div className="hidden items-center gap-2 md:flex">
          <div className="flex items-center justify-center rounded-full bg-[var(--color-primary)]/12 p-1.5">
            <Phone className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold uppercase leading-[1.2] text-[var(--text-muted)]">
              {t('header.hotline')}
            </span>
            <span className="text-sm font-bold leading-[1.2] text-[var(--text-primary)] tabular-nums">
              1900 8822
            </span>
          </div>
        </div>
        <Link
          to={ROUTES.CONTACT}
          className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 text-sm font-medium text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0 sm:px-0"
        >
          {t('header.helpCenter')}
        </Link>
      </div>
    </header>
  );
};

export default Header;
