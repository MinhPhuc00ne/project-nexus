import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import StaffBannersPanel from '../StaffBannersPanel';

const mockGetStaffBanners = vi.fn();
const mockDeactivateStaffBanner = vi.fn();

vi.mock('@/features/staff/services/staff', () => ({
  getStaffBanners: () => mockGetStaffBanners(),
  deactivateStaffBanner: (id: string) => mockDeactivateStaffBanner(id),
  getStaffBannerDisableHistory: vi.fn().mockResolvedValue({ items: [] }),
  saveStaffBanner: vi.fn(),
}));

vi.mock('@/features/auction/services/auction.service', () => ({
  getAuctionsApi: vi.fn().mockResolvedValue({ items: [] }),
}));

vi.mock('@/features/catalog/services/banners.service', () => ({
  uploadBannerImage: vi.fn(),
}));

describe('StaffBannersPanel ConfirmDialog', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
    mockGetStaffBanners.mockResolvedValue([
      {
        id: 'banner-1',
        title: 'Spring Showcase Banner',
        imageUrl: 'https://cdn.nexus.test/banner.webp',
        targetUrl: null,
        auctionId: null,
        startsAt: null,
        endsAt: null,
        isActive: true,
        priority: 100,
      },
    ]);
    mockDeactivateStaffBanner.mockResolvedValue(undefined);
  });

  it('opens ConfirmDialog instead of calling window.confirm when disabling a banner', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => true);

    render(<StaffBannersPanel />);

    const disableButton = await screen.findByRole('button', { name: 'Disable banner' });
    fireEvent.click(disableButton);

    expect(confirmSpy).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Disable event banner');
    expect(dialog).toHaveTextContent('Disable banner "Spring Showcase Banner"?');

    const confirmButtons = screen.getAllByRole('button', { name: 'Disable banner' });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(mockDeactivateStaffBanner).toHaveBeenCalledWith('banner-1');
    });

    confirmSpy.mockRestore();
  });
});
