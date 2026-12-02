import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import type { UserProfile } from '@/features/account/types/user.types';
import i18n from '../../../i18n';
import { ThemeProvider } from '../../../contexts/ThemeContext';
import { ToastProvider } from '../../ToastNotification';
import HomeHeader, { type HomeHeaderProps } from '../HomeHeader';

const mockSwitchActiveMode = vi.fn();
const mockRefreshProfile = vi.fn();
const mockUseAuth = vi.fn();

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/features/cart/services/cart', () => ({
  getCartItems: () => [],
}));

vi.mock('@/features/notifications/services/notifications', () => ({
  getNotificationUnreadCount: vi.fn().mockResolvedValue({ unreadCount: 0 }),
  getNotifications: vi.fn().mockResolvedValue({ items: [], unreadCount: 0 }),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

vi.mock('../../../lib/socketManager', () => ({
  notificationUnreadCountQueryKey: ['notifications', 'unreadCount'],
  subscribeNotificationsToQueryCache: () => () => undefined,
}));

vi.mock('../UpgradeSellerModal', () => ({
  default: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div role="dialog" aria-label="Upgrade Seller Mock" /> : null,
}));

function renderHomeHeader(props: HomeHeaderProps = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<HomeHeader {...props} />} />
              <Route path="/seller" element={<div>Seller Route</div>} />
              <Route path="/seller/settings" element={<div>Seller Settings Route</div>} />
              <Route path="/login" element={<div>Login Route</div>} />
              <Route path="/contact" element={<div>Contact Route</div>} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('HomeHeader', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockSwitchActiveMode.mockResolvedValue(undefined);
    mockRefreshProfile.mockResolvedValue(null);
    mockUseAuth.mockReturnValue({
      user: null,
      storedUser: null,
      isAuthenticated: false,
      switchActiveMode: mockSwitchActiveMode,
      refreshProfile: mockRefreshProfile,
    });
    await i18n.changeLanguage('en');
  });

  it('mounts ThemeToggle and renders language menu without emoji flags', () => {
    const { container } = renderHomeHeader();

    expect(screen.getByTestId('theme-toggle')).toBeInTheDocument();

    const langButton = screen.getByTitle(i18n.t('common:language.label'));
    fireEvent.click(langButton);

    expect(container.textContent).not.toContain('🇻🇳');
    expect(container.textContent).not.toContain('🇺🇸');
    expect(screen.getByText('VI')).toBeInTheDocument();
    expect(screen.getByText('EN')).toBeInTheDocument();
  });

  it('clears search input with accessible clear button and submits query and selected floor', () => {
    const onSearch = vi.fn();
    renderHomeHeader({ onSearch });

    const input = screen.getByRole('textbox', { name: i18n.t('common:header.searchAria') });
    fireEvent.change(input, { target: { value: 'vintage camera' } });

    const clearBtn = screen.getByRole('button', { name: i18n.t('common:header.clearSearchAria') });
    fireEvent.click(clearBtn);
    expect(input).toHaveValue('');

    fireEvent.change(input, { target: { value: 'mechanical keyboard' } });
    fireEvent.click(screen.getByRole('button', { name: i18n.t('common:header.searchAria') }));

    expect(onSearch).toHaveBeenCalledWith(
      'mechanical keyboard',
      i18n.t('common:header.floors.all'),
    );
  });

  it('toggles mobile navigation drawer and closes it on Escape', () => {
    renderHomeHeader();

    const menuTrigger = screen.getByRole('button', { name: i18n.t('common:header.openMenu') });
    expect(menuTrigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(menuTrigger);
    expect(menuTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('dialog', { name: i18n.t('common:header.mobileMenuTitle') }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: i18n.t('common:header.mobileMenuTitle') }),
    ).not.toBeInTheDocument();
    expect(menuTrigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('navigates via router instead of window.location.assign when seller toggles mode', async () => {
    const sellerProfile: UserProfile = {
      id: 'seller-1',
      email: 'seller@nexus.test',
      fullName: 'Seller User',
      phoneNumber: null,
      avatarUrl: null,
      role: Role.SELLER,
      isSellerActive: true,
      isShopSuspended: false,
      suspensionReason: null,
      currentMode: 'BUYER',
      canToggleSeller: true,
      reputationScore: 100,
      trustLevel: 'GOLD',
      isVerified: true,
      wallet: null,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    };
    mockUseAuth.mockReturnValue({
      user: sellerProfile,
      storedUser: { id: 'seller-1', email: 'seller@nexus.test', fullName: 'Seller User' },
      isAuthenticated: true,
      switchActiveMode: mockSwitchActiveMode,
      refreshProfile: mockRefreshProfile,
    });

    renderHomeHeader({ isLoggedIn: true });

    const sellerBtn = screen.getAllByRole('button', {
      name: new RegExp(i18n.t('common:header.sellerChannel'), 'i'),
    })[0];
    fireEvent.click(sellerBtn);

    expect(await screen.findByText('Seller Route')).toBeInTheDocument();
    expect(mockSwitchActiveMode).toHaveBeenCalledWith('SELLER');
  });

  it('opens CartDropdownPanel with bounded viewport width classes', () => {
    renderHomeHeader({
      cartCount: 1,
      cartItems: [{ id: 'p-1', name: 'Keyboard', price: '1,200,000 ₫', qty: 1 }],
    });

    const cartBtn = screen.getByRole('button', {
      name: i18n.t('common:header.cartAria', { count: 1 }),
    });
    expect(cartBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(cartBtn);
    expect(cartBtn).toHaveAttribute('aria-expanded', 'true');

    const cartTitle = screen.getByText(i18n.t('common:header.cartTitle'));
    const panel = cartTitle.closest('div')?.parentElement;
    expect(panel).toHaveClass('max-w-[calc(100vw-1rem)]');
  });
});
