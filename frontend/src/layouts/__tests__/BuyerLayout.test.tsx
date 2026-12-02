import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import type { UserProfile } from '@/features/account/types/user.types';
import i18n from '../../i18n';
import { ToastProvider } from '../../components/ToastNotification';
import BuyerLayout from '../BuyerLayout';

const mockSwitchActiveMode = vi.fn();
const mockUseAuth = vi.fn();

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../../components/headers/UpgradeSellerModal', () => ({
  UpgradeSellerModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div role="dialog" aria-label="Upgrade Seller Mock" /> : null,
}));

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'buyer-1',
    email: 'buyer@nexus.test',
    fullName: 'Alice Buyer',
    phoneNumber: '0901234567',
    avatarUrl: 'https://cdn.nexus.test/avatar.webp',
    role: Role.BUYER,
    isSellerActive: false,
    isShopSuspended: false,
    suspensionReason: null,
    currentMode: 'BUYER',
    canToggleSeller: false,
    reputationScore: 98,
    trustLevel: 'GOLD',
    isVerified: true,
    wallet: { balance: 250000, lockedBalance: 0, currency: 'VND' },
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function BuyerChildPage() {
  const navigate = useNavigate();
  return (
    <div>
      <h1>Buyer Content</h1>
      <button type="button" onClick={() => navigate('/buyer/orders')}>
        Go Orders
      </button>
    </div>
  );
}

