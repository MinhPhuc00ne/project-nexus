import React, { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check } from 'lucide-react';
import { Button, FormField, Input } from '@/components/ui';
import type { ShippingAddressInput } from '@/features/orders/services/orders';
import AdministrativeAddressSelect from '../address/AdministrativeAddressSelect';

interface CheckoutAddressFieldErrors {
  recipientName?: string;
  phone?: string;
  city?: string;
  street?: string;
}

interface CheckoutAddressFormProps {
  formState: ShippingAddressInput;
  setFormState: React.Dispatch<React.SetStateAction<ShippingAddressInput>>;
  addressesCount: number;
  saving?: boolean;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
}

const PHONE_REGEX = /^\+?\d{9,15}$/;

export const CheckoutAddressForm: React.FC<CheckoutAddressFormProps> = ({
  formState,
  setFormState,
  addressesCount,
  saving = false,
  onSubmit,
  onCancel,
}) => {
  const { t } = useTranslation('commerce');
  const formId = useId();
  const recipientId = `${formId}-recipient`;
  const phoneId = `${formId}-phone`;
  const cityId = `${formId}-city`;
  const districtId = `${formId}-district`;
  const wardId = `${formId}-ward`;
  const streetId = `${formId}-street`;

  const [fieldErrors, setFieldErrors] = useState<CheckoutAddressFieldErrors>({});

  const focusFirstError = (errors: CheckoutAddressFieldErrors) => {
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

    const nextErrors: CheckoutAddressFieldErrors = {};
    if (!formState.recipientName.trim()) {
      nextErrors.recipientName = t('checkout.missingRecipientError');
    }
    if (!formState.phone.trim() || !PHONE_REGEX.test(formState.phone.trim())) {
      nextErrors.phone = t('checkout.invalidPhoneError');
    }
    if (!formState.city.trim()) {
      nextErrors.city = t('checkout.missingCityError');
    }
    if (!formState.street.trim()) {
      nextErrors.street = t('checkout.missingStreetError');
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }

    setFieldErrors({});
    onSubmit(e);
  };

  return (
    <form noValidate onSubmit={handleFormSubmit} className="space-y-4">
      {addressesCount === 0 ? (
        <p className="rounded-xl border border-amber-500/35 bg-amber-500/12 p-3 text-xs text-amber-800 dark:text-amber-300">
          {t('checkout.emptyAddressBook')}
        </p>
      ) : (
        <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
          <Button type="button" variant="link" size="sm" onClick={onCancel} className="h-auto px-0">
            <ArrowLeft size={13} aria-hidden="true" />
            <span>{t('checkout.backToAddressBook')}</span>
          </Button>
        </div>
      )}

      <fieldset className="m-0 space-y-4 border-0 p-0">
        <legend className="sr-only">{t('checkout.addressFieldsetLegend')}</legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label={t('checkout.recipientNameLabel')}
            htmlFor={recipientId}
            required
            helperText={t('checkout.recipientNameHelper')}
            error={fieldErrors.recipientName}
          >
            <Input
              id={recipientId}
              name="recipientName"
              type="text"
              autoComplete="name"
              required
              value={formState.recipientName}
              onChange={(e) => {
                const recipientName = e.target.value;
                setFormState((prev) => ({ ...prev, recipientName }));
                if (fieldErrors.recipientName && recipientName.trim()) {
                  setFieldErrors((prev) => ({ ...prev, recipientName: undefined }));
                }
              }}
              placeholder={t('checkout.recipientNamePlaceholder')}
              error={Boolean(fieldErrors.recipientName)}
            />
          </FormField>

          <FormField
            label={t('checkout.phoneLabel')}
            htmlFor={phoneId}
            required
            helperText={t('checkout.phoneHelper')}
            error={fieldErrors.phone}
          >
            <Input
              id={phoneId}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={formState.phone}
              onChange={(e) => {
                const phone = e.target.value;
                setFormState((prev) => ({ ...prev, phone }));
                if (fieldErrors.phone && PHONE_REGEX.test(phone.trim())) {
                  setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                }
              }}
              placeholder={t('checkout.phonePlaceholder')}
              error={Boolean(fieldErrors.phone)}
              className="tabular-nums"
            />
          </FormField>
        </div>

        <AdministrativeAddressSelect
          city={formState.city}
          district={formState.district}
          ward={formState.ward}
          size="sm"
          ids={{ city: cityId, district: districtId, ward: wardId }}
          errors={{ city: fieldErrors.city }}
          onChange={({ city, district, ward }) => {
            setFormState((prev) => ({ ...prev, city, district, ward }));
            if (fieldErrors.city && city.trim()) {
              setFieldErrors((prev) => ({ ...prev, city: undefined }));
            }
          }}
        />

        <FormField
          label={t('checkout.streetLabel')}
          htmlFor={streetId}
          required
          helperText={t('checkout.streetHelper')}
          error={fieldErrors.street}
        >
          <Input
            id={streetId}
            name="street"
            type="text"
            autoComplete="street-address"
            required
            value={formState.street}
            onChange={(e) => {
              const street = e.target.value;
              setFormState((prev) => ({ ...prev, street }));
              if (fieldErrors.street && street.trim()) {
                setFieldErrors((prev) => ({ ...prev, street: undefined }));
              }
            }}
            placeholder={t('checkout.streetPlaceholder')}
            error={Boolean(fieldErrors.street)}
          />
        </FormField>
      </fieldset>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
        {addressesCount > 0 && (
          <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onCancel}>
            {t('checkout.cancelAction')}
          </Button>
        )}
        <Button type="submit" size="sm" loading={saving} disabled={saving}>
          {!saving && <Check size={14} aria-hidden="true" />}
          <span>{t('checkout.saveAndUseAddress')}</span>
        </Button>
      </div>
    </form>
  );
};

export default CheckoutAddressForm;
