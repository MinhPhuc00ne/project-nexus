import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuctionStatus } from '@nexus/contracts';
import type {
  RecommendedProduct,
  TrendingProductItem,
} from '@/features/catalog/services/products.service';
import type { AuctionEntity } from '@/features/auction/services/auction.service';
import i18n from '../../../i18n';
import { DEFAULT_IMAGE_FALLBACK } from '../../common/SafeImage';
import { HomeAuctionCard } from '../HomeAuctionCard';
import { HomeHeroBanner } from '../HomeHeroBanner';
import { HomeLiveAuction } from '../HomeLiveAuction';
import { HomeRecommendationCard } from '../HomeRecommendationCard';
import { HomeRecommendationsSection } from '../HomeRecommendationsSection';
import { HomeTrendingSection } from '../HomeTrendingSection';

const sampleAuction: AuctionEntity = {
  id: 'auc-1',
  title: 'Vintage Mechanical Watch',
  status: AuctionStatus.ACTIVE,
  startingPrice: 1000000,
  currentHighestBid: 1500000,
  bidIncrement: 100000,
  startTime: '2026-01-01T00:00:00Z',
  endTime: '2026-12-31T23:59:59Z',
  originalEndTime: '2026-12-31T23:59:59Z',
  isExtended: false,
  imageUrl: '',
  totalBidsCount: 5,
  sellerId: 'seller-1',
};

const sampleTrending: TrendingProductItem[] = [
  {
    id: 'trend-1',
    title: 'Ceramic Chronograph',
    description: 'Trending item',
    basePrice: 3000000,
    salePrice: 2400000,
    availableQty: 10,
    images: [],
    thumbnail: null,
    category: { id: 'cat-1', name: 'Watches' },
    seller: null,
    shopName: 'Prime Studio',
    reputationScore: 96,
    purchaseCount: 18,
    lastPurchaseAt: null,
    isTrending: true,
    trendingNotifiedAt: null,
  },
];

const sampleRecommendations: RecommendedProduct[] = [
  {
    id: 'rec-1',
    title: 'Curated Leather Strap',
    description: 'Handcrafted strap',
    basePrice: 500000,
    availableQty: 4,
    images: [],
    thumbnail: null,
    threeModelKey: null,
    category: { id: 'cat-1', name: 'Accessories' },
    seller: { id: 's-1', fullName: 'Craft Shop' },
    recommendationReason: 'CATEGORY_INTEREST',
  },
];

describe('Home sections', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders HomeTrendingSection with vector rank icons and zero UI emojis or Unsplash URLs', () => {
    const { container } = render(
      <MemoryRouter>
        <HomeTrendingSection products={sampleTrending} isLoading={false} />
      </MemoryRouter>,
    );

    expect(container.textContent).not.toMatch(/[🏆🥈🥉✨🎯]/u);
    expect(container.innerHTML).not.toContain('unsplash.com');
    const img = screen.getByRole('img', { name: 'Ceramic Chronograph' });
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);
  });

  it('renders HomeRecommendationsSection skeletons, EmptyState CTA, and zero emojis', () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <HomeRecommendationsSection products={[]} isPersonalized isLoading />
      </MemoryRouter>,
    );
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);

    rerender(
      <MemoryRouter>
        <HomeRecommendationsSection products={[]} isPersonalized={false} isLoading={false} />
      </MemoryRouter>,
    );
    expect(screen.getByText(i18n.t('guest:home.recommendationsSection.empty'))).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: i18n.t('guest:home.recommendationsSection.exploreAll') }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('a button')).toHaveLength(0);

    rerender(
      <MemoryRouter>
        <HomeRecommendationsSection
          products={sampleRecommendations}
          isPersonalized
          isLoading={false}
        />
      </MemoryRouter>,
    );
    expect(container.textContent).not.toMatch(/[🏆🥈🥉✨🎯]/u);
    expect(container.innerHTML).not.toContain('unsplash.com');
  });

  it('renders HomeHeroBanner, HomeLiveAuction, HomeAuctionCard, and HomeRecommendationCard without Unsplash or nested buttons', () => {
    const { container } = render(
      <MemoryRouter>
        <HomeHeroBanner slides={[]} loading={false} />
        <HomeLiveAuction auctions={[sampleAuction]} isLoading={false} />
        <HomeAuctionCard auction={sampleAuction} />
        <HomeRecommendationCard product={{ id: 'p-1', name: 'Desk Lamp', price: 450000 }} />
      </MemoryRouter>,
    );

    expect(container.innerHTML).not.toContain('unsplash.com');
    expect(container.querySelectorAll('a button')).toHaveLength(0);
    const images = container.querySelectorAll('img');
    expect(images.length).toBeGreaterThan(0);
    expect(screen.getAllByText('Vintage Mechanical Watch')).toHaveLength(2);
  });

  it('renders up to 3 AuctionSessionCard items in HomeLiveAuction and supports loading skeletons', () => {
    const fourAuctions = [
      sampleAuction,
      { ...sampleAuction, id: 'auc-2', title: 'Second Lot' },
      { ...sampleAuction, id: 'auc-3', title: 'Third Lot' },
      { ...sampleAuction, id: 'auc-4', title: 'Fourth Lot' },
    ];
    const { container, rerender } = render(
      <MemoryRouter>
        <HomeLiveAuction auctions={fourAuctions} isLoading />
      </MemoryRouter>,
    );
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);

    rerender(
      <MemoryRouter>
        <HomeLiveAuction auctions={fourAuctions} isLoading={false} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Vintage Mechanical Watch')).toBeInTheDocument();
    expect(screen.getByText('Second Lot')).toBeInTheDocument();
    expect(screen.getByText('Third Lot')).toBeInTheDocument();
    expect(screen.queryByText('Fourth Lot')).not.toBeInTheDocument();
  });
});
