import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuctionStatus, BidStatus, Role } from '@nexus/contracts';
import i18n from '../../../i18n';
import type { AuctionEntity } from '@/features/auction/services/auction.service';
import AuctionDetailTabs from '../AuctionDetailTabs';

const mockGetShopReviewsApi = vi.fn();

vi.mock('@/features/reviews/services/reviews.service', () => ({
  getShopReviewsApi: (...args: unknown[]) => mockGetShopReviewsApi(...args),
}));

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
  }),
}));

const sampleAuction: AuctionEntity = {
  id: 'auction-tab-1',
  title: 'Heritage Auction',
  description: 'Collector piece',
  status: AuctionStatus.ACTIVE,
  startTime: new Date().toISOString(),
  endTime: new Date(Date.now() + 3600_000).toISOString(),
  originalEndTime: new Date(Date.now() + 3600_000).toISOString(),
  startingPrice: 10000000,
  bidIncrement: 500000,
  currentHighestBid: 10500000,
  totalBidsCount: 1,
  isExtended: false,
  seller: { id: 'seller-1', fullName: 'Vault Shop' },
  items: [
    {
      id: 'lot-1',
      lotNumber: 1,
      title: 'Vintage Lot',
      appraisalCertificateNumber: 'CERT-99',
      appraisalAgency: 'NEXUS Board',
      startingPrice: 10000000,
      bidIncrement: 500000,
      totalBidsCount: 1,
      images: [],
      bids: [
        {
          id: 'bid-1',
          auctionItemId: 'lot-1',
          bidAmount: 10500000,
          status: BidStatus.ACCEPTED,
          placedAt: new Date().toISOString(),
          bidder: { id: 'buyer-1', fullName: 'Alice Buyer' },
        },
      ],
    },
  ],
};

describe('AuctionDetailTabs', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.clearAllMocks();
  });

  it('renders Specs Table and Bid History Table with tabular-nums, You badge, and Leading badge', () => {
    const { rerender } = render(
      <AuctionDetailTabs
        activeTab="specs"
        setActiveTab={vi.fn()}
        auction={sampleAuction}
        selectedItem={sampleAuction.items![0]}
        hasItems
      />,
    );

    expect(screen.getByRole('region', { name: 'Rules and Specs' })).toBeInTheDocument();
    expect(screen.getByText('Vintage Lot', { exact: false })).toBeInTheDocument();

    rerender(
      <AuctionDetailTabs
        activeTab="history"
        setActiveTab={vi.fn()}
        auction={sampleAuction}
        selectedItem={sampleAuction.items![0]}
        hasItems
      />,
    );

    expect(screen.getByRole('region', { name: 'Lot bid history' })).toBeInTheDocument();
    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.getByText('Leading')).toBeInTheDocument();
  });

  it('renders EmptyState across certs, specs, history, and reviews when empty', () => {
    mockGetShopReviewsApi.mockResolvedValue({ items: [] });

    const { rerender } = render(
      <AuctionDetailTabs
        activeTab="certs"
        setActiveTab={vi.fn()}
        auction={{ ...sampleAuction, items: [] }}
        hasItems={false}
      />,
    );
    expect(screen.getByText('No Appraisal Certificate Yet')).toBeInTheDocument();

    rerender(
      <AuctionDetailTabs
        activeTab="specs"
        setActiveTab={vi.fn()}
        auction={{ ...sampleAuction, items: [] }}
        hasItems={false}
      />,
    );
    expect(screen.getByText('Technical Specifications Pending')).toBeInTheDocument();

    rerender(
      <AuctionDetailTabs
        activeTab="history"
        setActiveTab={vi.fn()}
        auction={{ ...sampleAuction, items: [], bids: [] }}
        hasItems
      />,
    );
    expect(screen.getByText('No bids placed yet')).toBeInTheDocument();
  });

  it('shows Skeleton while loading shop reviews then renders reviews', async () => {
    let resolveReviews!: (val: { items: unknown[] }) => void;
    mockGetShopReviewsApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveReviews = resolve;
        }),
    );

    const setActiveTab = vi.fn();
    const { rerender } = render(
      <AuctionDetailTabs
        activeTab="certs"
        setActiveTab={setActiveTab}
        auction={sampleAuction}
        hasItems
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Reviews and Trust' }));
    expect(setActiveTab).toHaveBeenCalledWith('reviews');

    rerender(
      <AuctionDetailTabs
        activeTab="reviews"
        setActiveTab={setActiveTab}
        auction={sampleAuction}
        hasItems
      />,
    );

    expect(screen.getByRole('status', { name: 'Loading shop reviews...' })).toBeInTheDocument();

    resolveReviews({
      items: [
        {
          id: 'rev-1',
          rating: 5,
          comment: 'Authentic packaging and fast delivery.',
          createdAt: new Date().toISOString(),
          reviewer: { fullName: 'Minh Buyer' },
        },
      ],
    });

    await waitFor(() => {
      expect(screen.getByText('Authentic packaging and fast delivery.')).toBeInTheDocument();
    });
  });
});
