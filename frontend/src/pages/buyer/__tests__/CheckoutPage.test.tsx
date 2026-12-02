import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import CheckoutPage from '../CheckoutPage';

const mockFetchCart = vi.fn();
const mockClearCart = vi.fn();
const mockGetAddresses = vi.fn();
const mockGetCheckoutQuoteApi = vi.fn();
const mockCheckoutApi = vi.fn();
const mockGetStoredToken = vi.fn();

vi.mock('@/features/cart/services/cart', () => ({
  fetchCart: (...args: unknown[]) => mockFetchCart(...args),
  clearCart: (...args: unknown[]) => mockClearCart(...args),
}));

vi.mock('@/features/account/services/address', () => ({
  getAddresses: (...args: unknown[]) => mockGetAddresses(...args),
  createAddress: vi.fn(),
}));

vi.mock('@/features/orders/services/orders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/orders/services/orders')>();
  return {
    ...actual,
    getCheckoutQuoteApi: (...args: unknown[]) => mockGetCheckoutQuoteApi(...args),
    checkoutApi: (...args: unknown[]) => mockCheckoutApi(...args),
  };
});

vi.mock('@/features/auth/services/auth', () => ({
  getStoredToken: () => mockGetStoredToken(),
}));

const sampleCartItem = {
  id: 'cart-1',
  productId: 'prod-1',
  name: 'Ceramic Vase',
  price: 500000,
  formattedPrice: '500.000 ₫',
  img: 'https://cdn.nexus.test/vase.webp',
  qty: 1,
  shopName: 'Studio Ceramic',
  selected: true,
};

const sampleAddress = {
  id: 'addr-1',
  userId: 'buyer-1',
  recipientName: 'Alice Nguyen',
  phone: '0901234567',
  street: '123 Le Loi',
  ward: 'Ben Nghe',
  district: 'District 1',
  city: 'Ho Chi Minh City',
  isDefault: true,
};

function renderCheckoutPage() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('CheckoutPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
    mockGetStoredToken.mockReturnValue('token-1');
    mockClearCart.mockResolvedValue(undefined);
    mockGetAddresses.mockResolvedValue([sampleAddress]);
    mockGetCheckoutQuoteApi.mockResolvedValue({
      quotes: [],
      totalShippingFee: 42000,
      totalAmount: 542000,
    });
  });

  it('renders loading skeleton and EmptyState when no cart items exist', async () => {
    let resolveCart!: (items: unknown[]) => void;
    mockFetchCart.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCart = resolve;
        }),
    );

    const { container } = renderCheckoutPage();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    await act(async () => {
      resolveCart([]);
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('commerce:checkout.noItemsTitle'))).toBeInTheDocument();
    });
    expect(
      screen.getByRole('link', { name: i18n.t('commerce:checkout.backToCart') }),
    ).toHaveAttribute('href', '/cart');
  });

  it('fetches backend shipping quote and locks submit button against double-submit', async () => {
    mockFetchCart.mockResolvedValue([sampleCartItem]);
    let resolveCheckout!: (res: unknown) => void;
    mockCheckoutApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCheckout = resolve;
        }),
    );

    renderCheckoutPage();

    await waitFor(() => {
      expect(mockGetCheckoutQuoteApi).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(screen.getByText(/^₫42,000$/)).toBeInTheDocument();
      expect(screen.getByText(/^₫542,000$/)).toBeInTheDocument();
    });

    const submitBtn = screen.getByRole('button', {
      name: i18n.t('commerce:checkout.confirmAndPay'),
    });
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    expect(mockCheckoutApi).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('button', { name: i18n.t('commerce:checkout.creatingPayos') }),
    ).toBeDisabled();

    await act(async () => {
      resolveCheckout({
        orders: [{ id: 'ord-1', orderNumber: 'NX-1001', totalAmount: 542000 }],
        payosPayment: null,
      });
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('commerce:checkout.orderCreatedTitle'))).toBeInTheDocument();
    });
  });

  it('falls back gracefully when quote fails and offers retry', async () => {
    mockFetchCart.mockResolvedValue([sampleCartItem]);
    mockGetCheckoutQuoteApi
      .mockRejectedValueOnce(new Error('Quote service down'))
      .mockResolvedValueOnce({
        quotes: [],
        totalShippingFee: 28000,
        totalAmount: 528000,
      });

    renderCheckoutPage();

    await waitFor(() => {
      expect(
        screen.getByText(i18n.t('commerce:checkout.shippingQuoteEstimateNote')),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: i18n.t('commerce:checkout.retryQuote') }));

    await waitFor(() => {
      expect(screen.getByText(/^₫28,000$/)).toBeInTheDocument();
      expect(screen.getByText(/^₫528,000$/)).toBeInTheDocument();
    });
  });
});
