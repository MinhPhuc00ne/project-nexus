import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@nexus/contracts';
import { createSellerRequest, getMySellerRequests } from '@/features/account/services/users';
import {
  getShippingDistricts,
  getShippingProvinces,
  getShippingWards,
} from '@/features/shipping/services/shipping';
import type { SellerUpgradeRequest, UserProfile } from '@/features/account/types/user.types';
import i18n from '../../../i18n';
import UpgradeSellerModal from '../UpgradeSellerModal';

vi.mock('@/features/account/services/users', () => ({
  createSellerRequest: vi.fn(),
  getMySellerRequests: vi.fn(),
}));

vi.mock('@/features/shipping/services/shipping', () => ({
  getShippingProvinces: vi.fn(),
  getShippingDistricts: vi.fn(),
  getShippingWards: vi.fn(),
}));

const buyerProfile: UserProfile = {
  id: 'buyer-1',
  email: 'buyer@nexus.test',
  fullName: 'Alice Buyer',
  phoneNumber: '0901234567',
  avatarUrl: null,
  role: Role.BUYER,
  isSellerActive: false,
  isShopSuspended: false,
  suspensionReason: null,
  currentMode: 'BUYER',
  canToggleSeller: false,
  reputationScore: 100,
  trustLevel: 'GOLD',
  isVerified: true,
  wallet: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('UpgradeSellerModal', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(getShippingProvinces).mockResolvedValue([
      { provinceId: 202, provinceName: 'Ho Chi Minh City', code: 'HCM' },
    ]);
    vi.mocked(getShippingDistricts).mockResolvedValue([
      { districtId: 1442, districtName: 'District 1', code: 'D1' },
    ]);
    vi.mocked(getShippingWards).mockResolvedValue([
      { wardCode: '21012', wardName: 'Ben Nghe Ward' },
    ]);
    await i18n.changeLanguage('en');
  });

  it('renders loading skeleton while seller upgrade history loads', () => {
    vi.mocked(getMySellerRequests).mockReturnValue(new Promise(() => undefined));
    vi.mocked(getShippingProvinces).mockReturnValue(new Promise(() => undefined));

    render(<UpgradeSellerModal isOpen onClose={vi.fn()} profile={buyerProfile} />);

    expect(
      screen.getByRole('status', { name: i18n.t('common:upgradeSeller.loadingProfile') }),
    ).toBeInTheDocument();
  });

  it('renders pending review badge when a PENDING request exists', async () => {
    const pendingRequest: SellerUpgradeRequest = {
      id: 'req-1',
      userId: 'buyer-1',
      storeName: 'Royal Antiques',
      storeDescription: 'Collectibles',
      street: '100 Nguyen Hue',
      ward: 'Ben Nghe Ward',
      district: 'District 1',
      city: 'Ho Chi Minh City',
      phone: '0901234567',
      businessEmail: 'shop@nexus.test',
      identityCardNumber: '001202008888',
      attachmentUrl: 'https://cdn.nexus.test/doc.pdf',
      status: 'PENDING',
      rejectionReason: null,
      reviewedByAdminId: null,
      reviewedAt: null,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    };
    vi.mocked(getMySellerRequests).mockResolvedValue({ total: 1, requests: [pendingRequest] });

    render(<UpgradeSellerModal isOpen onClose={vi.fn()} profile={buyerProfile} />);

    expect(
      await screen.findByText(i18n.t('common:upgradeSeller.pendingBadge')),
    ).toBeInTheDocument();
    expect(screen.getByText('Royal Antiques')).toBeInTheDocument();
  });

  it('cascades province, district, ward FormField controls and disables submit while submitting', async () => {
    vi.mocked(getMySellerRequests).mockResolvedValue({ total: 0, requests: [] });

    let resolveSubmit!: (value: { message: string; request: SellerUpgradeRequest }) => void;
    vi.mocked(createSellerRequest).mockReturnValue(
      new Promise((resolve) => {
        resolveSubmit = resolve;
      }),
    );

    render(<UpgradeSellerModal isOpen onClose={vi.fn()} profile={buyerProfile} />);

    const streetInput = await screen.findByLabelText(
      new RegExp(i18n.t('common:upgradeSeller.streetLabel'), 'i'),
    );
    fireEvent.change(streetInput, { target: { value: '720A Dien Bien Phu' } });

    const provinceSelect = screen.getByLabelText(
      new RegExp(i18n.t('common:upgradeSeller.provinceLabel'), 'i'),
    );
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Ho Chi Minh City' })).toBeInTheDocument();
    });
    fireEvent.change(provinceSelect, { target: { value: '202' } });

    const districtSelect = screen.getByLabelText(
      new RegExp(i18n.t('common:upgradeSeller.districtLabel'), 'i'),
    );
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'District 1' })).toBeInTheDocument();
    });
    fireEvent.change(districtSelect, { target: { value: '1442' } });

    const wardSelect = screen.getByLabelText(
      new RegExp(i18n.t('common:upgradeSeller.wardLabel'), 'i'),
    );
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Ben Nghe Ward' })).toBeInTheDocument();
    });
    fireEvent.change(wardSelect, { target: { value: '21012' } });

    fireEvent.change(
      screen.getByLabelText(new RegExp(i18n.t('common:upgradeSeller.storeNameLabel'), 'i')),
      { target: { value: 'Nexus Crafts' } },
    );
    fireEvent.change(
      screen.getByLabelText(new RegExp(i18n.t('common:upgradeSeller.contactPhoneLabel'), 'i')),
      { target: { value: '0987654321' } },
    );

    const fileInput = screen.getByLabelText(
      new RegExp(i18n.t('common:upgradeSeller.proofFileLabel'), 'i'),
    );
    const file = new File(['proof'], 'id.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    const submitBtn = screen.getByRole('button', {
      name: i18n.t('common:upgradeSeller.submit'),
    });
    const form = submitBtn.closest('form');
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(submitBtn).toBeDisabled();
      expect(submitBtn).toHaveAttribute('aria-busy', 'true');
    });

    resolveSubmit({
      message: 'Submitted',
      request: {
        id: 'req-2',
        userId: 'buyer-1',
        storeName: 'Nexus Crafts',
        storeDescription: null,
        phone: '0987654321',
        businessEmail: null,
        identityCardNumber: null,
        attachmentUrl: null,
        status: 'PENDING',
        rejectionReason: null,
        reviewedByAdminId: null,
        reviewedAt: null,
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
    });

    await waitFor(() => {
      expect(createSellerRequest).toHaveBeenCalledTimes(1);
    });
  });
});
