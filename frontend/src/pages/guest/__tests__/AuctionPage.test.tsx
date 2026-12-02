import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuctionStatus, BidStatus, Role } from '@nexus/contracts';
import i18n from '../../../i18n';
import type { AuctionEntity } from '@/features/auction/services/auction.service';

const mockGetAuctionDetailApi = vi.fn();
const mockGetAuctionsApi = vi.fn();
const mockGetAuctionIntroShowcaseApi = vi.fn();
const mockCheckBuyerEligibilityApi = vi.fn();
const mockPlaceBidApi = vi.fn();
const mockCreateAuctionSocket = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('@/features/auction/services/auction.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/auction/services/auction.service')>();
  return {
    ...actual,
    getAuctionDetailApi: (...args: unknown[]) => mockGetAuctionDetailApi(...args),
    getAuctionsApi: (...args: unknown[]) => mockGetAuctionsApi(...args),
    getAuctionIntroShowcaseApi: (...args: unknown[]) => mockGetAuctionIntroShowcaseApi(...args),
    checkBuyerEligibilityApi: (...args: unknown[]) => mockCheckBuyerEligibilityApi(...args),
    placeBidApi: (...args: unknown[]) => mockPlaceBidApi(...args),
    createAuctionSocket: (...args: unknown[]) => mockCreateAuctionSocket(...args),
  };
});

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'buyer-1',
      fullName: 'Alice Buyer',
      email: 'alice@example.com',
      role: Role.BUYER,
      isSellerActive: false,
      currentMode: 'BUYER',
    },
    storedUser: null,
    token: 'test-token',
    isAuthenticated: true,
    isLoading: false,
    isAdmin: false,
    isStaff: false,
    isSeller: false,
    activeMode: 'BUYER',
    switchActiveMode: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    refreshProfile: vi.fn(),
    setProfile: vi.fn(),
  }),
}));

vi.mock('../../../components/ToastNotification', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    dismiss: vi.fn(),
  }),
}));

vi.mock('../../../components/ToastNotification/useToast', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    dismiss: vi.fn(),
  }),
}));

import AuctionPage from '../AuctionPage';

type Handler = (...args: unknown[]) => void;

function createMockSocketClient() {
  const socketHandlers = new Map<string, Handler[]>();
  const ioHandlers = new Map<string, Handler[]>();
  let onBidPlacedCb: Handler | null = null;
  let onTimeExtendedCb: Handler | null = null;

  const client = {
    socket: {
      on: (event: string, cb: Handler) => {
        socketHandlers.set(event, [...(socketHandlers.get(event) ?? []), cb]);
      },
      off: (event: string, cb: Handler) => {
        socketHandlers.set(
          event,
          (socketHandlers.get(event) ?? []).filter((fn) => fn !== cb),
        );
      },
      io: {
        on: (event: string, cb: Handler) => {
          ioHandlers.set(event, [...(ioHandlers.get(event) ?? []), cb]);
        },
        off: (event: string, cb: Handler) => {
          ioHandlers.set(
            event,
            (ioHandlers.get(event) ?? []).filter((fn) => fn !== cb),
          );
        },
      },
    },
    joinRoom: vi.fn(),
    leaveRoom: vi.fn(),
    onAuctionStarted: vi.fn(),
    onBidPlaced: (cb: Handler) => {
      onBidPlacedCb = cb;
    },
    onTimeExtended: (cb: Handler) => {
      onTimeExtendedCb = cb;
    },
    disconnect: vi.fn(),
    emitSocket: (event: string, ...args: unknown[]) => {
      for (const fn of socketHandlers.get(event) ?? []) fn(...args);
    },
    emitIo: (event: string, ...args: unknown[]) => {
      for (const fn of ioHandlers.get(event) ?? []) fn(...args);
    },
    emitBidPlaced: (payload: unknown) => {
      onBidPlacedCb?.(payload);
    },
    emitTimeExtended: (payload: unknown) => {
      onTimeExtendedCb?.(payload);
    },
  };

  return client;
}

