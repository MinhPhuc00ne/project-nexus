import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import { DEFAULT_IMAGE_FALLBACK } from '../../../components/common/SafeImage';
import BuyerOrdersPage from '../BuyerOrdersPage';

const mockGetBuyerOrdersApi = vi.fn();
const mockPayOrderApi = vi.fn();
const mockConfirmDeliveryOrderApi = vi.fn();

vi.mock('@/features/orders/services/orders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/orders/services/orders')>();
  return {
    ...actual,
    getBuyerOrdersApi: (...args: unknown[]) => mockGetBuyerOrdersApi(...args),
    payOrderApi: (...args: unknown[]) => mockPayOrderApi(...args),
    confirmDeliveryOrderApi: (...args: unknown[]) => mockConfirmDeliveryOrderApi(...args),
  };
});

const deliveredOrder = {
  id: 'order-delivered-1',
  orderNumber: 'ORD-2026-01',
  buyerId: 'buyer-1',
  sellerId: 'seller-1',
  status: 'DELIVERED',
  totalAmount: 950000,
  subtotal: 920000,
  shippingFee: 30000,
  discountAmount: 0,
  createdAt: '2026-04-01T10:00:00Z',
  updatedAt: '2026-04-03T10:00:00Z',
  seller: { id: 'seller-1', fullName: 'Nexus Timepieces' },
  items: [
    {
      id: 'item-1',
      orderId: 'order-delivered-1',
      productId: 'prod-1',
      quantity: 1,
      unitPrice: 920000,
      subtotal: 920000,
      product: { id: 'prod-1', title: 'Mechanical Field Watch', thumbnail: null, images: [] },
    },
  ],
  payments: [{ id: 'pay-1', provider: 'PAYOS', amount: 950000, status: 'SUCCESS' }],
};

const pendingOrder = {
  ...deliveredOrder,
  id: 'order-pending-2',
  orderNumber: 'ORD-2026-02',
  status: 'PENDING_PAYMENT',
  payments: [{ id: 'pay-2', provider: 'PAYOS', amount: 950000, status: 'PENDING' }],
};

function renderOrdersPage() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <BuyerOrdersPage />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('BuyerOrdersPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
    mockConfirmDeliveryOrderApi.mockResolvedValue({ success: true });
  });

  it('renders loading skeleton while loading and EmptyState when no orders match', async () => {
    let resolveOrders!: (orders: unknown[]) => void;
    mockGetBuyerOrdersApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveOrders = resolve;
        }),
    );

    const { container } = renderOrdersPage();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    await act(async () => {
      resolveOrders([]);
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('buyer:ordersPage.emptyTitle'))).toBeInTheDocument();
    });
    expect(
      screen.getByRole('link', { name: i18n.t('buyer:ordersPage.exploreProducts') }),
    ).toHaveAttribute('href', '/search');
  });

  it('uses ConfirmDialog instead of window.confirm for confirming delivery and renders SafeImage fallback', async () => {
    const windowConfirmSpy = vi.spyOn(window, 'confirm');
    mockGetBuyerOrdersApi.mockResolvedValue([deliveredOrder]);

    renderOrdersPage();

    const img = await screen.findByRole('img', { name: 'Mechanical Field Watch' });
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('commerce:orders.card.confirmReceived') }),
    );
    expect(windowConfirmSpy).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog', {
      name: i18n.t('buyer:ordersPage.confirmDeliveryTitle'),
    });
    expect(dialog).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('buyer:ordersPage.confirmDeliveryAction') }),
    );

    await waitFor(() => {
      expect(mockConfirmDeliveryOrderApi).toHaveBeenCalledWith('order-delivered-1');
    });
    windowConfirmSpy.mockRestore();
  });

  it('prevents double-submit on Pay with PayOS action', async () => {
    mockGetBuyerOrdersApi.mockResolvedValue([pendingOrder]);
    let resolvePay!: (val: { checkoutUrl: string }) => void;
    mockPayOrderApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePay = resolve;
        }),
    );
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    renderOrdersPage();

    const payBtn = await screen.findByRole('button', {
      name: i18n.t('commerce:orders.card.payWithPayos'),
    });
    fireEvent.click(payBtn);
    fireEvent.click(payBtn);

    expect(mockPayOrderApi).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('button', { name: i18n.t('commerce:orders.card.openingPayos') }),
    ).toBeDisabled();

    await act(async () => {
      resolvePay({ checkoutUrl: 'https://pay.payos.vn/checkout/123' });
    });

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith('https://pay.payos.vn/checkout/123', '_blank');
    });
    openSpy.mockRestore();
  });
});
