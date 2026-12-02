import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import { DEFAULT_IMAGE_FALLBACK } from '../../../components/common/SafeImage';
import BuyerDisputesPage from '../BuyerDisputesPage';

const mockGetBuyerOrdersApi = vi.fn();

vi.mock('@/features/orders/services/orders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/orders/services/orders')>();
  return {
    ...actual,
    getBuyerOrdersApi: (...args: unknown[]) => mockGetBuyerOrdersApi(...args),
  };
});

const disputedOrder = {
  id: 'order-disp-1',
  orderNumber: 'ORD-DISP-01',
  status: 'DISPUTED',
  totalAmount: 780000,
  createdAt: '2026-10-01T10:00:00Z',
  updatedAt: '2026-10-02T10:00:00Z',
  seller: { id: 'seller-1', fullName: 'Audio Lab' },
  items: [
    {
      id: 'item-1',
      orderId: 'order-disp-1',
      productId: 'prod-1',
      quantity: 1,
      unitPrice: 780000,
      subtotal: 780000,
      product: { id: 'prod-1', title: 'Studio Reference Headphones', thumbnail: null, images: [] },
    },
  ],
};

function renderDisputesPage() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <BuyerDisputesPage />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('BuyerDisputesPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('renders loading skeleton and EmptyState when no disputes exist', async () => {
    let resolveOrders!: (val: unknown[]) => void;
    mockGetBuyerOrdersApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveOrders = resolve;
        }),
    );

    const { container } = renderDisputesPage();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    await act(async () => {
      resolveOrders([]);
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('buyer:disputesPage.emptyTitle'))).toBeInTheDocument();
    });
    expect(
      screen.getByRole('link', { name: i18n.t('buyer:disputesPage.viewOrdersButton') }),
    ).toHaveAttribute('href', '/buyer/orders');
  });

  it('renders SafeImage fallback for disputed orders and opens CreateDisputeModal dialog', async () => {
    mockGetBuyerOrdersApi.mockResolvedValue([disputedOrder]);

    renderDisputesPage();

    const img = await screen.findByRole('img', { name: 'Studio Reference Headphones' });
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('buyer:disputesPage.createButton') }),
    );
    expect(
      screen.getByRole('dialog', { name: i18n.t('common:disputeModal.title') }),
    ).toBeInTheDocument();
  });
});
