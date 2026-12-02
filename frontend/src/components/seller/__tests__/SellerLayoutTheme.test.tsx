import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import type { UserProfile } from '@/features/account/types/user.types';
import i18n from '../../../i18n';
import { ThemeProvider } from '../../../contexts/ThemeContext';
import { ToastProvider } from '../../ToastNotification';
import SellerLayout from '../../../layouts/SellerLayout';
import { Badge, Panel, SellerButton, StatCard } from '../SellerUI';

const mockSwitchActiveMode = vi.fn();
const mockRefreshProfile = vi.fn();

const sellerProfile: UserProfile = {
  id: 'seller-uuid-123456',
  email: 'seller@nexus.test',
  fullName: 'Seller One',
  phoneNumber: '0901234567',
  avatarUrl: 'https://cdn.nexus.test/seller-avatar.webp',
  role: Role.SELLER,
  isSellerActive: true,
  isShopSuspended: false,
  suspensionReason: null,
  currentMode: 'SELLER',
  canToggleSeller: true,
  reputationScore: 97,
  trustLevel: 'EXCELLENT',
  isVerified: true,
  wallet: { balance: 1500000, lockedBalance: 0, currency: 'VND' },
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    token: 'seller-token',
    user: sellerProfile,
    isLoading: false,
    switchActiveMode: mockSwitchActiveMode,
    refreshProfile: mockRefreshProfile,
  }),
}));

vi.mock('../SellerSession', () => ({
  useSellerSession: () => sellerProfile,
}));

vi.mock('../useSellerStore', () => ({
  useSellerStore: () => ({
    name: 'Nexus Heritage Shop',
    loading: false,
    error: '',
    shop: null,
    refresh: vi.fn(),
  }),
}));

vi.mock('../SellerNotifications', () => ({
  default: () => <button type="button" aria-label="Seller notifications mock" />,
}));

describe('SellerLayout theme and semantic chrome', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    window.scrollTo = vi.fn();
    await i18n.changeLanguage('en');
  });

  it('mounts ThemeToggle compact beside LanguageSwitcher inside topbar-right and toggles dark mode', () => {
    const { container } = render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={['/seller']}>
            <Routes>
              <Route path="/seller" element={<SellerLayout />}>
                <Route index element={<div>Seller Workspace Body</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>,
    );

    const shell = container.querySelector('[data-seller="shell"]');
    expect(shell).toHaveClass('bg-[var(--bg-canvas)]', 'text-[var(--text-primary)]');

    const topbarRight = container.querySelector('[data-seller="topbar-right"]');
    expect(topbarRight).not.toBeNull();

    const themeToggle = screen.getByTestId('theme-toggle');
    const langSwitcher = screen.getByTestId('language-switcher');
    expect(topbarRight).toContainElement(themeToggle);
    expect(topbarRight).toContainElement(langSwitcher);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(themeToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(themeToggle).toHaveAttribute('aria-label', 'Switch color theme. Current: Dark');

    const avatarImg = screen.getByRole('img', { name: 'Seller One' });
    expect(avatarImg).toHaveAttribute('src', 'https://cdn.nexus.test/seller-avatar.webp');
  });

  it('renders SellerUI primitives with semantic tokens and tabular-nums', () => {
    render(
      <MemoryRouter>
        <Panel title="Summary" subtitle="Live metrics">
          <StatCard
            label="Net revenue"
            value="1,500,000 VND"
            detail="Active"
            icon={<span>icon</span>}
          />
          <Badge tone="green">Live Badge</Badge>
          <SellerButton>Save</SellerButton>
        </Panel>
      </MemoryRouter>,
    );

    const panel = screen.getByText('Summary').closest('[data-seller="panel"]');
    expect(panel).toHaveClass('bg-[var(--bg-surface)]', 'border-[var(--border-default)]');

    const stat = screen.getByText('1,500,000 VND').closest('[data-seller="stat"]');
    expect(stat).toHaveClass('bg-[var(--bg-surface)]', 'border-[var(--border-default)]');

    const badge = screen.getByText('Live Badge').closest('[data-seller="badge"]');
    expect(badge).toHaveClass('tabular-nums');

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveClass('min-h-11');
  });
});
