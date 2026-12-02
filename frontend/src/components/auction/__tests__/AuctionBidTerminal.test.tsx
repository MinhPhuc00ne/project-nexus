import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuctionStatus } from '@nexus/contracts';
import i18n from '../../../i18n';
import type {
  AuctionEntity,
  AuctionConsignmentItem,
} from '@/features/auction/services/auction.service';
import AuctionBidTerminal from '../AuctionBidTerminal';

const baseAuction: AuctionEntity = {
  id: 'auction-123',
  title: 'Collector Timepiece Auction',
  description: 'Rare curated watch',
  status: AuctionStatus.ACTIVE,
  startTime: new Date(Date.now() - 3600_000).toISOString(),
  endTime: new Date(Date.now() + 3600_000).toISOString(),
  originalEndTime: new Date(Date.now() + 3600_000).toISOString(),
  startingPrice: 10000000,
  bidIncrement: 500000,
  currentHighestBid: 12000000,
  totalBidsCount: 4,
  isExtended: false,
  items: [],
  bids: [],
};

const baseLot: AuctionConsignmentItem = {
  id: 'lot-1',
  lotNumber: 1,
  title: 'Vintage Chronograph',
  startingPrice: 10000000,
  bidIncrement: 500000,
  currentHighestBid: 12000000,
  totalBidsCount: 4,
  images: [],
};

