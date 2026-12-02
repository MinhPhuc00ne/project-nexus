import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogProduct, ShopListItem } from '@/features/catalog/services/products.service';
import i18n from '../../../i18n';
import { DEFAULT_IMAGE_FALLBACK } from '../../common/SafeImage';
import ShopProductGrid from '../ShopProductGrid';
import ShopReviewsSection from '../ShopReviewsSection';

const mockGetShopReviewsApi = vi.fn();

vi.mock('@/features/reviews/services/reviews.service', () => ({
  getShopReviewsApi: (...args: unknown[]) => mockGetShopReviewsApi(...args),
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock('../../reviews/ReviewMediaAndReplies', () => ({
  default: () => null,
}));

const sampleShop: ShopListItem = {
  id: 'shop-1',
  name: 'Nexus Studio',
  sellerFullName: 'Alex Rivera',
  description: 'Curated collectibles',
  avatarUrl: null,
  reputationScore: 95,
  trustLevel: 'GOLD',
  isSellerActive: true,
  address: null,
  stats: { totalProducts: 2 },
  sampleProducts: [],
};

const sampleProducts: CatalogProduct[] = [
  {
    id: 'prod-1',
    title: 'Desk Sculpture',
    description: 'Studio edition',
    basePrice: 1200000,
    availableQty: 3,
    images: [],
    thumbnail: null,
    threeModelKey: 'model-key',
    category: { id: 'cat-1', name: 'Art' },
    seller: null,
  },
];

describe('ShopDetail components', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('ShopReviewsSection displays 0.0 (never 5.0) when reviews are empty and renders Skeleton while loading', async () => {
    let resolveReviews!: (value: unknown) => void;
    mockGetShopReviewsApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveReviews = resolve;
        }),
    );

    const { container } = render(<ShopReviewsSection shop={sampleShop} />);
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    resolveReviews({ items: [], total: 0 });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('guest:shop.emptyReviewsTitle'))).toBeInTheDocument();
    });
    expect(screen.getByText('0.0')).toBeInTheDocument();
    expect(screen.queryByText('5.0')).not.toBeInTheDocument();
  });

  it('ShopProductGrid uses SafeImage fallback and EmptyState CTA when empty', () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <ShopProductGrid
          products={sampleProducts}
          totalProducts={1}
          search=""
          onSearchChange={vi.fn()}
          page={1}
          totalPages={1}
          onPageChange={vi.fn()}
          onAddToCart={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('img', { name: 'Desk Sculpture' })).toHaveAttribute(
      'src',
      DEFAULT_IMAGE_FALLBACK,
    );
    expect(container.querySelectorAll('a button')).toHaveLength(0);

    rerender(
      <MemoryRouter>
        <ShopProductGrid
          products={[]}
          totalProducts={0}
          search=""
          onSearchChange={vi.fn()}
          page={1}
          totalPages={1}
          onPageChange={vi.fn()}
          onAddToCart={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(i18n.t('guest:shop.gridEmptyTitle'))).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: i18n.t('guest:shop.exploreOtherProducts') }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('a button')).toHaveLength(0);
  });
});
