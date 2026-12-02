import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import ProductDetailPage from '../ProductDetailPage';

const mockGetProductByIdAsync = vi.fn();
const mockGetRelatedProducts = vi.fn();
const mockAddToCart = vi.fn();
const mockGetBuyerWishlistIds = vi.fn();
const mockGetShopDetail = vi.fn();

vi.mock('@/features/catalog/services/products.service', () => ({
  getProductByIdAsync: (...args: unknown[]) => mockGetProductByIdAsync(...args),
  getRelatedProducts: (...args: unknown[]) => mockGetRelatedProducts(...args),
}));

vi.mock('@/features/catalog/services/shops', () => ({
  getShopDetail: (...args: unknown[]) => mockGetShopDetail(...args),
}));

vi.mock('@/features/cart/services/cart', () => ({
  addToCart: (...args: unknown[]) => mockAddToCart(...args),
  fetchCart: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/features/wishlist/services/wishlist.service', () => ({
  getBuyerWishlistIds: (...args: unknown[]) => mockGetBuyerWishlistIds(...args),
  addBuyerWishlistItem: vi.fn().mockResolvedValue(undefined),
  removeBuyerWishlistItem: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/features/auth/services/auth', () => ({
  getStoredToken: () => 'token-1',
  getStoredUser: () => ({ id: 'buyer-1', role: Role.BUYER }),
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'buyer-1', role: Role.BUYER },
  }),
}));

vi.mock('../../../components/productDetail/ProductInfoTabs', () => ({
  default: () => <div data-testid="product-info-tabs" />,
}));

vi.mock('../../../components/report/ReportModal', () => ({
  default: () => null,
}));

vi.mock('../../../components/cart/CheckoutModal', () => ({
  default: () => null,
}));

const sampleProduct = {
  id: 'prod-1',
  name: 'Tourbillon Collector Watch',
  brand: 'NEXUS',
  price: 2500000,
  formattedPrice: '2.500.000 ₫',
  stock: 8,
  rating: 4.8,
  reviewsCount: 12,
  soldCount: 25,
  images: ['https://cdn.example.com/watch-main.webp'],
  categoryName: 'Watches',
  category: { id: 'cat-1', name: 'Watches', slug: 'watches' },
  shop: { id: 'shop-1', name: 'Nexus Flagship', verified: true, trustScore: 98 },
  description: 'Collector grade timepiece',
  specs: { Material: 'Titanium' },
};

function renderProductDetail() {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/product/prod-1']}>
        <Routes>
          <Route path="/product/:id" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('ProductDetailPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockGetRelatedProducts.mockResolvedValue([]);
    mockGetBuyerWishlistIds.mockResolvedValue([]);
    mockGetShopDetail.mockResolvedValue(null);
    await i18n.changeLanguage('en');
  });

  it('renders skeleton while loading and EmptyState retry UI on failure', async () => {
    let rejectLoad!: (err: Error) => void;
    mockGetProductByIdAsync.mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectLoad = reject;
        }),
    );

    const { container } = renderProductDetail();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    rejectLoad(new Error('Network unavailable'));

    await waitFor(() => {
      expect(screen.getByText(i18n.t('guest:product.loadErrorTitle'))).toBeInTheDocument();
    });
    expect(container.querySelectorAll('a button')).toHaveLength(0);

    mockGetProductByIdAsync.mockResolvedValue(sampleProduct);
    fireEvent.click(screen.getByRole('button', { name: i18n.t('guest:product.retry') }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Tourbillon Collector Watch' }),
      ).toBeInTheDocument();
    });
  });

  it('renders M1 quantity Input, SafeImage gallery, and locks Add to Cart while submitting', async () => {
    mockGetProductByIdAsync.mockResolvedValue(sampleProduct);
    let resolveAdd!: () => void;
    mockAddToCart.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveAdd = resolve;
        }),
    );

    renderProductDetail();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Tourbillon Collector Watch' }),
      ).toBeInTheDocument();
    });

    const qtyInput = screen.getByLabelText(i18n.t('guest:product.quantityLabel'));
    expect(qtyInput).toHaveValue(1);
    fireEvent.change(qtyInput, { target: { value: '2' } });
    expect(qtyInput).toHaveValue(2);

    const addBtn = screen.getByRole('button', { name: i18n.t('guest:product.addToCart') });
    fireEvent.click(addBtn);

    await waitFor(() => {
      expect(mockAddToCart).toHaveBeenCalledTimes(1);
    });
    expect(addBtn).toBeDisabled();
    expect(addBtn).toHaveAttribute('aria-busy', 'true');

    await act(async () => {
      resolveAdd();
    });
  });
});