const makeAuction = (): AuctionEntity => ({
  id: 'auction-1',
  title: 'Heritage Chronograph Session',
  description: 'Curated collectors auction',
  status: AuctionStatus.ACTIVE,
  startTime: new Date(Date.now() - 600_000).toISOString(),
  endTime: new Date(Date.now() + 600_000).toISOString(),
  originalEndTime: new Date(Date.now() + 600_000).toISOString(),
  startingPrice: 10000000,
  bidIncrement: 500000,
  currentHighestBid: 12000000,
  currentHighestBidderId: 'buyer-2',
  totalBidsCount: 1,
  isExtended: false,
  minBuyerReputation: 40,
  minSellerReputation: 50,
  items: [
    {
      id: 'lot-1',
      lotNumber: 1,
      title: 'Chronograph Lot One',
      startingPrice: 10000000,
      bidIncrement: 500000,
      currentHighestBid: 12000000,
      currentHighestBidderId: 'buyer-2',
      totalBidsCount: 1,
      images: ['/uploads/watch-1.jpg'],
      bids: [
        {
          id: 'bid-1',
          auctionItemId: 'lot-1',
          bidAmount: 12000000,
          status: BidStatus.ACCEPTED,
          placedAt: new Date(Date.now() - 60_000).toISOString(),
          bidder: { id: 'buyer-2', fullName: 'Bob Bidder' },
        },
      ],
    },
  ],
  bids: [],
});

function RouteNavButton({ to, label }: { to: string; label: string }) {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(to)}>
      {label}
    </button>
  );
}

