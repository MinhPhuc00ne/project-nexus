import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';

const mockCreateAuctionComplaintApi = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('@/features/auction/services/auction.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/auction/services/auction.service')>();
  return {
    ...actual,
    createAuctionComplaintApi: (...args: unknown[]) => mockCreateAuctionComplaintApi(...args),
  };
});

vi.mock('../../ToastNotification/useToast', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    dismiss: vi.fn(),
  }),
}));

import AuctionComplaintModal from '../AuctionComplaintModal';

describe('AuctionComplaintModal', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.clearAllMocks();
  });

  it('returns null when closed', () => {
    const { container } = render(
      <AuctionComplaintModal auctionId="auction-1" isOpen={false} onClose={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('shows inline validation alert when submitting an empty complaint reason', () => {
    render(
      <AuctionComplaintModal
        auctionId="auction-1"
        lotTitle="Lot #1 Vintage Watch"
        isOpen
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Submit Complaint' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter the complaint reason and details.',
    );
    expect(mockCreateAuctionComplaintApi).not.toHaveBeenCalled();
  });

  it('requires ConfirmDialog confirmation and prevents double-submit while API is pending', async () => {
    let resolveComplaint!: () => void;
    mockCreateAuctionComplaintApi.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveComplaint = resolve;
        }),
    );

    const onClose = vi.fn();
    const onSuccess = vi.fn();
    render(
      <AuctionComplaintModal
        auctionId="auction-1"
        auctionItemId="lot-1"
        lotTitle="Lot #1 Vintage Watch"
        isOpen
        onClose={onClose}
        onSuccess={onSuccess}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText(/Describe the incident/i), {
      target: { value: '  Payment window closed early due to glitch.  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit Complaint' }));

    expect(screen.getByRole('dialog', { name: 'Submit Formal Complaint' })).toBeInTheDocument();
    expect(mockCreateAuctionComplaintApi).not.toHaveBeenCalled();

    const confirmBtn = screen.getByRole('button', { name: 'Confirm and Submit' });
    fireEvent.click(confirmBtn);
    fireEvent.click(confirmBtn);

    expect(mockCreateAuctionComplaintApi).toHaveBeenCalledTimes(1);
    expect(mockCreateAuctionComplaintApi).toHaveBeenCalledWith('auction-1', {
      auctionItemId: 'lot-1',
      reason: 'Payment window closed early due to glitch.',
    });
    expect(confirmBtn).toHaveAttribute('aria-busy', 'true');
    expect(confirmBtn).toBeDisabled();

    await act(async () => {
      resolveComplaint();
    });

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith(
        'Complaint submitted! Administrators will review and respond promptly.',
      );
      expect(onSuccess).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('displays sanitized error alert when submission fails', async () => {
    mockCreateAuctionComplaintApi.mockRejectedValueOnce(new Error('Network error'));

    render(<AuctionComplaintModal auctionId="auction-1" isOpen onClose={vi.fn()} />);

    fireEvent.change(screen.getByPlaceholderText(/Describe the incident/i), {
      target: { value: 'Disputing overdue status.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit Complaint' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm and Submit' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Unable to submit complaint. Please try again later.',
      );
    });
  });

  it('resets reason, error alert, and ConfirmDialog state when closed and reopened without unmounting', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <AuctionComplaintModal auctionId="auction-1" isOpen onClose={onClose} />,
    );

    fireEvent.change(screen.getByPlaceholderText(/Describe the incident/i), {
      target: { value: 'Draft complaint text' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit Complaint' }));
    expect(screen.getByRole('dialog', { name: 'Submit Formal Complaint' })).toBeInTheDocument();

    rerender(<AuctionComplaintModal auctionId="auction-1" isOpen={false} onClose={onClose} />);
    rerender(<AuctionComplaintModal auctionId="auction-1" isOpen onClose={onClose} />);

    expect(screen.getByPlaceholderText(/Describe the incident/i)).toHaveValue('');
    expect(
      screen.queryByRole('dialog', { name: 'Submit Formal Complaint' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
