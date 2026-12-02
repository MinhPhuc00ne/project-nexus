import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import Login from '../Login';

const mockLogin = vi.fn();
const mockStartGoogleLogin = vi.fn();
const mockEstablishSession = vi.fn();

vi.mock('@/features/auth/services/auth', () => ({
  login: (...args: unknown[]) => mockLogin(...args),
  startGoogleLogin: (...args: unknown[]) => mockStartGoogleLogin(...args),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
}));

vi.mock('@/features/auction/services/auction.service', () => ({
  getAuctionsApi: vi.fn().mockResolvedValue({
    items: [],
    pagination: { page: 1, limit: 4, total: 0, totalPages: 0 },
  }),
  formatAuctionImage: (value: string) => value,
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    login: mockEstablishSession,
  }),
}));

function renderLogin() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<div>Home Route</div>} />
            <Route path="/seller" element={<div>Seller Route</div>} />
            <Route path="/register" element={<div>Register Route</div>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('Login page', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockEstablishSession.mockResolvedValue(undefined);
    await i18n.changeLanguage('en');
  });

  it('renders accessible FormField labels, toggles password visibility, and opens ForgotPasswordModal', () => {
    renderLogin();

    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password/i);
    expect(emailInput).toHaveAttribute('id', 'email');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: i18n.t('auth:login.showPassword') });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: i18n.t('auth:login.hidePassword') })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: i18n.t('auth:login.forgotPassword') }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows error summary and focuses first invalid input on empty submit', async () => {
    renderLogin();

    const submitBtn = screen.getByRole('button', { name: i18n.t('auth:login.submit') });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getAllByRole('alert')[0]).toHaveTextContent(
        i18n.t('auth:login.errorSummaryTitle'),
      );
    });
    expect(screen.getByLabelText(/email/i)).toHaveFocus();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('locks submit button while request is pending and navigates by role on success', async () => {
    let resolveLogin!: (value: unknown) => void;
    mockLogin.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        }),
    );

    renderLogin();

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'seller@gmail.com' } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'secret123' } });

    const submitBtn = screen.getByRole('button', { name: i18n.t('auth:login.submit') });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledTimes(1);
    });
    expect(submitBtn).toBeDisabled();
    expect(submitBtn).toHaveAttribute('aria-busy', 'true');

    await act(async () => {
      resolveLogin({
        user: {
          id: 'u-1',
          email: 'seller@gmail.com',
          fullName: 'Seller User',
          role: Role.SELLER,
        },
        accessToken: 'token-1',
        refreshToken: 'refresh-1',
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Seller Route')).toBeInTheDocument();
    });
  });
});
