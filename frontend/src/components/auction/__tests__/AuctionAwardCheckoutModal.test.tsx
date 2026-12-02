import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import type { AuctionAwardItem } from '@/features/auction/services/auction.service';
import { DEFAULT_IMAGE_FALLBACK } from '../../common/SafeImage';

const mockGetAddresses = vi.fn();
const mockGetBuyerWalletApi = vi.fn();
const mockQuoteAuctionAwardApi = vi.fn();
const mockCheckoutAuctionAwardApi = vi.fn();
const mockNavigate = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/features/account/services/address', () => ({
  getAddresses: (...args: unknown[]) => mockGetAddresses(...args),
}));

vi.mock('@/features/wallet/services/wallet.service', () => ({
  getBuyerWalletApi: (...args: unknown[]) => mockGetBuyerWalletApi(...args),
}));

vi.mock('@/features/auction/services/auction.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/auction/services/auction.service')>();
  return {
    ...actual,
    quoteAuctionAwardApi: (...args: unknown[]) => mockQuoteAuctionAwardApi(...args),
    checkoutAuctionAwardApi: (...args: unknown[]) => mockCheckoutAuctionAwardApi(...args),
  };
});

vi.mock('../../ToastNotification/useToast', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: vi.fn(),
    dismiss: vi.fn(),
  }),
}));

import AuctionAwardCheckoutModal from '../AuctionAwardCheckoutModal';

const sampleAward: AuctionAwardItem = {
  id: 'award-1',
  auctionId: 'auction-1',
  auctionItemId: 'lot-1',
  tier: 'PRIMARY_WINNER',
  status: 'PENDING_PAYMENT',
  offerAmount: 10000000,
  depositAmount: 3000000,
  expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  auctionItem: {
    id: 'lot-1',
    title: 'Curated Bronze Sculpture',
    images: [],
  },
  auction: {
    id: 'auction-1',
    title: 'Fine Art Session',
  },
} as unknown as AuctionAwardItem;

const sampleAddress = {
  id: 'addr-1',
  recipientName: 'Alice Nguyen',
  phone: '0901234567',
  street: '123 Le Loi',
  ward: 'Ben Nghe',
  district: 'District 1',
  city: 'Ho Chi Minh City',
  isDefault: true,
};

const secondAddress = {
  id: 'addr-2',
  recipientName: 'Bob Tran',
  phone: '0907654321',
  street: '456 Nguyen Hue',
  ward: 'Ben Nghe',
  district: 'District 1',
  city: 'Ho Chi Minh City',
  isDefault: false,
};

