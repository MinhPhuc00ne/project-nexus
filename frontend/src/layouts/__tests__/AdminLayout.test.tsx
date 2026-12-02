import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import type { UserProfile } from '@/features/account/types/user.types';
import i18n from '../../i18n';
import { queryClient } from '../../lib/queryClient';
import { ThemeProvider } from '../../contexts/ThemeContext';
import { ToastProvider } from '../../components/ToastNotification';
import { useAdminContext } from '../../components/adminDashboard/shared/useAdminContext';
import AdminLayout from '../AdminLayout';

const adminProfile: UserProfile = {
  id: 'admin-uuid-123456',
  email: 'admin@nexus.test',
  fullName: 'Admin One',
  phoneNumber: '0901234567',
  avatarUrl: null,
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

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    token: 'admin-token',
    user: adminProfile,
    isLoading: false,
    refreshProfile: vi.fn(),
  }),
}));

vi.mock('../../components/adminDashboard/Sellers/AdminSellerRequests', () => ({
  AdminSellerRequestsProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAdminSellerRequests: () => ({ pendingTotal: 2 }),
}));

vi.mock('../../components/adminDashboard/Layout/AdminNotifications', () => ({
  default: () => <button type="button" aria-label="Admin notifications mock" />,
}));

vi.mock('@/features/admin/services/admin', () => ({
  listAdminDisputes: vi.fn().mockResolvedValue({ counters: { pendingReview: 1 } }),
  listAdminReports: vi.fn().mockResolvedValue({ total: 0 }),
}));

function DetailTriggerPage() {
  const { actions } = useAdminContext();
  return (
    <button type="button" onClick={() => actions.showDetail('Audit Detail', 'Line one\nLine two')}>
      Open Detail
    </button>
  );
}

describe('AdminLayout semantic shell and M1 DetailDialog', () => {
  beforeEach(async () => {
    queryClient.clear();
    vi.clearAllMocks();
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    Element.prototype.scrollTo = vi.fn();
    await i18n.changeLanguage('en');
  });

  it('renders semantic shell tokens, ThemeToggle, and M1 Dialog for showDetail', async () => {
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <ToastProvider>
            <MemoryRouter initialEntries={['/admin/overview']}>
              <Routes>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route path="overview" element={<DetailTriggerPage />} />
                </Route>
              </Routes>
            </MemoryRouter>
          </ToastProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    const shell = container.querySelector('[data-admin="shell"]');
    expect(shell).toHaveClass('bg-[var(--bg-canvas)]', 'text-[var(--text-primary)]');

    const themeToggle = screen.getByTestId('theme-toggle');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(themeToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Open Detail' }));
    const dialog = await screen.findByRole('dialog', { name: 'Audit Detail' });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Line one');
    expect(dialog).toHaveClass('bg-[var(--bg-surface)]', 'border-[var(--border-default)]');
  });
});
