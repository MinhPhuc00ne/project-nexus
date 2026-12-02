import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import BuyerWalletPage from '../BuyerWalletPage';

const mockGetBuyerWalletApi = vi.fn();
const mockGetBuyerTransactionsApi = vi.fn();
const mockGetBuyerWithdrawalsApi = vi.fn();

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'buyer-wallet-1',
      email: 'buyer@nexus.test',
      fullName: 'Nguyen Van A',
      role: Role.BUYER,
      bankName: 'Vietcombank',
      accountNumber: '1234567890',
      accountHolderName: 'NGUYEN VAN A',
    },
    refreshProfile: vi.fn(),
    setProfile: vi.fn(),
  }),
}));

vi.mock('@/features/auth/services/auth', () => ({
  getStoredToken: () => null,
}));

vi.mock('@/features/wallet/services/wallet.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/wallet/services/wallet.service')>();
  return {
    ...actual,
    getBuyerWalletApi: (...args: unknown[]) => mockGetBuyerWalletApi(...args),
    getBuyerTransactionsApi: (...args: unknown[]) => mockGetBuyerTransactionsApi(...args),
    getBuyerWithdrawalsApi: (...args: unknown[]) => mockGetBuyerWithdrawalsApi(...args),
  };
});

function renderWalletPage() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <BuyerWalletPage />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('BuyerWalletPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('renders loading skeletons, tabular-nums balances, and M1 dialogs for top-up and withdrawal', async () => {
    let resolveWallet!: (val: unknown) => void;
    mockGetBuyerWalletApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveWallet = resolve;
        }),
    );
    mockGetBuyerTransactionsApi.mockResolvedValue({ items: [] });
    mockGetBuyerWithdrawalsApi.mockResolvedValue({ items: [] });

    const { container } = renderWalletPage();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    await act(async () => {
      resolveWallet({
        id: 'wlt-1',
        userId: 'buyer-wallet-1',
        balance: 1500000,
        lockedBalance: 250000,
        currency: 'VND',
        transactions: [],
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/1[.,]500[.,]000/)).toBeInTheDocument();
    });

    const balanceNode = screen.getByText(/1[.,]500[.,]000/);
    expect(balanceNode.className).toContain('tabular-nums');

    fireEvent.click(screen.getByRole('button', { name: i18n.t('buyer:walletPage.topUpButton') }));
    expect(
      screen.getByRole('dialog', { name: i18n.t('common:walletTopUp.title') }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: i18n.t('common:walletTopUp.cancel') }));

    fireEvent.click(
      screen.getAllByRole('button', { name: i18n.t('buyer:walletPage.withdrawButton') })[0],
    );
    expect(
      screen.getByRole('dialog', { name: i18n.t('buyer:walletPage.withdrawalTitle') }),
    ).toBeInTheDocument();
  });
});
