import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import i18n from '../../../i18n';
import { ThemeProvider } from '../../../contexts/ThemeContext';
import { ToastProvider } from '../../../components/ToastNotification';
import StaffHeader from '../StaffHeader';

const mockGetStaffProfile = vi.fn();
const mockGetUnreadCount = vi.fn();

vi.mock('@/features/staff/services/staff', () => ({
  getStaffProfile: () => mockGetStaffProfile(),
  updateStaffProfile: vi.fn(),
  uploadStaffAvatarFile: vi.fn(),
  changeStaffPassword: vi.fn(),
}));

vi.mock('@/features/notifications/services/notifications', () => ({
  getNotifications: vi.fn().mockResolvedValue({ items: [] }),
  getNotificationUnreadCount: () => mockGetUnreadCount(),
  markAllNotificationsRead: vi.fn(),
  markNotificationRead: vi.fn(),
}));

vi.mock('@/features/notifications/services/notificationSocket', () => ({
  createNotificationConnection: () => ({
    socket: { on: vi.fn(), off: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  }),
}));

vi.mock('@/features/auth/services/auth', () => ({
  clearAuthSession: vi.fn(),
  getStoredToken: () => null,
}));

describe('StaffHeader theme toggle and SafeImage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    await i18n.changeLanguage('en');

    mockGetStaffProfile.mockResolvedValue({
      id: 'staff-1',
      email: 'staff@nexus.test',
      fullName: 'Staff Agent',
      phoneNumber: '0901234567',
      avatarUrl: 'https://cdn.nexus.test/staff-avatar.webp',
      role: Role.SUPPORT_STAFF,
    });
    mockGetUnreadCount.mockResolvedValue({ unreadCount: 2 });
  });

  it('mounts ThemeToggle compact beside LanguageSwitcher and toggles dark mode', async () => {
    const { container } = render(
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter>
            <StaffHeader
              account={{
                id: 'staff-1',
                email: 'staff@nexus.test',
                fullName: 'Staff Agent',
                role: Role.SUPPORT_STAFF,
                avatarUrl: 'https://cdn.nexus.test/staff-avatar.webp',
              }}
              onOpenSidebar={vi.fn()}
            />
          </MemoryRouter>
        </ToastProvider>
      </ThemeProvider>,
    );

    const actions = container.querySelector('[data-staff="topbar-right"]');
    expect(actions).not.toBeNull();

    const themeToggle = screen.getByTestId('theme-toggle');
    const langSwitcher = screen.getByTestId('language-switcher');
    expect(actions).toContainElement(themeToggle);
    expect(actions).toContainElement(langSwitcher);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(themeToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(themeToggle).toHaveAttribute('aria-label', 'Switch color theme. Current: Dark');

    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'Staff Agent' })).toHaveAttribute(
        'src',
        'https://cdn.nexus.test/staff-avatar.webp',
      );
    });
  });
});
