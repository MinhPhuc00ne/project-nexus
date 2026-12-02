import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import { DEFAULT_IMAGE_FALLBACK } from '../../../components/common/SafeImage';
import BuyerWishlistPage from '../BuyerWishlistPage';

const mockGetBuyerWishlist = vi.fn();
const mockRemoveBuyerWishlistItem = vi.fn();

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'buyer-1' } }),
}));

vi.mock('@/features/wishlist/services/wishlist.service', () => ({
  getBuyerWishlist: (...args: unknown[]) => mockGetBuyerWishlist(...args),
  removeBuyerWishlistItem: (...args: unknown[]) => mockRemoveBuyerWishlistItem(...args),
}));

const wishlistItem = {
  id: 'prod-wish-1',
  name: 'Ceramic Pour Over Set',
  price: 450000,
  originalPrice: 550000,
  img: '',
  shopName: 'Kyoto Craft',
  inStock: true,
  addedAt: '2026-10-01T10:00:00Z',
};

function renderWishlistPage() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <BuyerWishlistPage />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('BuyerWishlistPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
    mockRemoveBuyerWishlistItem.mockResolvedValue([]);
  });

  it('renders loading skeleton and EmptyState when wishlist is empty', async () => {
    let resolveList!: (val: unknown[]) => void;
    mockGetBuyerWishlist.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveList = resolve;
        }),
    );

    const { container } = renderWishlistPage();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    await act(async () => {
      resolveList([]);
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('buyer:wishlist.emptyTitle'))).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: i18n.t('buyer:wishlist.exploreNow') })).toHaveAttribute(
      'href',
      '/search',
    );
  });

  it('renders SafeImage fallback and opens ConfirmDialog before removing an item', async () => {
    mockGetBuyerWishlist.mockResolvedValue([wishlistItem]);

    renderWishlistPage();

    const img = await screen.findByRole('img', { name: 'Ceramic Pour Over Set' });
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    fireEvent.click(screen.getByRole('button', { name: i18n.t('buyer:wishlist.removeTitle') }));

    const dialog = screen.getByRole('dialog', {
      name: i18n.t('buyer:wishlist.removeConfirmTitle'),
    });
    expect(dialog).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('buyer:wishlist.removeConfirmAction') }),
    );

    await waitFor(() => {
      expect(mockRemoveBuyerWishlistItem).toHaveBeenCalledWith('prod-wish-1');
    });
  });
});
