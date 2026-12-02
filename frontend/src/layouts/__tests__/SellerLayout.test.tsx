import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { Role } from '@nexus/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../i18n';
import { ThemeProvider } from '../../contexts/ThemeContext';
import { ToastProvider } from '../../components/ToastNotification';
import SellerLayout from '../SellerLayout';

const sellerUser = {
  id: 'seller-1',
  email: 'seller@nexus.test',
  fullName: 'Seller One',
  role: Role.SELLER,
  isSellerActive: true,
  isShopSuspended: false,
  suspensionReason: null,
  currentMode: 'SELLER' as const,
  avatarUrl: null,
};

vi.mock('../../components/seller/SellerSession', () => ({
  useSellerSession: () => sellerUser,
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    token: 'seller-token',
    switchActiveMode: vi.fn(),
    refreshProfile: vi.fn(),
  }),
}));

vi.mock('../../components/seller/useSellerStore', () => ({
  useSellerStore: () => ({
    name: 'Prime Studio',
    loading: false,
    error: '',
    shop: null,
    refresh: vi.fn(),
  }),
}));

vi.mock('../../components/seller/SellerNotifications', () => ({
  default: () => null,
}));

describe('SellerLayout', () => {
  beforeEach(async () => {
    window.scrollTo = vi.fn();
    await i18n.changeLanguage('en');
  });

  it('applies nexus-shell nexus-dashboard and wraps Outlet in PageTransition', () => {
    const { container } = render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/seller/overview']}>
          <ToastProvider>
            <Routes>
              <Route path="/seller" element={<SellerLayout />}>
                <Route
                  path="overview"
                  element={
                    <div>
                      Overview Page <Link to="/seller/orders">Go Orders</Link>
                    </div>
                  }
                />
                <Route path="orders" element={<div>Orders Page</div>} />
              </Route>
            </Routes>
          </ToastProvider>
        </MemoryRouter>
      </ThemeProvider>,
    );

    const shell = container.querySelector('[data-seller="shell"]');
    expect(shell).toHaveClass('nexus-shell', 'nexus-dashboard');
    expect(container.querySelector('.nexus-page')).toBeInTheDocument();
    expect(screen.getByText('Overview Page')).toBeVisible();

    fireEvent.click(screen.getByRole('link', { name: 'Go Orders' }));
    expect(screen.getByText('Orders Page')).toBeVisible();
  });
});
