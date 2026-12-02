import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import StaffAuctionSupportPanel from '../StaffAuctionSupportPanel';

const mockGetStaffAuctionOverviewApi = vi.fn();
const mockGetAdminAuctionItemsApi = vi.fn();
const mockReviewAuctionItemApi = vi.fn();

vi.mock('@/features/auction/services/auction.service', () => ({
  createAuctionSocket: () => ({
    onAuctionStarted: vi.fn(),
    socket: { off: vi.fn() },
    disconnect: vi.fn(),
  }),
  getStaffAuctionOverviewApi: () => mockGetStaffAuctionOverviewApi(),
  getAdminAuctionItemsApi: (id: string) => mockGetAdminAuctionItemsApi(id),
  listAdminAuctionAwardsApi: vi.fn().mockResolvedValue([]),
  listAdminAuctionComplaintsApi: vi.fn().mockResolvedValue([]),
  getAuctionIntroShowcaseApi: vi.fn().mockResolvedValue({ isIntroActive: false }),
  reviewAuctionItemApi: (id: string, payload: unknown) => mockReviewAuctionItemApi(id, payload),
  adminEndAuctionLotApi: vi.fn(),
  adminLockConsignmentApi: vi.fn(),
  adminStartAuctionApi: vi.fn(),
  saveAdminAuctionLotNoteApi: vi.fn(),
}));

describe('StaffAuctionSupportPanel reject consignment Dialog', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');

    mockGetStaffAuctionOverviewApi.mockResolvedValue({
      auctions: [
        {
          id: 'auc-1',
          title: 'Evening Collectibles Auction',
          status: 'SCHEDULED',
          startTime: '2026-12-03T12:00:00Z',
          isConsignmentLocked: false,
        },
      ],
    });

    mockGetAdminAuctionItemsApi.mockResolvedValue({
      items: [
        {
          id: 'item-1',
          title: 'Vintage Camera Lot',
          status: 'PENDING_REVIEW',
          seller: { fullName: 'Seller One' },
          startingPrice: 1200000,
          proposedStartingPrice: 1200000,
          lotNumber: 1,
          lotStatus: 'PENDING',
          staffNote: '',
        },
      ],
    });

    mockReviewAuctionItemApi.mockResolvedValue({});
  });

  it('opens an M1 Dialog instead of window.prompt when rejecting a consignment item', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => 'unused');

    render(
      <MemoryRouter>
        <StaffAuctionSupportPanel />
      </MemoryRouter>,
    );

    const detailsBtn = await screen.findByRole('button', { name: 'Details' });
    fireEvent.click(detailsBtn);

    const rejectBtn = await screen.findByRole('button', { name: 'Reject item' });
    fireEvent.click(rejectBtn);

    expect(promptSpy).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Reject consignment item');
    expect(dialog).toHaveTextContent('Vintage Camera Lot');

    const reasonInput = screen.getByLabelText(/Rejection reason/i);
    fireEvent.change(reasonInput, { target: { value: 'Missing serial number photo' } });

    const confirmBtn = screen.getByRole('button', { name: 'Confirm rejection' });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockReviewAuctionItemApi).toHaveBeenCalledWith('item-1', {
        action: 'REJECT',
        rejectionReason: 'Missing serial number photo',
      });
    });

    promptSpy.mockRestore();
  });
});
