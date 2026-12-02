import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { ToastProvider } from '../../../components/ToastNotification';
import BuyerAddressesPage from '../BuyerAddressesPage';

const mockGetAddresses = vi.fn();
const mockCreateAddress = vi.fn();
const mockDeleteAddress = vi.fn();
const mockSetDefaultAddress = vi.fn();

vi.mock('@/features/account/services/address', () => ({
  getAddresses: (...args: unknown[]) => mockGetAddresses(...args),
  createAddress: (...args: unknown[]) => mockCreateAddress(...args),
  updateAddress: vi.fn(),
  setDefaultAddress: (...args: unknown[]) => mockSetDefaultAddress(...args),
  deleteAddress: (...args: unknown[]) => mockDeleteAddress(...args),
}));

vi.mock('@/features/shipping/services/shipping', () => ({
  getShippingProvinces: vi
    .fn()
    .mockResolvedValue([{ provinceId: 202, provinceName: 'TP. Hồ Chí Minh', code: '79' }]),
  getShippingDistricts: vi.fn().mockResolvedValue([]),
  getShippingWards: vi.fn().mockResolvedValue([]),
}));

const defaultAddr = {
  id: 'addr-1',
  userId: 'buyer-1',
  recipientName: 'Alice Nguyen',
  phone: '0901234567',
  street: '123 Le Loi',
  ward: 'Ben Nghe',
  district: 'District 1',
  city: 'TP. Hồ Chí Minh',
  isDefault: true,
};

const secondaryAddr = {
  id: 'addr-2',
  userId: 'buyer-1',
  recipientName: 'Bob Tran',
  phone: '0907654321',
  street: '456 Nguyen Hue',
  ward: 'Ben Nghe',
  district: 'District 1',
  city: 'TP. Hồ Chí Minh',
  isDefault: false,
};

function renderAddressesPage() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <BuyerAddressesPage />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe('BuyerAddressesPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
    mockDeleteAddress.mockResolvedValue({ success: true });
    mockSetDefaultAddress.mockResolvedValue({ ...secondaryAddr, isDefault: true });
  });

  it('renders loading skeleton and EmptyState with Add Address CTA when empty', async () => {
    let resolveAddrs!: (addrs: unknown[]) => void;
    mockGetAddresses.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveAddrs = resolve;
        }),
    );

    const { container } = renderAddressesPage();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    await act(async () => {
      resolveAddrs([]);
    });

    await waitFor(() => {
      expect(screen.getByText(i18n.t('buyer:addresses.emptyTitle'))).toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: i18n.t('buyer:addresses.addNow') }),
    ).toBeInTheDocument();
  });

  it('validates fields, warns on unsaved changes, and guards against double-submit', async () => {
    mockGetAddresses.mockResolvedValue([]);
    let resolveCreate!: (val: unknown) => void;
    mockCreateAddress.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCreate = resolve;
        }),
    );

    renderAddressesPage();

    const addBtn = await screen.findByRole('button', { name: i18n.t('buyer:addresses.addNow') });
    fireEvent.click(addBtn);

    const dialog = screen.getByRole('dialog', {
      name: i18n.t('common:address.modalAddTitle'),
    });
    expect(dialog).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: i18n.t('common:address.addAddress') });
    fireEvent.click(submitBtn);

    expect(
      screen.getByText(i18n.t('commerce:addressExtra.missingRecipientError')),
    ).toBeInTheDocument();
    expect(mockCreateAddress).not.toHaveBeenCalled();

    const recipientInput = screen.getByLabelText(
      new RegExp(i18n.t('common:address.recipientNameLabel')),
    );
    const phoneInput = screen.getByLabelText(new RegExp(i18n.t('common:address.phoneLabel')));
    const streetInput = screen.getByLabelText(new RegExp(i18n.t('common:address.streetLabel')));

    fireEvent.change(recipientInput, { target: { value: 'Charlie Pham' } });
    fireEvent.click(screen.getByRole('button', { name: i18n.t('common:address.cancel') }));

    expect(
      screen.getByRole('dialog', { name: i18n.t('commerce:addressExtra.unsavedChangesTitle') }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('commerce:addressExtra.keepEditingAction') }),
    );

    fireEvent.change(phoneInput, { target: { value: '0912345678' } });
    fireEvent.change(streetInput, { target: { value: '720A Dien Bien Phu' } });

    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    expect(mockCreateAddress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: i18n.t('common:address.saving') })).toBeDisabled();

    await act(async () => {
      resolveCreate({
        ...defaultAddr,
        id: 'addr-new',
        recipientName: 'Charlie Pham',
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Charlie Pham')).toBeInTheDocument();
    });
  });

  it('requires ConfirmDialog before deleting a non-default address', async () => {
    mockGetAddresses.mockResolvedValue([defaultAddr, secondaryAddr]);

    renderAddressesPage();

    await screen.findByText('Bob Tran');

    fireEvent.click(
      screen.getByRole('button', { name: `${i18n.t('common:address.deleteTitle')} Bob Tran` }),
    );

    expect(
      screen.getByRole('dialog', { name: i18n.t('commerce:addressExtra.confirmDeleteTitle') }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('commerce:addressExtra.confirmDeleteAction') }),
    );

    await waitFor(() => {
      expect(mockDeleteAddress).toHaveBeenCalledWith('addr-2');
    });
  });
});
