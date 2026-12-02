import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import { DEFAULT_IMAGE_FALLBACK } from '../../../components/common/SafeImage';
import CartPage from '../CartPage';

const mockFetchCart = vi.fn();
const mockGetCartItems = vi.fn();
const mockUpdateCartQty = vi.fn();
const mockRemoveFromCart = vi.fn();
const mockToggleSelectItem = vi.fn();
const mockToggleSelectAll = vi.fn();
const mockGetAddresses = vi.fn();
const mockGetCheckoutQuoteApi = vi.fn();
const mockGetStoredToken = vi.fn();

vi.mock('@/features/cart/services/cart', () => ({
  getCartItems: (...args: unknown[]) => mockGetCartItems(...args),
  fetchCart: (...args: unknown[]) => mockFetchCart(...args),
  updateCartQty: (...args: unknown[]) => mockUpdateCartQty(...args),
  removeFromCart: (...args: unknown[]) => mockRemoveFromCart(...args),
  toggleSelectItem: (...args: unknown[]) => mockToggleSelectItem(...args),
  toggleSelectAll: (...args: unknown[]) => mockToggleSelectAll(...args),
}));

vi.mock('@/features/account/services/address', () => ({
  getAddresses: (...args: unknown[]) => mockGetAddresses(...args),
}));

vi.mock('@/features/orders/services/orders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/orders/services/orders')>();
  return {
    ...actual,
    getCheckoutQuoteApi: (...args: unknown[]) => mockGetCheckoutQuoteApi(...args),
  };
});

vi.mock('@/features/auth/services/auth', () => ({
  getStoredToken: () => mockGetStoredToken(),
}));

const sampleItem = {
  id: 'cart-item-1',
  productId: 'prod-1',
  name: 'Chronograph Watch',
  price: 1500000,
  formattedPrice: '1.500.000 ₫',
  img: '',
  qty: 2,
  shopName: 'Horizon Atelier',
  selected: true,
};

function renderCartPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <CartPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('CartPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
    mockGetStoredToken.mockReturnValue(null);
    mockGetCartItems.mockReturnValue([]);
    mockGetAddresses.mockResolvedValue([]);
    mockGetCheckoutQuoteApi.mockResolvedValue({ totalShippingFee: 25000, totalAmount: 3025000 });
    mockRemoveFromCart.mockResolvedValue(undefined);
  });

  it('renders loading skeleton while cart is fetching, then EmptyState when empty', async () => {
    let resolveCart!: (items: unknown[]) => void;
    mockFetchCart.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCart = resolve;
        }),
    );

    const { container } = renderCartPage();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByText(i18n.t('commerce:cart.empty'))).not.toBeInTheDocument();

    await act(async () => {
      resolveCart([]);
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('commerce:cart.empty'))).toBeInTheDocument();
    });
    expect(
      screen.getByRole('link', { name: i18n.t('commerce:cart.browseProducts') }),
    ).toHaveAttribute('href', '/search');
  });

  it('offers a forced retry when loading fails without showing a false empty state', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockFetchCart
      .mockRejectedValueOnce(new Error('Connection unavailable'))
      .mockResolvedValueOnce([]);

    renderCartPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(i18n.t('commerce:cart.loadFailed'));
    expect(screen.queryByText(i18n.t('commerce:cart.empty'))).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: i18n.t('common:actions.retry') }));
    expect(await screen.findByText(i18n.t('commerce:cart.empty'))).toBeVisible();
    expect(mockFetchCart).toHaveBeenLastCalledWith({ force: true });
    errorSpy.mockRestore();
  });

  it('opens ConfirmDialog before removing an item and uses SafeImage fallback', async () => {
    mockGetCartItems.mockReturnValue([sampleItem]);
    mockFetchCart.mockResolvedValue([sampleItem]);

    renderCartPage();

    const img = await screen.findByRole('img', { name: 'Chronograph Watch' });
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    const removeBtn = screen.getByRole('button', {
      name: i18n.t('commerce:cart.removeItem', { name: 'Chronograph Watch' }),
    });
    fireEvent.click(removeBtn);

    const dialog = screen.getByRole('dialog', {
      name: i18n.t('commerce:cart.confirmRemoveTitle'),
    });
    expect(dialog).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: i18n.t('common:actions.cancel') }));
    expect(mockRemoveFromCart).not.toHaveBeenCalled();

    fireEvent.click(removeBtn);
    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('commerce:cart.confirmRemoveAction') }),
    );

    await waitFor(() => {
      expect(mockRemoveFromCart).toHaveBeenCalledWith('cart-item-1');
    });
  });
});
