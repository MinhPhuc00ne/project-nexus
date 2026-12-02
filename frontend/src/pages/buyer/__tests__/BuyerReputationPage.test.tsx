import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import BuyerReputationPage from '../BuyerReputationPage';

const mockGetReputationSummaryApi = vi.fn();
const mockGetReputationLogsApi = vi.fn();

vi.mock('@/features/account/services/reputation.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/account/services/reputation.service')>();
  return {
    ...actual,
    getReputationSummaryApi: (...args: unknown[]) => mockGetReputationSummaryApi(...args),
    getReputationLogsApi: (...args: unknown[]) => mockGetReputationLogsApi(...args),
  };
});

function renderReputationPage() {
  return render(
    <MemoryRouter>
      <BuyerReputationPage />
    </MemoryRouter>,
  );
}

describe('BuyerReputationPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('renders loading skeleton while fetching and EmptyState when no logs exist', async () => {
    let resolveSummary!: (val: unknown) => void;
    mockGetReputationSummaryApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSummary = resolve;
        }),
    );
    mockGetReputationLogsApi.mockResolvedValue({ items: [], total: 0, page: 1, limit: 10 });

    const { container } = renderReputationPage();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    await act(async () => {
      resolveSummary({
        userId: 'buyer-1',
        score: 100,
        trustLevel: 'GOOD',
        isSuspended: false,
        canSell: true,
        isVerifiedShop: false,
      });
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('buyer:reputationPage.emptyTitle'))).toBeInTheDocument();
    });
  });

  it('renders Lucide icons instead of emojis and displays audit logs in M1 Table', async () => {
    mockGetReputationSummaryApi.mockResolvedValue({
      userId: 'buyer-1',
      score: 125,
      trustLevel: 'EXCELLENT',
      isSuspended: false,
      canSell: true,
      isVerifiedShop: true,
    });
    mockGetReputationLogsApi.mockResolvedValue({
      items: [
        {
          id: 'log-1',
          userId: 'buyer-1',
          deltaPoints: 5,
          balanceAfter: 125,
          reason: 'Order completed on time',
          penaltyType: null,
          referenceId: 'a1b2c3d4-0000-0000-0000-000000000000',
          createdAt: '2026-10-10T10:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
    });

    const { container } = renderReputationPage();

    await waitFor(() => {
      expect(screen.getByText('Order completed on time')).toBeInTheDocument();
    });

    const text = container.textContent ?? '';
    for (const emoji of ['💎', '🛡️', '🥈', '⚠️', '🚫']) {
      expect(text).not.toContain(emoji);
    }

    const region = screen.getByRole('region', {
      name: i18n.t('buyer:reputationPage.historyTableAria'),
    });
    expect(region).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText(/\+5 pts/)).toBeInTheDocument();
    expect(screen.getByText(/#REF-A1B2C3/)).toBeInTheDocument();
  });
});