describe('BuyerLayout', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockSwitchActiveMode.mockResolvedValue(undefined);
    await i18n.changeLanguage('en');
  });

  it('renders breadcrumb with aria-label, SafeImage avatar, and tabular-nums metrics', () => {
    mockUseAuth.mockReturnValue({
      user: makeProfile(),
      switchActiveMode: mockSwitchActiveMode,
    });

    render(
      <MemoryRouter initialEntries={['/buyer']}>
        <ToastProvider>
          <Routes>
            <Route path="/buyer" element={<BuyerLayout />}>
              <Route index element={<BuyerChildPage />} />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    const breadcrumb = screen.getByRole('navigation', {
      name: i18n.t('common:header.breadcrumbAria'),
    });
    expect(breadcrumb).toBeInTheDocument();

    const avatar = screen.getByRole('img', { name: 'Alice Buyer' });
    expect(avatar).toHaveAttribute('src', 'https://cdn.nexus.test/avatar.webp');

    const reputationEl = screen.getByText(/98 \(GOLD\)/);
    expect(reputationEl).toHaveClass('tabular-nums');
  });

  it('opens and closes mobile portal drawer via Esc and route change', async () => {
    mockUseAuth.mockReturnValue({
      user: makeProfile(),
      switchActiveMode: mockSwitchActiveMode,
    });

    render(
      <MemoryRouter initialEntries={['/buyer']}>
        <ToastProvider>
          <Routes>
            <Route path="/buyer" element={<BuyerLayout />}>
              <Route index element={<BuyerChildPage />} />
              <Route path="orders" element={<div>Orders Page</div>} />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole('button', {
      name: i18n.t('common:nav.openPortalMenu'),
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('dialog', { name: i18n.t('common:nav.portalNavigation') }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: i18n.t('common:nav.portalNavigation') }),
    ).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Re-open and close on route change
    fireEvent.click(trigger);
    expect(
      screen.getByRole('dialog', { name: i18n.t('common:nav.portalNavigation') }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Go Orders' }));
    await waitFor(() => {
      expect(screen.getByText('Orders Page')).toBeInTheDocument();
    });
    expect(
      screen.queryByRole('dialog', { name: i18n.t('common:nav.portalNavigation') }),
    ).not.toBeInTheDocument();
  });

  it('opens UpgradeSellerModal for buyers and switches to Seller Center for sellers', async () => {
    mockUseAuth.mockReturnValue({
      user: makeProfile({ role: Role.BUYER }),
      switchActiveMode: mockSwitchActiveMode,
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/buyer']}>
        <ToastProvider>
          <Routes>
            <Route path="/buyer" element={<BuyerLayout />}>
              <Route index element={<BuyerChildPage />} />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: i18n.t('buyer:layout.registerSeller') }));
    expect(screen.getByRole('dialog', { name: 'Upgrade Seller Mock' })).toBeInTheDocument();
    unmount();

    mockUseAuth.mockReturnValue({
      user: makeProfile({ role: Role.SELLER, currentMode: 'BUYER' }),
      switchActiveMode: mockSwitchActiveMode,
    });

    render(
      <MemoryRouter initialEntries={['/buyer']}>
        <ToastProvider>
          <Routes>
            <Route path="/buyer" element={<BuyerLayout />}>
              <Route index element={<BuyerChildPage />} />
            </Route>
            <Route path="/seller" element={<div>Seller Dashboard</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: i18n.t('buyer:layout.switchToSeller') }));
    await waitFor(() => {
      expect(mockSwitchActiveMode).toHaveBeenCalledWith('SELLER');
      expect(screen.getByText('Seller Dashboard')).toBeInTheDocument();
    });
  });

  it('shows localized error toast when switching to Seller Center fails', async () => {
    mockSwitchActiveMode.mockRejectedValueOnce(new Error('Network fail'));
    mockUseAuth.mockReturnValue({
      user: makeProfile({ role: Role.SELLER, currentMode: 'BUYER' }),
      switchActiveMode: mockSwitchActiveMode,
    });

    render(
      <MemoryRouter initialEntries={['/buyer']}>
        <ToastProvider>
          <Routes>
            <Route path="/buyer" element={<BuyerLayout />}>
              <Route index element={<BuyerChildPage />} />
            </Route>
            <Route path="/seller" element={<div>Seller Dashboard</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: i18n.t('buyer:layout.switchToSeller') }));
    await waitFor(() => {
      expect(mockSwitchActiveMode).toHaveBeenCalledWith('SELLER');
      expect(screen.getByText(i18n.t('common:header.modeSwitchFailed'))).toBeInTheDocument();
    });
    expect(screen.queryByText('Seller Dashboard')).not.toBeInTheDocument();
  });

  it('resets the page pane on navigation while preserving the sidebar and menu position', () => {
    mockUseAuth.mockReturnValue({
      user: makeProfile(),
      switchActiveMode: mockSwitchActiveMode,
    });

    render(
      <MemoryRouter initialEntries={['/buyer/profile']}>
        <ToastProvider>
          <Routes>
            <Route path="/buyer" element={<BuyerLayout />}>
              <Route
                path="profile"
                element={
                  <div>
                    Profile content
                    <Link to="/buyer/profile?tab=auction-offers">Profile offers tab</Link>
                  </div>
                }
              />
              <Route path="orders" element={<div>Orders content</div>} />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    const sidebar = screen.getByRole('complementary');
    const navigation = screen.getByRole('navigation', { name: i18n.t('common:nav.buyerNavAria') });
    const content = screen.getByRole('region', { name: i18n.t('common:nav.buyerPortal') });
    navigation.scrollTop = 120;
    content.scrollTop = 500;

    fireEvent.click(screen.getByRole('link', { name: i18n.t('buyer:nav.orders') }));

    expect(screen.getByText('Orders content')).toBeVisible();
    expect(screen.getByRole('complementary')).toBe(sidebar);
    expect(navigation.scrollTop).toBe(120);
    expect(content.scrollTop).toBe(0);
  });

  it('keeps the content and menu scroll positions when switching profile query tabs', () => {
    mockUseAuth.mockReturnValue({
      user: makeProfile(),
      switchActiveMode: mockSwitchActiveMode,
    });

    render(
      <MemoryRouter initialEntries={['/buyer/profile']}>
        <ToastProvider>
          <Routes>
            <Route path="/buyer" element={<BuyerLayout />}>
              <Route
                path="profile"
                element={
                  <div>
                    Profile content
                    <Link to="/buyer/profile?tab=auction-offers">Profile offers tab</Link>
                  </div>
                }
              />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    const navigation = screen.getByRole('navigation', { name: i18n.t('common:nav.buyerNavAria') });
    const content = screen.getByRole('region', { name: i18n.t('common:nav.buyerPortal') });
    navigation.scrollTop = 100;
    content.scrollTop = 240;

    fireEvent.click(screen.getByRole('link', { name: 'Profile offers tab' }));

    expect(content.scrollTop).toBe(240);
    expect(navigation.scrollTop).toBe(100);
    expect(screen.getByRole('link', { name: i18n.t('buyer:nav.profile') })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});