function renderAuctionPage(path = '/auction/auction-1') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/auction/:id"
          element={
            <>
              <RouteNavButton to="/auction/auction-2" label="Go to auction 2" />
              <AuctionPage />
            </>
          }
        />
        <Route path="/auction" element={<AuctionPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AuctionPage', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.clearAllMocks();
    mockGetAuctionsApi.mockResolvedValue({ items: [] });
    mockGetAuctionIntroShowcaseApi.mockResolvedValue({ isIntroActive: false });
    mockCheckBuyerEligibilityApi.mockResolvedValue({
      isEligible: true,
      isFlaggedViewOnly: false,
      currentScore: 85,
      requiredScore: 40,
    });
  });

  it('renders layout skeleton while loading', () => {
    mockGetAuctionDetailApi.mockImplementation(() => new Promise(() => {}));
    mockCreateAuctionSocket.mockReturnValue(createMockSocketClient());

    renderAuctionPage();
    expect(screen.getByRole('status', { name: 'Loading live auction room' })).toBeInTheDocument();
  });

  it('renders EmptyState when no auctions are available', async () => {
    mockGetAuctionDetailApi.mockResolvedValue(null);
    mockCreateAuctionSocket.mockReturnValue(createMockSocketClient());

    renderAuctionPage('/auction');

    expect(await screen.findByText('No live auctions open right now')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/');
  });

  it('shows friendly reconnection and disconnected banners on socket lifecycle events and clears on reconnect', async () => {
    const socketMock = createMockSocketClient();
    const freshAuction = makeAuction();
    mockGetAuctionDetailApi.mockResolvedValue(freshAuction);
    mockCreateAuctionSocket.mockReturnValue(socketMock);

    renderAuctionPage();
    await screen.findByRole('heading', { name: 'Chronograph Lot One' });

    act(() => {
      socketMock.emitSocket('disconnect', 'transport close');
    });
    expect(screen.getByText('Reconnecting to live bidding updates…')).toBeInTheDocument();

    act(() => {
      socketMock.emitIo('reconnect_failed');
    });
    expect(
      screen.getByText('Live updates were interrupted. Refresh the page to stay in sync.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh page' })).toBeInTheDocument();

    act(() => {
      socketMock.emitSocket('connect');
    });
    await waitFor(() => {
      expect(
        screen.queryByText('Live updates were interrupted. Refresh the page to stay in sync.'),
      ).not.toBeInTheDocument();
    });
  });

  it('updates active lot price and leader on matching onBidPlaced and guards other lots', async () => {
    const socketMock = createMockSocketClient();
    mockGetAuctionDetailApi.mockResolvedValue(makeAuction());
    mockCreateAuctionSocket.mockReturnValue(socketMock);

    renderAuctionPage();
    await screen.findByRole('heading', { name: 'Chronograph Lot One' });

    act(() => {
      socketMock.emitBidPlaced({
        bidId: 'bid-other',
        auctionItemId: 'lot-999',
        bidAmount: 99000000,
        bidderId: 'buyer-9',
        bidderName: 'Other Lot Bidder',
        placedAt: new Date().toISOString(),
        totalBidsCount: 5,
      });
    });

    expect(screen.queryByText('Other Lot Bidder')).not.toBeInTheDocument();

    act(() => {
      socketMock.emitBidPlaced({
        bidId: 'bid-2',
        auctionItemId: 'lot-1',
        bidAmount: 13500000,
        bidderId: 'buyer-1',
        bidderName: 'Alice Buyer',
        placedAt: new Date().toISOString(),
        totalBidsCount: 2,
      });
    });

    expect(screen.getByText('You are currently leading')).toBeInTheDocument();
    expect(screen.getByText('2 bids')).toBeInTheDocument();
  });

  it('increments countdown and fires toast on onTimeExtended', async () => {
    const socketMock = createMockSocketClient();
    mockGetAuctionDetailApi.mockResolvedValue(makeAuction());
    mockCreateAuctionSocket.mockReturnValue(socketMock);

    renderAuctionPage();
    await screen.findByRole('heading', { name: 'Chronograph Lot One' });

    act(() => {
      socketMock.emitTimeExtended({
        auctionId: 'auction-1',
        extendedBySeconds: 120,
        newEndTime: new Date(Date.now() + 720_000).toISOString(),
      });
    });

    expect(mockToastSuccess).toHaveBeenCalledWith(
      'Auction extended by 120 seconds due to a last-minute bid.',
    );
    expect(screen.getByText('Extended by 2 min')).toBeInTheDocument();
  });

  it('copies room link via clipboard and handles clipboard errors with toast without alert()', async () => {
    const socketMock = createMockSocketClient();
    mockGetAuctionDetailApi.mockResolvedValue(makeAuction());
    mockCreateAuctionSocket.mockReturnValue(socketMock);

    const writeTextMock = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    renderAuctionPage();
    await screen.findByRole('heading', { name: 'Chronograph Lot One' });

    const shareButton = screen.getByRole('button', { name: 'Share auction link' });
    fireEvent.click(shareButton);
    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('Auction room link copied!');
    });

    fireEvent.click(shareButton);
    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        'Unable to copy the auction link. Please copy it from your browser address bar.',
      );
    });
  });

  it('resets selectedLotIndex and room UI state when navigating from /auction/auction-1 to /auction/auction-2', async () => {
    const socket1 = createMockSocketClient();
    const socket2 = createMockSocketClient();
    mockCreateAuctionSocket.mockReturnValueOnce(socket1).mockReturnValueOnce(socket2);

    const auction1: AuctionEntity = {
      ...makeAuction(),
      id: 'auction-1',
      title: 'Auction One',
      items: [
        {
          id: 'a1-lot-1',
          lotNumber: 1,
          title: 'A1 Lot 1',
          startingPrice: 10000000,
          bidIncrement: 500000,
          currentHighestBid: 10000000,
          totalBidsCount: 0,
          images: [],
        },
        {
          id: 'a1-lot-2',
          lotNumber: 2,
          title: 'A1 Lot 2',
          startingPrice: 20000000,
          bidIncrement: 500000,
          currentHighestBid: 20000000,
          totalBidsCount: 0,
          images: [],
        },
      ],
    };

    const auction2: AuctionEntity = {
      ...makeAuction(),
      id: 'auction-2',
      title: 'Auction Two',
      items: [
        {
          id: 'a2-lot-1',
          lotNumber: 1,
          title: 'A2 Lot 1',
          startingPrice: 30000000,
          bidIncrement: 500000,
          currentHighestBid: 30000000,
          totalBidsCount: 0,
          images: [],
        },
        {
          id: 'a2-lot-2',
          lotNumber: 2,
          title: 'A2 Lot 2',
          startingPrice: 40000000,
          bidIncrement: 500000,
          currentHighestBid: 40000000,
          totalBidsCount: 0,
          images: [],
        },
      ],
    };

    mockGetAuctionDetailApi.mockImplementation(async (auctionId: string) => {
      if (auctionId === 'auction-2') return auction2;
      return auction1;
    });

    renderAuctionPage('/auction/auction-1');
    await screen.findByRole('heading', { name: 'A1 Lot 1' });

    fireEvent.click(screen.getByRole('button', { name: /A1 Lot 2/i }));
    expect(screen.getByRole('heading', { name: 'A1 Lot 2' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Go to auction 2' }));
    await screen.findByRole('heading', { name: 'A2 Lot 1' });
    expect(screen.queryByRole('heading', { name: 'A2 Lot 2' })).not.toBeInTheDocument();
  });

  it('updates active lot price without reverting when onBidPlaced omits auctionItemId', async () => {
    const socketMock = createMockSocketClient();
    mockGetAuctionDetailApi.mockResolvedValue(makeAuction());
    mockCreateAuctionSocket.mockReturnValue(socketMock);

    renderAuctionPage();
    await screen.findByRole('heading', { name: 'Chronograph Lot One' });

    act(() => {
      socketMock.emitBidPlaced({
        bidId: 'bid-legacy',
        auctionItemId: undefined,
        bidAmount: 15000000,
        bidderId: 'buyer-3',
        bidderName: 'Charlie',
        placedAt: new Date().toISOString(),
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/15,000,000/)).toBeInTheDocument();
    });
    expect(screen.queryByText('₫12,000,000')).not.toBeInTheDocument();
  });

  it('treats explicit currentHighestBidderId as authoritative over stale topLotBid', async () => {
    const socketMock = createMockSocketClient();
    const staleAuction: AuctionEntity = {
      ...makeAuction(),
      currentHighestBidderId: 'buyer-2',
      items: [
        {
          id: 'lot-1',
          lotNumber: 1,
          title: 'Chronograph Lot One',
          startingPrice: 10000000,
          bidIncrement: 500000,
          currentHighestBid: 12000000,
          currentHighestBidderId: 'buyer-2',
          totalBidsCount: 2,
          images: [],
          bids: [
            {
              id: 'bid-stale',
              auctionItemId: 'lot-1',
              bidAmount: 11500000,
              status: BidStatus.ACCEPTED,
              placedAt: new Date().toISOString(),
              bidder: { id: 'buyer-1', fullName: 'Alice Buyer' },
            },
          ],
        },
      ],
    };

    mockGetAuctionDetailApi.mockResolvedValue(staleAuction);
    mockCreateAuctionSocket.mockReturnValue(socketMock);

    renderAuctionPage();
    await screen.findByRole('heading', { name: 'Chronograph Lot One' });

    expect(screen.queryByText('You are currently leading')).not.toBeInTheDocument();
    expect(screen.getByText('You have been outbid')).toBeInTheDocument();
  });

  it('isolates per-lot totalBidsCount when onBidPlaced omits totalBidsCount', async () => {
    const socketMock = createMockSocketClient();
    const multiLotAuction: AuctionEntity = {
      ...makeAuction(),
      totalBidsCount: 3,
      items: [
        {
          id: 'lot-1',
          lotNumber: 1,
          title: 'Lot One',
          startingPrice: 10000000,
          bidIncrement: 500000,
          currentHighestBid: 12000000,
          currentHighestBidderId: 'buyer-2',
          totalBidsCount: 3,
          images: [],
          bids: [],
        },
        {
          id: 'lot-2',
          lotNumber: 2,
          title: 'Lot Two',
          startingPrice: 15000000,
          bidIncrement: 500000,
          currentHighestBid: 0,
          totalBidsCount: 0,
          images: [],
          bids: [],
        },
      ],
      bids: [
        {
          id: 'b-1',
          auctionItemId: 'lot-1',
          bidAmount: 10000000,
          status: BidStatus.ACCEPTED,
          placedAt: new Date(Date.now() - 30_000).toISOString(),
          bidder: { id: 'buyer-2', fullName: 'Bob Bidder' },
        },
        {
          id: 'b-2',
          auctionItemId: 'lot-1',
          bidAmount: 11000000,
          status: BidStatus.ACCEPTED,
          placedAt: new Date(Date.now() - 20_000).toISOString(),
          bidder: { id: 'buyer-3', fullName: 'Charlie' },
        },
        {
          id: 'b-3',
          auctionItemId: 'lot-1',
          bidAmount: 12000000,
          status: BidStatus.ACCEPTED,
          placedAt: new Date(Date.now() - 10_000).toISOString(),
          bidder: { id: 'buyer-2', fullName: 'Bob Bidder' },
        },
      ],
    };

    mockGetAuctionDetailApi.mockResolvedValue(multiLotAuction);
    mockCreateAuctionSocket.mockReturnValue(socketMock);

    renderAuctionPage();
    await screen.findByRole('heading', { name: 'Lot One' });

    fireEvent.click(screen.getByRole('button', { name: /Lot Two/i }));
    await screen.findByRole('heading', { name: 'Lot Two' });

    act(() => {
      socketMock.emitBidPlaced({
        bidId: 'b-4',
        auctionItemId: 'lot-2',
        bidAmount: 15000000,
        bidderId: 'buyer-3',
        bidderName: 'Charlie',
        placedAt: new Date().toISOString(),
      });
    });

    expect(screen.getByText('1 bids')).toBeInTheDocument();
    expect(screen.queryByText('4 bids')).not.toBeInTheDocument();
  });

  it('keeps bid confirmation dialog open when placeBidApi fails and allows retry', async () => {
    const socketMock = createMockSocketClient();
    mockGetAuctionDetailApi.mockResolvedValue(makeAuction());
    mockCreateAuctionSocket.mockReturnValue(socketMock);
    mockPlaceBidApi
      .mockRejectedValueOnce(new Error('Insufficient wallet balance'))
      .mockResolvedValueOnce({
        bidId: 'bid-new',
        bidAmount: 12500000,
        currentHighestBid: 12500000,
        totalBidsCount: 2,
      });

    renderAuctionPage();
    await screen.findByRole('heading', { name: 'Chronograph Lot One' });

    fireEvent.click(screen.getByRole('button', { name: 'Place Bid Now' }));
    expect(screen.getByRole('dialog', { name: 'Confirm Auction Bid' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Lock Deposit and Place Bid' }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalled();
    });

    expect(screen.getByRole('dialog', { name: 'Confirm Auction Bid' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Lock Deposit and Place Bid' }));

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalled();
      expect(screen.queryByRole('dialog', { name: 'Confirm Auction Bid' })).not.toBeInTheDocument();
    });
  });

  it('recalculates timeLeft from refreshed auction endTime on socket reconnect', async () => {
    const socketMock = createMockSocketClient();
    const initialAuction = makeAuction();
    const extendedAuction: AuctionEntity = {
      ...initialAuction,
      endTime: new Date(Date.now() + 3600_000).toISOString(),
    };

    mockGetAuctionDetailApi
      .mockResolvedValueOnce(initialAuction)
      .mockResolvedValueOnce(extendedAuction);
    mockCreateAuctionSocket.mockReturnValue(socketMock);

    renderAuctionPage();
    await screen.findByRole('heading', { name: 'Chronograph Lot One' });

    act(() => {
      socketMock.emitSocket('disconnect', 'transport close');
    });

    act(() => {
      socketMock.emitSocket('connect');
    });

    await waitFor(() => {
      expect(mockGetAuctionDetailApi).toHaveBeenCalledTimes(2);
      expect(screen.getByText(/^00:59:/)).toBeInTheDocument();
    });
  });
});
