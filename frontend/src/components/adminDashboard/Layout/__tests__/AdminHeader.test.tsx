import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import type { UserProfile } from '@/features/account/types/user.types';
import i18n from '../../../../i18n';
import { ThemeProvider } from '../../../../contexts/ThemeContext';
import { ToastProvider } from '../../../ToastNotification';
import AdminHeader from '../AdminHeader';

vi.mock('../AdminNotifications', () => ({
  default: () => <button type="button" aria-label="Admin notifications mock" />,
}));

vi.mock('@/features/auth/services/auth', () => ({
  clearAuthSession: vi.fn(),
}));

const adminProfile: UserProfile = {
  id: 'admin-uuid-123456',
  email: 'admin@nexus.test',
  fullName: 'Admin One',
  phoneNumber: '0901234567',
  avatarUrl: 'https://cdn.nexus.test/admin-avatar.webp',
  role: Role.ADMIN,
  isSellerActive: false,
  isShopSuspended: false,
  suspensionReason: null,
  currentMode: 'BUYER',
  canToggleSeller: false,
  reputationScore: 100,
  trustLevel: 'EXCELLENT',
  isVerified: true,
  wallet: { balance: 0, lockedBalance: 0, currency: 'VND' },
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('AdminHeader theme toggle and SafeImage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    await i18n.changeLanguage('en');
  });

  it('mounts ThemeToggle compact beside LanguageSwitcher and toggles dark mode', () => {
    const { container } = render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter>
            <AdminHeader user={adminProfile} onMenu={vi.fn()} pendingCount={0} />
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>,
    );

    const actions = container.querySelector('[data-admin="topbar-right"]');
    expect(actions).not.toBeNull();

    const themeToggle = screen.getByTestId('theme-toggle');
    const langSwitcher = screen.getByTestId('language-switcher');
    expect(actions).toContainElement(themeToggle);
    expect(actions).toContainElement(langSwitcher);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(themeToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(themeToggle).toHaveAttribute('aria-label', 'Switch color theme. Current: Dark');

    const avatarImg = screen.getByRole('img', { name: 'Admin One' });
    expect(avatarImg).toHaveAttribute('src', 'https://cdn.nexus.test/admin-avatar.webp');
  });
});
