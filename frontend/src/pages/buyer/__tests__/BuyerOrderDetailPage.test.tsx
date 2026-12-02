import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import { DEFAULT_IMAGE_FALLBACK } from '../../../components/common/SafeImage';
import BuyerOrderDetailPage from '../BuyerOrderDetailPage';

const mockGetBuyerOrderDetailApi = vi.fn();
const mockConfirmDeliveryOrderApi = vi.fn();
const mockGetBuyerOrdersApi = vi.fn();
const mockGetProductReviewsApi = vi.fn();
const mockGetShopReviewsApi = vi.fn();

vi.mock('@/features/orders/services/orders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/orders/services/orders')>();
  return {
    ...actual,
    getBuyerOrderDetailApi: (...args: unknown[]) => mockGetBuyerOrderDetailApi(...args),
    getBuyerOrdersApi: (...args: unknown[]) => mockGetBuyerOrdersApi(...args),
    confirmDeliveryOrderApi: (...args: unknown[]) => mockConfirmDeliveryOrderApi(...args),
  };
});

vi.mock('@/features/reviews/services/reviews.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/reviews/services/reviews.service')>();
  return {
    ...actual,
    getProductReviewsApi: (...args: unknown[]) => mockGetProductReviewsApi(...args),
    getShopReviewsApi: (...args: unknown[]) => mockGetShopReviewsApi(...args),
  };
});

vi.mock('@/features/auth/services/auth', () => ({
  getStoredUser: () => ({ id: 'buyer-1' }),
}));

const sampleDeliveredOrder = {
  id: 'order-1',
  orderNumber: 'ORD-9001',
  buyerId: 'buyer-1',
  sellerId: 'seller-1',
  status: 'DELIVERED',
  totalAmount: 530000,
  subtotal: 500000,
  shippingFee: 30000,
  discountAmount: 0,
  createdAt: '2026-04-01T10:00:00Z',
  updatedAt: '2026-04-03T10:00:00Z',
  shippingAddress: {
    recipientName: 'Alice Nguyen',
    phone: '0901234567',
    street: '123 Le Loi',
    ward: 'Ben Nghe',
    district: 'District 1',
    city: 'Ho Chi Minh City',
  },
  seller: { id: 'seller-1', fullName: 'Nexus Store' },
  items: [
    {
      id: 'item-1',
      orderId: 'order-1',
      productId: 'prod-1',
      quantity: 1,
      unitPrice: 500000,
      subtotal: 500000,
      product: { id: 'prod-1', title: 'Artisan Desk Lamp', thumbnail: null, images: [] },
    },
  ],
  payments: [{ id: 'pay-1', provider: 'PAYOS', amount: 530000, status: 'SUCCESS' }],
};

function renderOrderDetail(initialEntry = '/buyer/orders/order-1') {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/buyer/orders/:id" element={<BuyerOrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('BuyerOrderDetailPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
    mockConfirmDeliveryOrderApi.mockResolvedValue({ success: true });
    mockGetBuyerOrdersApi.mockResolvedValue([]);
    mockGetProductReviewsApi.mockResolvedValue({ items: [] });
    mockGetShopReviewsApi.mockResolvedValue({ items: [] });
  });

  it('renders loading skeleton and confirms delivery via ConfirmDialog without window.confirm', async () => {
    const windowConfirmSpy = vi.spyOn(window, 'confirm');
    let resolveDetail!: (order: unknown) => void;
    mockGetBuyerOrderDetailApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDetail = resolve;
        }),
    );

    const { container } = renderOrderDetail();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    await act(async () => {
      resolveDetail(sampleDeliveredOrder);
    });

    const img = await screen.findByRole('img', { name: 'Artisan Desk Lamp' });
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('buyer:orderDetailPage.confirmReceived') }),
    );
    expect(windowConfirmSpy).not.toHaveBeenCalled();

    expect(
      screen.getByRole('dialog', { name: i18n.t('buyer:orderDetailPage.confirmDeliveryTitle') }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('buyer:orderDetailPage.confirmDeliveryAction') }),
    );

    await waitFor(() => {
      expect(mockConfirmDeliveryOrderApi).toHaveBeenCalledWith('order-1');
    });
    windowConfirmSpy.mockRestore();
  });

  it('opens OrderReviewModal as Dialog for CONFIRMED orders', async () => {
    mockGetBuyerOrderDetailApi.mockResolvedValue({
      ...sampleDeliveredOrder,
      status: 'CONFIRMED',
    });

    renderOrderDetail();

    const rateBtn = await screen.findByRole('button', {
      name: i18n.t('buyer:orderDetailPage.rateProducts'),
    });
    fireEvent.click(rateBtn);

    expect(
      screen.getByRole('dialog', {
        name: i18n.t('commerce:orders.reviewModal.title', { code: 'ORD-9001' }),
      }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(mockGetShopReviewsApi).toHaveBeenCalled();
    });
  });
});
