import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import ProductReviewsSection from '../ProductReviewsSection';

const mockGetProductReviewsApi = vi.fn();
const mockGetShopReviewsApi = vi.fn();
const mockDeleteBuyerProductReviewApi = vi.fn();
const mockGetBuyerOrdersApi = vi.fn();

vi.mock('@/features/reviews/services/reviews.service', () => ({
  getProductReviewsApi: (...args: unknown[]) => mockGetProductReviewsApi(...args),
  getShopReviewsApi: (...args: unknown[]) => mockGetShopReviewsApi(...args),
  saveBuyerProductReviewApi: vi.fn(),
  saveBuyerShopReviewApi: vi.fn(),
  deleteBuyerProductReviewApi: (...args: unknown[]) => mockDeleteBuyerProductReviewApi(...args),
  deleteBuyerShopReviewApi: vi.fn(),
}));

vi.mock('@/features/orders/services/orders', () => ({
  getBuyerOrdersApi: (...args: unknown[]) => mockGetBuyerOrdersApi(...args),
}));

vi.mock('@/features/auth/services/auth', () => ({
  getStoredToken: () => 'jwt-token',
  getStoredUser: () => ({ id: 'buyer-1', role: 'BUYER' }),
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'buyer-1', role: 'BUYER' } }),
}));

vi.mock('../../../utils/buyerReviewEligibility', () => ({
  getBuyerReviewEligibility: () => ({
    productOrderId: 'order-1',
    productOrderIds: ['order-1'],
    shopOrderIds: ['order-1'],
    canReviewShop: false,
  }),
}));

vi.mock('../../reviews/ReviewMediaPicker', () => ({
  default: () => <div data-testid="media-picker" />,
}));

vi.mock('../../reviews/ReviewMediaAndReplies', () => ({
  default: () => null,
}));

describe('ProductReviewsSection', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockGetShopReviewsApi.mockResolvedValue({ items: [], total: 0 });
    mockGetBuyerOrdersApi.mockResolvedValue([]);
    await i18n.changeLanguage('en');
  });

  it('renders loading skeletons then EmptyState when no reviews exist', async () => {
    let resolveReviews!: (value: unknown) => void;
    mockGetProductReviewsApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveReviews = resolve;
        }),
    );

    const { container } = render(
      <ToastProvider>
        <ProductReviewsSection productId="prod-1" />
      </ToastProvider>,
    );

    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    resolveReviews({ items: [], total: 0 });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('guest:product.emptyReviewsTitle'))).toBeInTheDocument();
    });
  });

  it('opens ConfirmDialog instead of window.confirm when deleting own review', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => true);
    mockGetProductReviewsApi.mockResolvedValue({
      items: [
        {
          id: 'rev-1',
          rating: 5,
          comment: 'Great product',
          createdAt: '2026-01-01T00:00:00Z',
          reviewer: { id: 'buyer-1', fullName: 'Buyer One' },
        },
      ],
      total: 1,
    });
    mockDeleteBuyerProductReviewApi.mockResolvedValue(undefined);

    render(
      <ToastProvider>
        <ProductReviewsSection productId="prod-1" />
      </ToastProvider>,
    );

    const deleteBtn = await screen.findByRole('button', {
      name: i18n.t('guest:product.deleteReview'),
    });
    fireEvent.click(deleteBtn);

    expect(confirmSpy).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', {
      name: i18n.t('guest:product.confirmDeleteTitle'),
    });
    expect(dialog).toBeInTheDocument();
    expect(mockDeleteBuyerProductReviewApi).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('guest:product.confirmDeleteButton') }),
    );

    await waitFor(() => {
      expect(mockDeleteBuyerProductReviewApi).toHaveBeenCalledWith(['order-1'], 'prod-1');
    });
    confirmSpy.mockRestore();
  });
});
