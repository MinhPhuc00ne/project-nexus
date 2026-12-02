import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import type { UserProfile } from '@/features/account/types/user.types';
import i18n from '../../../i18n';
import { clearAuthSession } from '@/features/auth/services/auth';
import UserDropdownMenu from '../UserDropdownMenu';

const mockSwitchActiveMode = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('@/features/auth/services/auth', () => ({ clearAuthSession: vi.fn() }));
vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ switchActiveMode: mockSwitchActiveMode }),
}));
vi.mock('../../ToastNotification', () => ({
  useToast: () => ({ success: mockToastSuccess, error: mockToastError }),
}));

function AccountMenu({
  onLogout,
  profile = null,
}: {
  onLogout: () => void;
  profile?: UserProfile | null;
}) {
  const [open, setOpen] = useState(true);
  return (
    <MemoryRouter>
      <Routes>
        <Route
          path="/"
          element={
            <UserDropdownMenu
              isOpen={open}
              onClose={() => setOpen(false)}
              profile={profile}
              displayUserName="Test Account"
              displayUserAvatar={profile?.avatarUrl}
              onLogoutClick={onLogout}
            />
          }
        />
        <Route path="/seller" element={<div>Seller Route</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('account menu logout confirmation', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockSwitchActiveMode.mockResolvedValue(undefined);
    await i18n.changeLanguage('en');
  });

  it('closes the account menu while keeping one confirmation open, and cancellation preserves the session', () => {
    const onLogout = vi.fn();
    render(<AccountMenu onLogout={onLogout} />);
    fireEvent.click(screen.getByRole('button', { name: i18n.t('common:nav.logout') }));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(clearAuthSession).not.toHaveBeenCalled();
    expect(onLogout).not.toHaveBeenCalled();
  });

  it('ends the session only after confirming logout', () => {
    const onLogout = vi.fn();
    render(<AccountMenu onLogout={onLogout} />);
    fireEvent.click(screen.getByRole('button', { name: i18n.t('common:nav.logout') }));
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(clearAuthSession).toHaveBeenCalledTimes(1);
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders role badge, SafeImage avatar, and tabular-nums metrics when profile is provided', () => {
    const profile: UserProfile = {
      id: 'user-1',
      email: 'user@nexus.test',
      fullName: 'Test Account',
      phoneNumber: null,
      avatarUrl: 'https://cdn.nexus.test/user.webp',
      role: Role.BUYER,
      isSellerActive: false,
      isShopSuspended: false,
      suspensionReason: null,
      currentMode: 'BUYER',
      canToggleSeller: false,
      reputationScore: 95,
      trustLevel: 'GOLD',
      isVerified: true,
      wallet: { balance: 150000, lockedBalance: 0, currency: 'VND' },
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    };

    render(<AccountMenu onLogout={vi.fn()} profile={profile} />);

    expect(screen.getByRole('img', { name: 'Test Account' })).toHaveAttribute(
      'src',
      'https://cdn.nexus.test/user.webp',
    );
    expect(screen.getByText(i18n.t('common:header.roleBadges.buyer'))).toBeInTheDocument();
    expect(screen.getByText(/95 \(GOLD\)/)).toHaveClass('tabular-nums');
  });

  it('shows localized error toast without navigating when switchActiveMode rejects', async () => {
    mockSwitchActiveMode.mockRejectedValueOnce(new Error('Network fail'));
    const profile: UserProfile = {
      id: 'seller-1',
      email: 'seller@nexus.test',
      fullName: 'Seller Account',
      phoneNumber: null,
      avatarUrl: null,
      role: Role.SELLER,
      isSellerActive: true,
      isShopSuspended: false,
      suspensionReason: null,
      currentMode: 'BUYER',
      canToggleSeller: true,
      reputationScore: 95,
      trustLevel: 'GOLD',
      isVerified: true,
      wallet: { balance: 150000, lockedBalance: 0, currency: 'VND' },
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    };

    render(<AccountMenu onLogout={vi.fn()} profile={profile} />);

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('common:header.switchToSellerShort') }),
    );

    await waitFor(() => {
      expect(mockSwitchActiveMode).toHaveBeenCalledWith('SELLER');
      expect(mockToastError).toHaveBeenCalledWith(i18n.t('common:header.modeSwitchFailed'));
    });
    expect(screen.queryByText('Seller Route')).not.toBeInTheDocument();
  });
});
