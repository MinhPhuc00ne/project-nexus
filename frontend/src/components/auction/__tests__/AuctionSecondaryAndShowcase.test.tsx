import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuctionStatus, Role } from '@nexus/contracts';
import type { AuctionEntity } from '@/features/auction/services/auction.service';
import i18n from '../../../i18n';
import { DEFAULT_IMAGE_FALLBACK } from '../../common/SafeImage';

const mockRequestAuctionSupportChatApi = vi.fn();
const mockOpenChatConversation = vi.fn();
const mockGetAuctionsApi = vi.fn();
const mockCreateAuctionSocket = vi.fn();
const mockToastSuccess = vi.fn();
const mockNavigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/features/auction/services/auction.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/auction/services/auction.service')>();
  return {
    ...actual,
    requestAuctionSupportChatApi: (...args: unknown[]) => mockRequestAuctionSupportChatApi(...args),
    getAuctionsApi: (...args: unknown[]) => mockGetAuctionsApi(...args),
    createAuctionSocket: (...args: unknown[]) => mockCreateAuctionSocket(...args),
  };
});

vi.mock('../../ToastNotification', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: vi.fn(),
    dismiss: vi.fn(),
  }),
}));

vi.mock('../../chat/chatEvents', () => ({
  openChatConversation: (...args: unknown[]) => mockOpenChatConversation(...args),
}));

