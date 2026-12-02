import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuctionStatus } from '@nexus/contracts';
import i18n from '../../../i18n';
import type { AuctionEntity } from '@/features/auction/services/auction.service';
import { DEFAULT_IMAGE_FALLBACK } from '../../common/SafeImage';
import AuctionGallery from '../AuctionGallery';

const mockOpenChatWithUser = vi.fn();

vi.mock('../../chat/chatEvents', () => ({
  openChatWithUser: (...args: unknown[]) => mockOpenChatWithUser(...args),
}));

const sampleAuction: AuctionEntity = {
  id: 'auction-gal-1',
  title: 'Rare Mechanical Watch',
  status: AuctionStatus.ACTIVE,
  startTime: new Date().toISOString(),
  endTime: new Date(Date.now() + 3600_000).toISOString(),
  originalEndTime: new Date(Date.now() + 3600_000).toISOString(),
  startingPrice: 5000000,
  bidIncrement: 250000,
  currentHighestBid: 5000000,
  totalBidsCount: 0,
  isExtended: false,
  seller: {
    id: 'seller-1',
    fullName: 'Chrono Vault Shop',
  },
  items: [
    {
      id: 'lot-1',
      lotNumber: 1,
      title: 'Caliber 89',
      appraisalCertificateNumber: 'CERT-001',
      images: ['/uploads/a.jpg', '/uploads/b.jpg'],
    },
  ],
};

describe('AuctionGallery', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.clearAllMocks();
  });

  it('switches between HD Photo and Appraisal Record modes', () => {
    const setViewerMode = vi.fn();
    render(
      <MemoryRouter>
        <AuctionGallery
          viewerMode="photo"
          setViewerMode={setViewerMode}
          selectedThumb={0}
          setSelectedThumb={vi.fn()}
          rotationAngle={0}
          setRotationAngle={vi.fn()}
          thumbnails={[
            { label: 'Main photo', src: 'https://cdn.example.com/a.jpg' },
            { label: 'Side photo', src: 'https://cdn.example.com/b.jpg' },
          ]}
          auction={sampleAuction}
          currentLot={sampleAuction.items![0]}
          hasItems
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Appraisal Record' }));
    expect(setViewerMode).toHaveBeenCalledWith('lidar');
  });

  it('selects thumbnail and falls back safely to DEFAULT_IMAGE_FALLBACK on broken image', () => {
    const setSelectedThumb = vi.fn();
    render(
      <MemoryRouter>
        <AuctionGallery
          viewerMode="photo"
          setViewerMode={vi.fn()}
          selectedThumb={0}
          setSelectedThumb={setSelectedThumb}
          rotationAngle={0}
          setRotationAngle={vi.fn()}
          thumbnails={[
            { label: 'Main photo', src: 'https://cdn.example.com/broken.jpg' },
            { label: 'Side photo', src: 'https://cdn.example.com/side.jpg' },
          ]}
          auction={sampleAuction}
          currentLot={sampleAuction.items![0]}
          hasItems
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Side photo' }));
    expect(setSelectedThumb).toHaveBeenCalledWith(1);

    const mainImage = screen.getAllByAltText('Main photo')[0] as HTMLImageElement;
    fireEvent.error(mainImage);
    expect(mainImage.getAttribute('src')).toBe(DEFAULT_IMAGE_FALLBACK);
  });

  it('renders consign CTA when session has no items and triggers openChatWithUser on Ask Seller', () => {
    render(
      <MemoryRouter>
        <AuctionGallery
          viewerMode="photo"
          setViewerMode={vi.fn()}
          selectedThumb={0}
          setSelectedThumb={vi.fn()}
          rotationAngle={0}
          setRotationAngle={vi.fn()}
          thumbnails={[]}
          auction={{ ...sampleAuction, items: [], product: undefined, imageUrl: null }}
          hasItems={false}
          hasBanner={false}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Consign Item to This Session' })).toHaveAttribute(
      'href',
      '/seller/auctions/consignments',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ask Seller' }));
    expect(mockOpenChatWithUser).toHaveBeenCalledWith({
      userId: 'seller-1',
      userName: 'Chrono Vault Shop',
    });
  });
});
