import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../../i18n';
import { ROUTES } from '../../../routes/paths';
import AboutPage from '../AboutPage';
import ContactPage from '../ContactPage';
import NotFoundPage from '../NotFoundPage';
import PrivacyPage from '../PrivacyPage';
import TermsPage from '../TermsPage';

describe('Static guest pages', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders NotFoundPage with semantic links and no nested buttons', () => {
    const { container } = render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: i18n.t('guest:notFound.title') }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: i18n.t('guest:notFound.backHome') })).toHaveAttribute(
      'href',
      ROUTES.HOME,
    );
    expect(
      screen.getByRole('link', { name: i18n.t('guest:notFound.browseCatalog') }),
    ).toHaveAttribute('href', ROUTES.SEARCH);
    expect(container.querySelectorAll('a button')).toHaveLength(0);
  });

  it('renders AboutPage without Guest placeholder badge and links to marketplace and legal routes', () => {
    const { container } = render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/^Guest$/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: i18n.t('guest:staticPages.aboutTitle') }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: i18n.t('guest:staticPages.aboutCtaCatalog') }),
    ).toHaveAttribute('href', ROUTES.SEARCH);
    expect(
      screen.getByRole('link', { name: i18n.t('guest:staticPages.aboutCtaAuction') }),
    ).toHaveAttribute('href', ROUTES.AUCTION);
    expect(
      screen.getByRole('link', { name: i18n.t('guest:legalDocs.shared.switchToTerms') }),
    ).toHaveAttribute('href', ROUTES.TERMS);
    expect(container.querySelectorAll('a button')).toHaveLength(0);
  });

  it('renders ContactPage with real hotline and support email channels', () => {
    const { container } = render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/^Guest$/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '1900 8822' })).toHaveAttribute('href', 'tel:19008822');
    expect(screen.getByRole('link', { name: 'support@nexus.vn' })).toHaveAttribute(
      'href',
      'mailto:support@nexus.vn',
    );
    expect(screen.getByRole('link', { name: 'legal@nexus.vn' })).toHaveAttribute(
      'href',
      'mailto:legal@nexus.vn',
    );
    expect(container.querySelectorAll('a button')).toHaveLength(0);
  });

  it('renders TermsPage and PrivacyPage via LegalPageShell', () => {
    const { rerender } = render(
      <MemoryRouter>
        <TermsPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'Terms of Use and Platform Operating Rules' }),
    ).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <PrivacyPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', {
        name: 'Personal Data Protection and Privacy Policy',
      }),
    ).toBeInTheDocument();
  });
});