vi.mock('@/features/auth/services/auth', () => ({
  getStoredToken: () => 'test-token',
  getStoredUser: () => ({
    id: 'buyer-1',
    fullName: 'Alice Buyer',
    email: 'alice@example.com',
    role: Role.BUYER,
    isSellerActive: false,
    currentMode: 'BUYER',
  }),
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'buyer-1',
      fullName: 'Alice Buyer',
      email: 'alice@example.com',
      role: Role.BUYER,
      isSellerActive: false,
      currentMode: 'BUYER',
    },
    storedUser: null,
    token: 'test-token',
    isAuthenticated: true,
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
import AuctionLifecycleNotifier from '../AuctionLifecycleNotifier';
import { CinematicAuctionIntro } from '../CinematicAuctionIntro';
import SimilarAuctionsSection from '../SimilarAuctionsSection';
import { SellerGalleryFrame3D } from '../showcase/SellerGalleryFrame3D';
import { Museum3DCanvas } from '../showcase/Museum3DCanvas';
import { AuctionShowcaseHUD } from '../showcase/AuctionShowcaseHUD';

describe('Secondary and Showcase Auction Components', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.clearAllMocks();
  });

  it('AuctionSupportRequest opens Dialog, submits request, and opens chat conversation', async () => {
    mockRequestAuctionSupportChatApi.mockResolvedValueOnce({ id: 'conv-42' });

    render(
      <MemoryRouter>
        <AuctionSupportRequest auctionId="auc-1" />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Request support' }));
    expect(screen.getByRole('dialog', { name: 'Auction Support Request' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Support details/i), {
      target: { value: 'Need certificate verification help' },
    });
    expect(screen.getByText('34/1500 characters')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));

    await waitFor(() => {
      expect(mockRequestAuctionSupportChatApi).toHaveBeenCalledWith(
        'auc-1',
        'Need certificate verification help',
      );
      expect(mockOpenChatConversation).toHaveBeenCalledWith('conv-42');
    });
  });

  it('SimilarAuctionsSection renders SafeImage, videoBadge i18n, and accessible favorite toggle', () => {
    const onToggleLike = vi.fn();
    render(
      <MemoryRouter>
        <SimilarAuctionsSection
          watches={[
            {
              id: 'sim-1',
              badge: { text: 'LIVE BID', type: 'live' },
              brand: 'Luxury',
              title: 'Collector Chrono',
              image: 'https://cdn.example.com/watch.jpg',
              priceLabel: 'Current price:',
              price: '12,000,000 ₫',
              usdPrice: '≈ $500 USD',
              statusLabel: 'Status:',
              statusVal: 'Live',
              statusType: 'blue',
              hasItems: true,
              hasVideo: true,
            },
          ]}
          likedSimilar={{ 'sim-1': false }}
          onToggleLike={onToggleLike}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('4K Video')).toBeInTheDocument();
    const favBtn = screen.getByRole('button', { name: 'Add to favorites' });
    expect(favBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(favBtn);
    expect(onToggleLike).toHaveBeenCalledWith('sim-1');
  });

  it('SellerGalleryFrame3D uses DEFAULT_IMAGE_FALLBACK and defaultSellerArchive without Unsplash', () => {
    render(<SellerGalleryFrame3D title="Exhibition Watch" lotNumber={2} images={[]} />);

    const img = screen.getByAltText('Exhibition Watch') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(DEFAULT_IMAGE_FALLBACK);
    expect(screen.getByText(/Seller Archive/i)).toBeInTheDocument();
  });

  it('Museum3DCanvas renders static frame without requestAnimationFrame when prefers-reduced-motion matches', () => {
    const origMatchMedia = window.matchMedia;
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    const getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      save: vi.fn(),
      restore: vi.fn(),
      scale: vi.fn(),
      clearRect: vi.fn(),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      ellipse: vi.fn(),
      arc: vi.fn(),
    } as unknown as CanvasRenderingContext2D);

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    try {
      render(
        <Museum3DCanvas
          presetKey="preset_watch"
          accentColor="#f59e0b"
          secondaryColor="#38bdf8"
          modelLabel="Luxury Watch"
        />,
      );
      expect(rafSpy).not.toHaveBeenCalled();
    } finally {
      window.matchMedia = origMatchMedia;
      rafSpy.mockRestore();
      getContextSpy.mockRestore();
    }
  });

  it('AuctionLifecycleNotifier joins active rooms, renders live banner on auction:started, and navigates or dismisses', async () => {
    type Handler = (...args: unknown[]) => void;
    const socketHandlers = new Map<string, Handler[]>();
    let onStartedCb: Handler | null = null;
    const mockConnection = {
      socket: {
        on: (event: string, cb: Handler) => {
          socketHandlers.set(event, [...(socketHandlers.get(event) ?? []), cb]);
        },
      },
      joinRoom: vi.fn(),
      leaveRoom: vi.fn(),
      onAuctionStarted: (cb: Handler) => {
        onStartedCb = cb;
      },
      disconnect: vi.fn(),
    };

    mockCreateAuctionSocket.mockReturnValue(mockConnection);
    mockGetAuctionsApi.mockResolvedValue({ items: [{ id: 'active-1' }] });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuctionLifecycleNotifier />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(mockConnection.joinRoom).toHaveBeenCalledWith('active-1');
    });

    act(() => {
      onStartedCb?.({ auctionId: 'started-9', title: 'Grand Watch Gala' });
    });

    const banner = await screen.findByRole('complementary', { name: 'Live auction notification' });
    expect(banner).toBeInTheDocument();
    expect(screen.getByText('Grand Watch Gala')).toBeInTheDocument();
    expect(mockToastSuccess).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Join/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/auction/started-9');
    expect(
      screen.queryByRole('complementary', { name: 'Live auction notification' }),
    ).not.toBeInTheDocument();
  });

  it('CinematicAuctionIntro renders video dialog, switches lot, toggles mute, and closes on Skip or Escape', () => {
    const playSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockImplementation(() => Promise.resolve());
    const pauseSpy = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const onClose = vi.fn();
    const onSelectLot = vi.fn();

    const sampleAuction: AuctionEntity = {
      id: 'auc-cin-1',
      title: 'Cinematic Gala Session',
      status: AuctionStatus.ACTIVE,
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 3600_000).toISOString(),
      originalEndTime: new Date(Date.now() + 3600_000).toISOString(),
      startingPrice: 10000000,
      bidIncrement: 500000,
      currentHighestBid: 10000000,
      totalBidsCount: 0,
      isExtended: false,
      videoUrl: 'https://cdn.example.com/intro.mp4',
      items: [
        {
          id: 'lot-1',
          lotNumber: 1,
          title: 'Chronograph A',
          startingPrice: 10000000,
          images: [],
        },
        {
          id: 'lot-2',
          lotNumber: 2,
          title: 'Tourbillon B',
          startingPrice: 20000000,
          images: [],
        },
      ],
      bids: [],
    };

    try {
      render(
        <CinematicAuctionIntro
          isOpen
          onClose={onClose}
          auction={sampleAuction}
          selectedLotIndex={0}
          onSelectLot={onSelectLot}
        />,
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Cinematic Gala Session')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Tourbillon B/i }));
      expect(onSelectLot).toHaveBeenCalledWith(1);

      fireEvent.click(screen.getByRole('button', { name: 'Unmute — M' }));
      expect(screen.getByRole('button', { name: 'Mute — M' })).toBeInTheDocument();

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole('button', { name: /Skip video/i }));
      expect(onClose).toHaveBeenCalledTimes(2);
    } finally {
      playSpy.mockRestore();
      pauseSpy.mockRestore();
    }
  });

  it('AuctionShowcaseHUD renders admin-replay dialog, supports mute, lot jump, and close replay', () => {
    const getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      save: vi.fn(),
      restore: vi.fn(),
      scale: vi.fn(),
      clearRect: vi.fn(),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      ellipse: vi.fn(),
      arc: vi.fn(),
    } as unknown as CanvasRenderingContext2D);

    const onComplete = vi.fn();
    const onCancel = vi.fn();

    try {
      render(
        <AuctionShowcaseHUD
          auctionTitle="3D Museum Watch Gala"
          playbackMode="admin-replay"
          items={[
            {
              id: 'hud-lot-1',
              lotNumber: 1,
              title: 'Royal Oak Perpetual',
              startingPrice: 50000000,
              bidIncrement: 1000000,
              threeModelKey: 'preset_watch',
              images: [],
            },
          ]}
          onComplete={onComplete}
          onCancel={onCancel}
        />,
      );

      expect(
        screen.getByRole('dialog', { name: 'Intro video for auction 3D Museum Watch Gala' }),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Mute' }));
      expect(screen.getByRole('button', { name: 'Unmute' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Lot #1' }));
      expect(screen.getByText(/LOT #01 \/ 01/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Close replay/i }));
      expect(onCancel).toHaveBeenCalledTimes(1);
    } finally {
      getContextSpy.mockRestore();
    }
  });
});
