import React, { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, Edit2, Plus } from 'lucide-react';
import { Badge, Button, Card, CardContent, Radio } from '@/components/ui';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { UserAddress } from '@/features/account/services/address';
import type { ShippingAddressInput } from '@/features/orders/services/orders';
import CheckoutAddressForm from './CheckoutAddressForm';

interface CheckoutAddressSectionProps {
  addresses: UserAddress[];
  selectedAddressId: string;
  onSelectAddressId: (id: string) => void;
  currentAddress: ShippingAddressInput;
  onSaveNewAddress: (addr: ShippingAddressInput) => Promise<void>;
  showToast: (msg: string, variant?: 'success' | 'error') => void;
}

const EMPTY_FORM_STATE: ShippingAddressInput = {
  recipientName: '',
  phone: '',
  city: 'TP. Hồ Chí Minh',
  district: '',
  ward: '',
  street: '',
};

export const CheckoutAddressSection: React.FC<CheckoutAddressSectionProps> = ({
  addresses,
  selectedAddressId,
  onSelectAddressId,
  currentAddress,
  onSaveNewAddress,
  showToast,
}) => {
  const { t } = useTranslation('commerce');
  const [mode, setMode] = useState<'VIEW' | 'SELECT' | 'NEW'>(
    addresses.length > 0 ? 'VIEW' : 'NEW',
  );
  const [savingAddress, setSavingAddress] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const [formState, setFormState] = useState<ShippingAddressInput>({
    recipientName: currentAddress.recipientName || '',
    phone: currentAddress.phone || '',
    city: currentAddress.city || 'TP. Hồ Chí Minh',
    district: currentAddress.district || '',
    ward: currentAddress.ward || '',
    street: currentAddress.street || '',
  });
  const initialSnapshotRef = useRef<string>(JSON.stringify(EMPTY_FORM_STATE));

  useEffect(() => {
    if (addresses.length > 0) {
      if (mode === 'NEW' && !formState.recipientName) {
        setMode('VIEW');
      }
    } else {
      setMode('NEW');
    }
  }, [addresses.length, formState.recipientName, mode]);

  const isFormDirty = mode === 'NEW' && JSON.stringify(formState) !== initialSnapshotRef.current;

  useEffect(() => {
    if (!isFormDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isFormDirty]);

  const activeAddress = addresses.find((a) => a.id === selectedAddressId);
  const displayAddress = activeAddress
    ? {
        recipientName: activeAddress.recipientName,
        phone: activeAddress.phone,
        city: activeAddress.city,
        district: activeAddress.district || '',
        ward: activeAddress.ward || '',
        street: activeAddress.street,
        isDefault: activeAddress.isDefault,
      }
    : {
        recipientName: currentAddress.recipientName,
        phone: currentAddress.phone,
        city: currentAddress.city,
        district: currentAddress.district || '',
        ward: currentAddress.ward || '',
        street: currentAddress.street,
        isDefault: false,
      };

  const formattedAddress = [
    displayAddress.street,
    displayAddress.ward,
    displayAddress.district,
    displayAddress.city,
  ]
    .filter(Boolean)
    .join(', ');

  const handleSubmitNew = async (e: FormEvent) => {
    e.preventDefault();
    if (savingAddress) return;
    if (!formState.recipientName.trim() || !formState.phone.trim() || !formState.street.trim()) {
      showToast(t('checkout.missingAddressFields'), 'error');
      return;
    }
    setSavingAddress(true);
    try {
      await onSaveNewAddress(formState);
      setMode('VIEW');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleCancelNew = () => {
    if (isFormDirty) {
      setShowDiscardConfirm(true);
      return;
    }
    setMode('SELECT');
  };

  return (
    <>
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <MapPin className="text-[var(--color-primary)]" size={18} aria-hidden="true" />
              <span>{t('checkout.ghnAddressTitle')}</span>
            </h2>

            {mode === 'VIEW' && (
              <Button type="button" variant="outline" size="sm" onClick={() => setMode('SELECT')}>
                <Edit2 size={13} aria-hidden="true" />
                <span>{t('checkout.change')}</span>
              </Button>
            )}

            {mode === 'SELECT' && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setMode('VIEW')}>
                {t('checkout.close')}
              </Button>
            )}
          </div>

          {mode === 'VIEW' && (
            <div className="space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  {displayAddress.recipientName || t('checkout.noRecipientName')}
                </span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">
                  •
                </span>
                <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
                  {displayAddress.phone}
                </span>
                {displayAddress.isDefault && (
                  <Badge variant="primary" size="sm">
                    {t('checkout.defaultBadge')}
                  </Badge>
                )}
              </div>
              <p className="leading-relaxed text-[var(--text-secondary)]">
                {formattedAddress || t('checkout.noStreetDetails')}
              </p>
            </div>
          )}

          {mode === 'SELECT' && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                {t('checkout.selectFromAddressBook')}
              </p>
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {addresses.map((a) => {
                  const isSelected = selectedAddressId === a.id;
                  return (
                    <div
                      key={a.id}
                      className={`rounded-xl border px-3 py-2.5 transition ${
                        isSelected
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 ring-1 ring-[var(--color-primary)]/30'
                          : 'border-[var(--border-default)] bg-[var(--bg-elevated)]/50 hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <Radio
                        name="shippingAddressChoice"
                        checked={isSelected}
                        onChange={() => {
                          onSelectAddressId(a.id);
                          setMode('VIEW');
                        }}
                        label={
                          <span className="inline-flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-[var(--text-primary)]">
                              {a.recipientName}
                            </span>
                            <span className="text-[var(--text-muted)]" aria-hidden="true">
                              •
                            </span>
                            <span className="text-[var(--text-secondary)] tabular-nums">
                              {a.phone}
                            </span>
                            {a.isDefault && (
                              <Badge variant="primary" size="sm">
                                {t('checkout.defaultBadge')}
                              </Badge>
                            )}
                          </span>
                        }
                        description={
                          <span className="block text-xs text-[var(--text-secondary)]">
                            {[a.street, a.ward, a.district, a.city].filter(Boolean).join(', ')}
                          </span>
                        }
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3">
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="px-0"
                  onClick={() => {
                    initialSnapshotRef.current = JSON.stringify(EMPTY_FORM_STATE);
                    setFormState({ ...EMPTY_FORM_STATE });
                    setMode('NEW');
                  }}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>{t('checkout.addNewAddress')}</span>
                </Button>

                <Button type="button" variant="outline" size="sm" onClick={() => setMode('VIEW')}>
                  {t('checkout.done')}
                </Button>
              </div>
            </div>
          )}

          {mode === 'NEW' && (
            <CheckoutAddressForm
              formState={formState}
              setFormState={setFormState}
              addressesCount={addresses.length}
              saving={savingAddress}
              onSubmit={(e) => void handleSubmitNew(e)}
              onCancel={handleCancelNew}
            />
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={showDiscardConfirm}
        onOpenChange={setShowDiscardConfirm}
        title={t('checkout.unsavedAddressConfirmTitle')}
        description={t('checkout.unsavedAddressConfirmDesc')}
        confirmLabel={t('checkout.discardChanges')}
        cancelLabel={t('checkout.keepEditing')}
        variant="destructive"
        onConfirm={() => {
          setShowDiscardConfirm(false);
          setMode('SELECT');
        }}
      />
    </>
  );
};

export default CheckoutAddressSection;
