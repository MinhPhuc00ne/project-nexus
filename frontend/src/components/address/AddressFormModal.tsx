import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';
import {
  Button,
  Checkbox,
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
} from '@/components/ui';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { UserAddress } from '@/features/account/services/address';
import AdministrativeAddressSelect from './AdministrativeAddressSelect';

export interface AddressFormData {
  recipientName: string;
  phone: string;
  city: string;
  district: string;
  ward: string;
  street: string;
  isDefault: boolean;
}

interface AddressFieldErrors {
  recipientName?: string;
  phone?: string;
  city?: string;
  street?: string;
}

interface AddressFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingAddress: UserAddress | null;
  form: AddressFormData;
  setForm: (form: AddressFormData) => void;
  formError: string;
  saving: boolean;
  onSubmit: (e: FormEvent) => void;
}

const PHONE_REGEX = /^\+?\d{9,15}$/;

export default function AddressFormModal({
  isOpen,
  onClose,
  editingAddress,
  form,
  setForm,
  formError,
  saving,
  onSubmit,
}: AddressFormModalProps) {
  const { t } = useTranslation(['common', 'commerce']);
  const formId = useId();
  const recipientId = `${formId}-recipient`;
  const phoneId = `${formId}-phone`;
  const cityId = `${formId}-city`;
  const districtId = `${formId}-district`;
  const wardId = `${formId}-ward`;
  const streetId = `${formId}-street`;

  const [fieldErrors, setFieldErrors] = useState<AddressFieldErrors>({});
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const initialSnapshotRef = useRef<string>('');
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      initialSnapshotRef.current = JSON.stringify(form);
      setFieldErrors({});
      setShowDiscardConfirm(false);
    }
    if (!isOpen) {
      setShowDiscardConfirm(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, form]);

  const isDirty = isOpen && JSON.stringify(form) !== initialSnapshotRef.current;

  useEffect(() => {
    if (!isOpen || !isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isOpen, isDirty]);

  const focusFirstError = (errors: AddressFieldErrors) => {
    let firstId: string | null = null;
    if (errors.recipientName) firstId = recipientId;
    else if (errors.phone) firstId = phoneId;
    else if (errors.city) firstId = cityId;
    else if (errors.street) firstId = streetId;
    if (!firstId) return;
    const node = document.getElementById(firstId);
    if (node) {
      node.focus();
      node.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: AddressFieldErrors = {};
    if (!form.recipientName.trim()) {
      nextErrors.recipientName = t('commerce:addressExtra.missingRecipientError');
    }
    if (!form.phone.trim() || !PHONE_REGEX.test(form.phone.trim())) {
      nextErrors.phone = t('commerce:addressExtra.invalidPhoneError');
    }
    if (!form.city.trim()) {
      nextErrors.city = t('commerce:addressExtra.missingCityError');
    }
    if (!form.street.trim()) {
      nextErrors.street = t('commerce:addressExtra.missingStreetError');
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }

    setFieldErrors({});
    onSubmit(e);
  };

  const requestClose = () => {
    if (saving) return;
    if (isDirty) {
      setShowDiscardConfirm(true);
      return;
    }
    onClose();
  };

  let submitLabel = t('common:address.addAddress');
  if (saving) {
    submitLabel = t('common:address.saving');
  } else if (editingAddress) {
    submitLabel = t('common:address.saveChanges');
  }

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) requestClose();
        }}
        size="md"
        closeOnEsc={!saving && !showDiscardConfirm}
        closeOnOverlay={!saving && !showDiscardConfirm}
        showCloseButton={!saving}
        closeLabel={t('common:actions.close')}
      >
        <DialogHeader>
          <DialogTitle>
            {editingAddress
              ? t('common:address.modalEditTitle')
              : t('common:address.modalAddTitle')}
          </DialogTitle>
        </DialogHeader>

        <form noValidate onSubmit={handleFormSubmit} className="flex flex-col overflow-hidden">
          <div className="space-y-4 overflow-y-auto px-6 py-4">
            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[var(--color-danger)]/40 bg-red-500/12 p-3 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <fieldset className="space-y-4 border-0 p-0 m-0">
              <legend className="sr-only">{t('commerce:checkout.addressFieldsetLegend')}</legend>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label={t('common:address.recipientNameLabel')}
                  htmlFor={recipientId}
                  required
                  helperText={t('commerce:addressExtra.recipientNameHelper')}
                  error={fieldErrors.recipientName}
                >
                  <Input
                    id={recipientId}
                    name="recipientName"
                    type="text"
                    autoComplete="name"
                    value={form.recipientName}
                    onChange={(e) => {
                      const recipientName = e.target.value;
                      setForm({ ...form, recipientName });
                      if (fieldErrors.recipientName && recipientName.trim()) {
                        setFieldErrors((prev) => ({ ...prev, recipientName: undefined }));
                      }
                    }}
                    placeholder={t('common:address.recipientNamePlaceholder')}
                    error={Boolean(fieldErrors.recipientName)}
                    required
                  />
                </FormField>

                <FormField
                  label={t('common:address.phoneLabel')}
                  htmlFor={phoneId}
                  required
                  helperText={t('commerce:addressExtra.phoneHelper')}
                  error={fieldErrors.phone}
                >
                  <Input
                    id={phoneId}
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => {
                      const phone = e.target.value;
                      setForm({ ...form, phone });
                      if (fieldErrors.phone && PHONE_REGEX.test(phone.trim())) {
                        setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                      }
                    }}
                    placeholder={t('common:address.phonePlaceholder')}
                    error={Boolean(fieldErrors.phone)}
                    className="tabular-nums"
                    required
                  />
                </FormField>
              </div>

              <AdministrativeAddressSelect
                city={form.city}
                district={form.district}
                ward={form.ward}
                ids={{ city: cityId, district: districtId, ward: wardId }}
                errors={{ city: fieldErrors.city }}
                onChange={({ city, district, ward }) => {
                  setForm({ ...form, city, district, ward });
                  if (fieldErrors.city && city.trim()) {
                    setFieldErrors((prev) => ({ ...prev, city: undefined }));
                  }
                }}
              />

              <FormField
                label={t('common:address.streetLabel')}
                htmlFor={streetId}
                required
                helperText={t('commerce:addressExtra.streetHelper')}
                error={fieldErrors.street}
              >
                <Input
                  id={streetId}
                  name="street"
                  type="text"
                  autoComplete="street-address"
                  value={form.street}
                  onChange={(e) => {
                    const street = e.target.value;
                    setForm({ ...form, street });
                    if (fieldErrors.street && street.trim()) {
                      setFieldErrors((prev) => ({ ...prev, street: undefined }));
                    }
                  }}
                  placeholder={t('common:address.streetPlaceholder')}
                  error={Boolean(fieldErrors.street)}
                  required
                />
              </FormField>

              <Checkbox
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                label={t('common:address.setDefaultCheckbox')}
              />
            </fieldset>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={requestClose}>
              {t('common:address.cancel')}
            </Button>
            <Button type="submit" loading={saving} disabled={saving}>
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <ConfirmDialog
        open={showDiscardConfirm}
        onOpenChange={setShowDiscardConfirm}
        title={t('commerce:addressExtra.unsavedChangesTitle')}
        description={t('commerce:addressExtra.unsavedChangesDesc')}
        confirmLabel={t('commerce:addressExtra.discardAction')}
        cancelLabel={t('commerce:addressExtra.keepEditingAction')}
        variant="destructive"
        onConfirm={() => {
          setShowDiscardConfirm(false);
          onClose();
        }}
      />
    </>
  );
}
