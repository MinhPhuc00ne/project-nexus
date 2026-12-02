import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import i18n from '../../../i18n';
import { DEFAULT_IMAGE_FALLBACK } from '../../common/SafeImage';

const mockGetStoredToken = vi.fn();
const mockGetStoredUser = vi.fn();
const mockRequestAuctionSupportChatApi = vi.fn();
const mockOpenChatConversation = vi.fn();

vi.mock('@/features/auth/services/auth', () => ({
  getStoredToken: () => mockGetStoredToken(),
  getStoredUser: () => mockGetStoredUser(),
}));

vi.mock('@/features/auction/services/auction.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/auction/services/auction.service')>();
  return {
    ...actual,
    requestAuctionSupportChatApi: (...args: unknown[]) => mockRequestAuctionSupportChatApi(...args),
  };
});

vi.mock('../../chat/chatEvents', () => ({
  openChatConversation: (...args: unknown[]) => mockOpenChatConversation(...args),
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockGetStoredUser(),
    storedUser: mockGetStoredUser(),
    token: mockGetStoredToken(),
    isAuthenticated: Boolean(mockGetStoredToken()),
    isLoading: false,
    isAdmin: false,
    isStaff: false,
    isSeller: false,
    activeMode: 'BUYER',
    switchActiveMode: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    refreshProfile: vi.fn(),
    setProfile: vi.fn(),
  }),
}));

import AuctionSupportRequest from '../AuctionSupportRequest';
import SimilarAuctionsSection from '../SimilarAuctionsSection';

describe('AuctionSupportRequest & SimilarAuctionsSection', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.clearAllMocks();
  });

  it('opens support Dialog for authenticated buyer and submits message', async () => {
    mockGetStoredToken.mockReturnValue('token-123');
    mockGetStoredUser.mockReturnValue({ id: 'u1', role: Role.BUYER });
    mockRequestAuctionSupportChatApi.mockResolvedValue({ id: 'conv-42' });

    render(
      <MemoryRouter>
        <AuctionSupportRequest auctionId="auction-7" />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Request support' }));
    expect(screen.getByRole('dialog', { name: 'Auction Support Request' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Support details/i), {
      target: { value: 'Question about shipping.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));

    await waitFor(() => {
      expect(mockRequestAuctionSupportChatApi).toHaveBeenCalledWith(
        'auction-7',
        'Question about shipping.',
      );
      expect(mockOpenChatConversation).toHaveBeenCalledWith('conv-42');
    });
  });

  it('renders SimilarAuctionsSection with SafeImage, localized 4K Video badge, and accessible favorite toggle', () => {
    const onToggleLike = vi.fn();
    render(
      <MemoryRouter>
        <SimilarAuctionsSection
          watches={[
            {
              id: 'auc-2',
              badge: { text: 'LIVE BID', type: 'live' },
              brand: 'Watches',
              title: 'Diver Automatic',
              image: 'https://cdn.example.com/broken.webp',
              priceLabel: 'Current price:',
              price: '15,000,000 ₫',
              usdPrice: '≈ $625 USD',
              statusLabel: 'Status:',
              statusVal: 'Live',
              statusType: 'blue',
              hasItems: true,
              hasVideo: true,
            },
          ]}
          likedSimilar={{ 'auc-2': false }}
          onToggleLike={onToggleLike}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('4K Video')).toBeInTheDocument();
    const img = screen.getByRole('img', { name: 'Diver Automatic' });
    fireEvent.error(img);
    expect(img).toHaveAttribute('src', DEFAULT_IMAGE_FALLBACK);

    const favBtn = screen.getByRole('button', { name: 'Add to favorites' });
    expect(favBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(favBtn);
    expect(onToggleLike).toHaveBeenCalledWith('auc-2');
  });
});