describe('AuctionAwardCheckoutModal', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.clearAllMocks();
    mockGetAddresses.mockResolvedValue([sampleAddress]);
    mockQuoteAuctionAwardApi.mockResolvedValue({
      offerAmount: 10000000,
      depositAmount: 3000000,
      remainingProductAmount: 7000000,
      shippingFee: 50000,
      dueNow: 7050000,
    });
  });

  it('renders SafeImage fallback and disables checkout when wallet balance is insufficient', async () => {
    mockGetBuyerWalletApi.mockResolvedValue({ balance: 1000000 });

    render(
      <MemoryRouter>
        <AuctionAwardCheckoutModal
          award={sampleAward}
          isOpen
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      </MemoryRouter>,
    );

    const img = await screen.findByRole('img', { name: 'Curated Bronze Sculpture' });
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Top up wallet now' })).toBeInTheDocument();
    });

    const payBtn = screen.getByRole('button', { name: /Confirm and pay/i });
    expect(payBtn).toBeDisabled();
    expect(payBtn).toHaveClass('tabular-nums');
  });

  it('guards against double-submit and redirects to created order on success', async () => {
    mockGetBuyerWalletApi.mockResolvedValue({ balance: 20000000 });
    let resolveCheckout!: (val: { id: string }) => void;
    mockCheckoutAuctionAwardApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCheckout = resolve;
        }),
    );

    const onClose = vi.fn();
    const onSuccess = vi.fn();

    render(
      <MemoryRouter>
        <AuctionAwardCheckoutModal
          award={sampleAward}
          isOpen
          onClose={onClose}
          onSuccess={onSuccess}
        />
      </MemoryRouter>,
    );

    const payBtn = await screen.findByRole('button', { name: /Confirm and pay/i });
    await waitFor(() => {
      expect(payBtn).toBeEnabled();
    });

    fireEvent.click(payBtn);
    fireEvent.click(payBtn);

    expect(mockCheckoutAuctionAwardApi).toHaveBeenCalledTimes(1);
    expect(mockCheckoutAuctionAwardApi).toHaveBeenCalledWith('award-1', { addressId: 'addr-1' });
    expect(screen.getByRole('button', { name: 'Processing...' })).toBeDisabled();

    await act(async () => {
      resolveCheckout({ id: 'order-99' });
    });

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalled();
      expect(onSuccess).toHaveBeenCalledWith('order-99');
      expect(onClose).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/buyer/orders/order-99');
    });
  });

  it('discards stale out-of-order address quote responses so previous address never overwrites active quote', async () => {
    mockGetAddresses.mockResolvedValue([sampleAddress, secondAddress]);
    mockGetBuyerWalletApi.mockResolvedValue({ balance: 20000000 });

    const addr1Resolvers: Array<(val: unknown) => void> = [];
    const addr2Resolvers: Array<(val: unknown) => void> = [];

    mockQuoteAuctionAwardApi.mockImplementation((_awardId: string, body: { addressId: string }) => {
      return new Promise((resolve) => {
        if (body.addressId === 'addr-1') {
          addr1Resolvers.push(resolve);
        } else {
          addr2Resolvers.push(resolve);
        }
      });
    });

    render(
      <MemoryRouter>
        <AuctionAwardCheckoutModal
          award={sampleAward}
          isOpen
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      </MemoryRouter>,
    );

    await screen.findByText('Bob Tran');
    expect(addr1Resolvers).toHaveLength(1);

    // Switch to addr-2, then immediately switch back to addr-1 before addr-2 resolves
    const radios = screen.getAllByRole('radio');
    fireEvent.click(radios[1]);
    await waitFor(() => {
      expect(addr2Resolvers).toHaveLength(1);
    });

    fireEvent.click(radios[0]);
    await waitFor(() => {
      expect(addr1Resolvers).toHaveLength(2);
    });

    // Resolve latest addr-1 request first
    await act(async () => {
      addr1Resolvers[1]({
        offerAmount: 10000000,
        depositAmount: 3000000,
        remainingProductAmount: 7000000,
        shippingFee: 20000,
        dueNow: 7020000,
      });
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /7,020,000/i })).toBeEnabled();
    });

    // Stale addr-2 resolves last with a different fee -> must be ignored
    await act(async () => {
      addr2Resolvers[0]({
        offerAmount: 10000000,
        depositAmount: 3000000,
        remainingProductAmount: 7000000,
        shippingFee: 99000,
        dueNow: 7099000,
      });
    });

    expect(radios[0]).toBeChecked();
    expect(screen.getByRole('button', { name: /7,020,000/i })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /7,099,000/i })).not.toBeInTheDocument();
  });

  it('clears stale quote and disables Pay button when quoteAuctionAwardApi fails for newly selected address', async () => {
    mockGetAddresses.mockResolvedValue([sampleAddress, secondAddress]);
    mockGetBuyerWalletApi.mockResolvedValue({ balance: 20000000 });

    mockQuoteAuctionAwardApi
      .mockResolvedValueOnce({
        offerAmount: 10000000,
        depositAmount: 3000000,
        remainingProductAmount: 7000000,
        shippingFee: 30000,
        dueNow: 7030000,
      })
      .mockRejectedValueOnce(new Error('Shipping service unavailable'));

    render(
      <MemoryRouter>
        <AuctionAwardCheckoutModal
          award={sampleAward}
          isOpen
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /7,030,000/i })).toBeEnabled();
    });

    const radios = screen.getAllByRole('radio');
    fireEvent.click(radios[1]);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Unable to fetch shipping quote.');
    });

    const payBtn = screen.getByRole('button', { name: /Confirm and pay/i });
    expect(payBtn).toBeDisabled();
    expect(payBtn).not.toHaveTextContent('7,030,000');
  });
});