describe('AuctionBidTerminal', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders tabular-nums countdown and currency, and switches between Leading and Outbid banners', () => {
    const { rerender } = render(
      <AuctionBidTerminal
        auction={baseAuction}
        selectedItem={baseLot}
        timeLeft={125}
        currentPrice={12000000}
        leadingBidder="Alice You"
        onBidSuccess={vi.fn()}
        totalBidsCount={4}
        isCurrentUserLeading
        hasCurrentUserBid
      />,
    );

    expect(screen.getByText('00:02:05')).toHaveClass('tabular-nums');
    expect(screen.getByText('You are currently leading')).toBeInTheDocument();

    rerender(
      <AuctionBidTerminal
        auction={baseAuction}
        selectedItem={baseLot}
        timeLeft={125}
        currentPrice={12500000}
        leadingBidder="Bob"
        onBidSuccess={vi.fn()}
        totalBidsCount={5}
        isCurrentUserLeading={false}
        hasCurrentUserBid
      />,
    );

    expect(screen.getByText('You have been outbid')).toBeInTheDocument();
    const rebidBtn = screen.getByRole('button', { name: /Bid .*13,000,000/i });
    fireEvent.click(rebidBtn);
    expect(screen.getByLabelText('Custom bid amount in VND')).toHaveValue('13,000,000');
    expect(screen.getByText('VND')).toBeInTheDocument();
  });

  it('surfaces plain-language anti-sniping callout and extended badge when active', () => {
    render(
      <AuctionBidTerminal
        auction={{ ...baseAuction, isExtended: true }}
        selectedItem={baseLot}
        timeLeft={90}
        currentPrice={12000000}
        leadingBidder="Bob"
        onBidSuccess={vi.fn()}
      />,
    );

    expect(screen.getByText('Fair closing time protection')).toBeInTheDocument();
    expect(
      screen.getByText(/automatically adds 2 minutes so every bidder has a fair chance/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Extended by 2 min')).toBeInTheDocument();
  });

  it('locks bid submission in Dialog until async onBidSuccess resolves', async () => {
    let resolveBid!: () => void;
    const onBidSuccess = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveBid = resolve;
        }),
    );

    render(
      <AuctionBidTerminal
        auction={baseAuction}
        selectedItem={baseLot}
        timeLeft={600}
        currentPrice={12000000}
        leadingBidder="Bob"
        onBidSuccess={onBidSuccess}
        totalBidsCount={4}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Place Bid Now' }));
    expect(screen.getByRole('dialog', { name: 'Confirm Auction Bid' })).toBeInTheDocument();

    const confirmBtn = screen.getByRole('button', { name: 'Lock Deposit and Place Bid' });
    fireEvent.click(confirmBtn);
    fireEvent.click(confirmBtn);

    expect(onBidSuccess).toHaveBeenCalledTimes(1);
    expect(onBidSuccess).toHaveBeenCalledWith(12500000);
    expect(screen.getByRole('button', { name: 'Placing bid…' })).toBeDisabled();

    await act(async () => {
      resolveBid();
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Confirm Auction Bid' })).not.toBeInTheDocument();
    });
  });

  it('requires ConfirmDialog confirmation for high-value jump bids', async () => {
    const onBidSuccess = vi.fn().mockResolvedValue(undefined);
    render(
      <AuctionBidTerminal
        auction={baseAuction}
        selectedItem={baseLot}
        timeLeft={600}
        currentPrice={12000000}
        leadingBidder="Bob"
        onBidSuccess={onBidSuccess}
        totalBidsCount={4}
      />,
    );

    // Select +10x increment (12,000,000 + 5,000,000 = 17,000,000 >= 12,500,000 + 2,500,000)
    const quickButtons = screen.getAllByRole('button', { pressed: false });
    fireEvent.click(quickButtons[2]);

    fireEvent.click(screen.getByRole('button', { name: 'Place Bid Now' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lock Deposit and Place Bid' }));

    expect(screen.getByRole('dialog', { name: 'Confirm High-Value Bid' })).toBeInTheDocument();
    expect(onBidSuccess).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm High Bid' }));

    await waitFor(() => {
      expect(onBidSuccess).toHaveBeenCalledWith(17000000);
    });
  });

  it('disables bidding in SCHEDULED, ENDED, view-only, and empty-session states', () => {
    const { rerender } = render(
      <AuctionBidTerminal
        auction={{ ...baseAuction, status: AuctionStatus.SCHEDULED }}
        selectedItem={baseLot}
        timeLeft={600}
        currentPrice={0}
        leadingBidder="No bids yet"
        onBidSuccess={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Not Open Yet' })).toBeDisabled();

    rerender(
      <AuctionBidTerminal
        auction={{ ...baseAuction, status: AuctionStatus.ENDED }}
        selectedItem={baseLot}
        timeLeft={0}
        currentPrice={12000000}
        leadingBidder="Bob"
        onBidSuccess={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Auction Ended' })).toBeDisabled();

    rerender(
      <AuctionBidTerminal
        auction={baseAuction}
        selectedItem={baseLot}
        timeLeft={600}
        currentPrice={12000000}
        leadingBidder="Bob"
        isFlaggedViewOnly
        onBidSuccess={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'View-Only' })).toBeDisabled();

    rerender(
      <AuctionBidTerminal
        auction={baseAuction}
        selectedItem={null}
        timeLeft={600}
        currentPrice={0}
        leadingBidder="No bids yet"
        hasItems={false}
        onBidSuccess={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'No Item Available for Bidding' })).toBeDisabled();
  });

  it('allows clean Backspace editing in vi locale without trailing currency symbol trapping input', async () => {
    await i18n.changeLanguage('vi');

    render(
      <AuctionBidTerminal
        auction={baseAuction}
        selectedItem={baseLot}
        timeLeft={600}
        currentPrice={12000000}
        leadingBidder="Bob"
        onBidSuccess={vi.fn()}
        totalBidsCount={4}
      />,
    );

    const input = screen.getByLabelText('Nhập mức giá muốn đặt theo VNĐ');
    expect(input).toHaveValue('12.500.000');
    expect(screen.getByText('VNĐ')).toBeInTheDocument();

    // Simulate Backspace deleting the final digit from "12.500.000" -> "12.500.00"
    fireEvent.change(input, { target: { value: '12.500.00' } });
    expect(input).toHaveValue('1.250.000');

    // Clearing the field yields empty string and disables submit
    fireEvent.change(input, { target: { value: '' } });
    expect(input).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Đặt Giá Ngay' })).toBeDisabled();
  });

  it('keeps bid confirmation dialog open without unhandled rejection on failure and allows retry', async () => {
    const unhandledReasons: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandledReasons.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    const onBidSuccess = vi
      .fn()
      .mockRejectedValueOnce(new Error('Insufficient wallet balance'))
      .mockResolvedValueOnce(undefined);

    try {
      render(
        <AuctionBidTerminal
          auction={baseAuction}
          selectedItem={baseLot}
          timeLeft={600}
          currentPrice={12000000}
          leadingBidder="Bob"
          onBidSuccess={onBidSuccess}
          totalBidsCount={4}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Place Bid Now' }));
      const confirmBtn = screen.getByRole('button', { name: 'Lock Deposit and Place Bid' });
      fireEvent.click(confirmBtn);

      await waitFor(() => {
        expect(onBidSuccess).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('button', { name: 'Lock Deposit and Place Bid' })).toBeEnabled();
      });

      // Modal stays open after rejection so the user can retry immediately
      expect(screen.getByRole('dialog', { name: 'Confirm Auction Bid' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Lock Deposit and Place Bid' }));

      await waitFor(() => {
        expect(onBidSuccess).toHaveBeenCalledTimes(2);
        expect(
          screen.queryByRole('dialog', { name: 'Confirm Auction Bid' }),
        ).not.toBeInTheDocument();
      });

      await new Promise((r) => setTimeout(r, 0));
      expect(unhandledReasons).toHaveLength(0);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });
});
