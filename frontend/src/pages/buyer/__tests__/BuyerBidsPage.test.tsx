import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import { DEFAULT_IMAGE_FALLBACK } from '../../../components/common/SafeImage';
import BuyerBidsPage from '../BuyerBidsPage';

const mockGetMyBidsApi = vi.fn();
const mockGetMyAuctionAwardsApi = vi.fn();
const mockRespondSecondChanceAwardApi = vi.fn();
const mockGetBuyerWalletApi = vi.fn();

vi.mock('@/features/auction/services/auction.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/auction/services/auction.service')>();
  return {
    ...actual,
    getMyBidsApi: (...args: unknown[]) => mockGetMyBidsApi(...args),
    getMyAuctionAwardsApi: (...args: unknown[]) => mockGetMyAuctionAwardsApi(...args),
    respondSecondChanceAwardApi: (...args: unknown[]) => mockRespondSecondChanceAwardApi(...args),
  };
});

vi.mock('@/features/wallet/services/wallet.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/wallet/services/wallet.service')>();
  return {
    ...actual,
    getBuyerWalletApi: (...args: unknown[]) => mockGetBuyerWalletApi(...args),
  };
});

const secondChanceAward = {
  id: 'award-2nd-1',
  auctionId: 'auc-1',
  auctionItemId: 'lot-1',
  tier: 'SECOND_CHANCE',
  status: 'AWAITING_ACCEPTANCE',
  depositAmount: 3000000,
  offerAmount: 10000000,
  expiresAt: '2026-12-30T12:00:00Z',
  auction: { id: 'auc-1', title: 'Grand Watch Showcase' },
  auctionItem: { id: 'lot-1', title: 'Vintage Chronograph 1968' },
};

const activeBid = {
  id: 'bid-1',
  bidAmount: 5000000,
  status: 'WINNING',
  auction: {
    id: 'auc-2',
    title: 'Collector Camera Auction',
    status: 'ACTIVE',
    isLeading: true,
    currentHighestBid: 5000000,
    endTime: '2026-12-31T12:00:00Z',
    product: {
      id: 'prod-2',
      title: 'Rangefinder Camera M3',
      basePrice: 3000000,
      images: [],
    },
  },
};

function renderBidsPage() {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/buyer/bids']}>
        <Routes>
          <Route path="/buyer/bids" element={<BuyerBidsPage />} />
          <Route path="/buyer/wallet" element={<div>Wallet Route</div>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('BuyerBidsPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
    mockRespondSecondChanceAwardApi.mockResolvedValue({ status: 'AWAITING_CHECKOUT' });
  });

  it('renders loading skeleton and EmptyState when no bids exist', async () => {
    let resolveBids!: (val: unknown[]) => void;
    mockGetMyBidsApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveBids = resolve;
        }),
    );
    mockGetMyAuctionAwardsApi.mockResolvedValue([]);
    mockGetBuyerWalletApi.mockResolvedValue({ balance: 0, lockedBalance: 0 });

    const { container } = renderBidsPage();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    await act(async () => {
      resolveBids([]);
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('buyer:bidsPage.emptyBidsTitle'))).toBeInTheDocument();
    });
    expect(
      screen.getByRole('link', { name: i18n.t('buyer:bidsPage.joinAuctionNow') }),
    ).toHaveAttribute('href', '/auction');
  });

  it('uses ConfirmDialog for top-up prompt and decline confirmation instead of window.confirm', async () => {
    const windowConfirmSpy = vi.spyOn(window, 'confirm');
    mockGetMyBidsApi.mockResolvedValue([activeBid]);
    mockGetMyAuctionAwardsApi.mockResolvedValue([secondChanceAward]);
    mockGetBuyerWalletApi.mockResolvedValue({ balance: 500000, lockedBalance: 0 });

    renderBidsPage();

    const bidImg = await screen.findByRole('img', { name: 'Rangefinder Camera M3' });
    expect(bidImg).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    // 1. Decline confirmation uses ConfirmDialog
    fireEvent.click(screen.getByRole('button', { name: i18n.t('buyer:bidsPage.decline') }));
    expect(windowConfirmSpy).not.toHaveBeenCalled();

    const declineDialog = screen.getByRole('dialog', {
      name: i18n.t('buyer:bidsPage.declineConfirmTitle'),
    });
    expect(declineDialog).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('buyer:bidsPage.declineConfirmAction') }),
    );
    await waitFor(() => {
      expect(mockRespondSecondChanceAwardApi).toHaveBeenCalledWith('award-2nd-1', false);
    });

    // 2. Insufficient deposit top-up prompt calls respond API first, then uses ConfirmDialog and navigates on confirm
    mockRespondSecondChanceAwardApi.mockResolvedValueOnce({
      ...secondChanceAward,
      status: 'AWAITING_DEPOSIT',
    });
    fireEvent.click(
      await screen.findByRole('button', { name: i18n.t('buyer:bidsPage.confirmBuyDeposit') }),
    );
    expect(windowConfirmSpy).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(mockRespondSecondChanceAwardApi).toHaveBeenCalledWith('award-2nd-1', true);
    });

    const topupDialog = await screen.findByRole('dialog', {
      name: i18n.t('buyer:bidsPage.insufficientDepositTitle'),
    });
    expect(topupDialog).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: i18n.t('buyer:bidsPage.topUpNow') }));
    await waitFor(() => {
      expect(screen.getByText('Wallet Route')).toBeInTheDocument();
    });
    windowConfirmSpy.mockRestore();
  });
});
