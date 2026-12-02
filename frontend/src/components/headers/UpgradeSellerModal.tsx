import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Role } from '@nexus/contracts';
import { getIntlLocale } from '../../i18n/config';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { ShoppingBag, Clock, AlertCircle, CheckCircle2, Upload } from 'lucide-react';
import {
  Badge,
  Button,
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '../ui';
import { createSellerRequest, getMySellerRequests } from '@/features/account/services/users';
import type { SellerUpgradeRequest, UserProfile } from '@/features/account/types/user.types';
import {
  getShippingDistricts,
  getShippingProvinces,
  getShippingWards,
} from '@/features/shipping/services/shipping';
import type { GhnDistrict, GhnProvince, GhnWard } from '@/features/shipping/types/shipping.types';

interface UpgradeSellerModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  onSuccess?: (message: string) => void;
}

export const UpgradeSellerModal: React.FC<UpgradeSellerModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSuccess,
}) => {
  const { t, i18n } = useTranslation('common');
  const [upgradeRequests, setUpgradeRequests] = useState<SellerUpgradeRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [isSubmittingUpgrade, setIsSubmittingUpgrade] = useState(false);
  const [upgradeError, setUpgradeError] = useState('');
  const [upgradeSuccess, setUpgradeSuccess] = useState('');

  const [storeName, setStoreName] = useState('');
  const [storeDescription, setStoreDescription] = useState('');
  const [street, setStreet] = useState('');
  const [ward, setWard] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [provinceId, setProvinceId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [wardCode, setWardCode] = useState('');
  const [provinces, setProvinces] = useState<GhnProvince[]>([]);
  const [districts, setDistricts] = useState<GhnDistrict[]>([]);
  const [wards, setWards] = useState<GhnWard[]>([]);
  const [isLoadingProvinces, setIsLoadingProvinces] = useState(false);
  const [isLoadingDistricts, setIsLoadingDistricts] = useState(false);
  const [isLoadingWards, setIsLoadingWards] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [phone, setPhone] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [identityCardNumber, setIdentityCardNumber] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setIsLoadingRequests(true);
    setUpgradeError('');
    setUpgradeSuccess('');

    if (profile?.phoneNumber) setPhone(profile.phoneNumber);
    if (profile?.email) setBusinessEmail(profile.email);

    getMySellerRequests()
      .then((res) => {
        if (active) {
          setUpgradeRequests(res.requests || []);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setUpgradeError(toUserErrorMessage(err, t('upgradeSeller.loadHistoryFailed')));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingRequests(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isOpen, profile, t]);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setIsLoadingProvinces(true);
    setLocationError('');

    getShippingProvinces()
      .then((data) => {
        if (active) setProvinces(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setLocationError(toUserErrorMessage(err, t('upgradeSeller.loadProvincesFailed')));
        }
      })
      .finally(() => {
        if (active) setIsLoadingProvinces(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, t]);

  useEffect(() => {
    if (!provinceId) {
      setDistricts([]);
      return;
    }

    let active = true;
    setIsLoadingDistricts(true);
    setLocationError('');

    getShippingDistricts(Number(provinceId))
      .then((data) => {
        if (active) setDistricts(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setLocationError(toUserErrorMessage(err, t('upgradeSeller.loadDistrictsFailed')));
        }
      })
      .finally(() => {
        if (active) setIsLoadingDistricts(false);
      });

    return () => {
      active = false;
    };
  }, [provinceId, t]);

  useEffect(() => {
    if (!districtId) {
      setWards([]);
      return;
    }

    let active = true;
    setIsLoadingWards(true);
    setLocationError('');

    getShippingWards(Number(districtId))
      .then((data) => {
        if (active) setWards(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setLocationError(toUserErrorMessage(err, t('upgradeSeller.loadWardsFailed')));
        }
      })
      .finally(() => {
        if (active) setIsLoadingWards(false);
      });

    return () => {
      active = false;
    };
  }, [districtId, t]);

  const handleSubmitUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !phone.trim()) {
      setUpgradeError(t('upgradeSeller.missingBasicInfo'));
      return;
    }
    if (!proofFile) {
      setUpgradeError(t('upgradeSeller.missingProofFile'));
      return;
    }

    if (!street.trim() || !city || !district || !ward) {
      setUpgradeError(t('upgradeSeller.missingAddress'));
      return;
    }

    setIsSubmittingUpgrade(true);
    setUpgradeError('');
    setUpgradeSuccess('');

    try {
      const formData = new FormData();
      formData.append('storeName', storeName.trim());
      formData.append('phone', phone.trim());
      formData.append('street', street.trim());
      formData.append('ward', ward);
      formData.append('district', district);
      formData.append('city', city.trim());
      if (storeDescription.trim()) formData.append('storeDescription', storeDescription.trim());
      if (businessEmail.trim()) formData.append('businessEmail', businessEmail.trim());
      if (identityCardNumber.trim()) {
        formData.append('identityCardNumber', identityCardNumber.trim());
      }
      formData.append('file', proofFile);

      const res = await createSellerRequest(formData);
      const successMsg = res.message || t('upgradeSeller.submitSuccess');
      setUpgradeSuccess(successMsg);
      if (onSuccess) onSuccess(successMsg);

      const updated = await getMySellerRequests();
      setUpgradeRequests(updated.requests || []);
      setStoreName('');
      setStoreDescription('');
      setStreet('');
      setWard('');
      setDistrict('');
      setCity('');
      setProvinceId('');
      setDistrictId('');
      setWardCode('');
      setIdentityCardNumber('');
      setProofFile(null);
    } catch (err: unknown) {
      setUpgradeError(toUserErrorMessage(err, t('upgradeSeller.submitFailed')));
    } finally {
      setIsSubmittingUpgrade(false);
    }
  };

  const handleClose = () => {
    if (!isSubmittingUpgrade) onClose();
  };

  const pendingReq = upgradeRequests.find((r) => r.status === 'PENDING');

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          handleClose();
        }
      }}
      size="lg"
      closeOnEsc={!isSubmittingUpgrade}
      closeOnOverlay={!isSubmittingUpgrade}
      showCloseButton={!isSubmittingUpgrade}
      closeLabel={t('actions.close')}
    >
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-lg font-bold">
          <ShoppingBag className="size-5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
          <span>
            {profile?.role === Role.SELLER
              ? t('upgradeSeller.titleSeller')
              : t('upgradeSeller.titleUpgrade')}
          </span>
        </DialogTitle>
      </DialogHeader>

      {isLoadingRequests ? (
        <div
          role="status"
          aria-label={t('upgradeSeller.loadingProfile')}
          className="space-y-4 overflow-y-auto px-6 py-6"
        >
          <Skeleton variant="text" lines={4} />
          <p className="text-center text-sm text-[var(--text-muted)]">
            {t('upgradeSeller.loadingProfile')}
          </p>
        </div>
      ) : pendingReq ? (
        <>
          <div className="space-y-4 overflow-y-auto px-6 py-4">
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-900 dark:text-amber-200">
              <Clock
                className="mt-0.5 size-6 shrink-0 text-[var(--color-warning)]"
                aria-hidden="true"
              />
              <div className="text-sm">
                <h4 className="mb-1 font-bold">{t('upgradeSeller.pendingTitle')}</h4>
                <p className="text-[var(--text-secondary)]">{t('upgradeSeller.pendingDesc')}</p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 text-sm">
              <div className="flex justify-between gap-4 border-b border-[var(--border-default)] pb-2">
                <span className="text-[var(--text-muted)]">{t('upgradeSeller.shopNameLabel')}</span>
                <strong className="text-right text-[var(--text-primary)]">
                  {pendingReq.storeName}
                </strong>
              </div>
              {(pendingReq.street || pendingReq.city) && (
                <div className="flex justify-between gap-4 border-b border-[var(--border-default)] pb-2">
                  <span className="shrink-0 text-[var(--text-muted)]">
                    {t('upgradeSeller.shopAddressLabel')}
                  </span>
                  <span className="min-w-0 break-words text-right font-medium text-[var(--text-primary)]">
                    {[pendingReq.street, pendingReq.ward, pendingReq.district, pendingReq.city]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-4 border-b border-[var(--border-default)] pb-2">
                <span className="text-[var(--text-muted)]">{t('upgradeSeller.phoneLabel')}</span>
                <span className="font-medium text-[var(--text-primary)] tabular-nums">
                  {pendingReq.phone}
                </span>
              </div>
              {pendingReq.businessEmail && (
                <div className="flex justify-between gap-4 border-b border-[var(--border-default)] pb-2">
                  <span className="text-[var(--text-muted)]">
                    {t('upgradeSeller.businessEmailLabel')}
                  </span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {pendingReq.businessEmail}
                  </span>
                </div>
              )}
              {pendingReq.identityCardNumber && (
                <div className="flex justify-between gap-4 border-b border-[var(--border-default)] pb-2">
                  <span className="text-[var(--text-muted)]">
                    {t('upgradeSeller.idNumberLabel')}
                  </span>
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {pendingReq.identityCardNumber}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-4 border-b border-[var(--border-default)] pb-2">
                <span className="text-[var(--text-muted)]">
                  {t('upgradeSeller.submittedAtLabel')}
                </span>
                <span className="text-[var(--text-primary)] tabular-nums">
                  {new Date(pendingReq.createdAt).toLocaleString(getIntlLocale(i18n.language))}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[var(--text-muted)]">{t('upgradeSeller.statusLabel')}</span>
                <Badge variant="warning" size="md">
                  {t('upgradeSeller.pendingBadge')}
                </Badge>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" onClick={handleClose}>
              {t('upgradeSeller.understood')}
            </Button>
          </DialogFooter>
        </>
      ) : (
        <form onSubmit={handleSubmitUpgrade} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-4 overflow-y-auto px-6 py-4">
            {upgradeRequests.length > 0 && upgradeRequests[0].status === 'REJECTED' && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <div>
                  <strong>{t('upgradeSeller.rejectedPrefix')}</strong>{' '}
                  {upgradeRequests[0].rejectionReason || t('upgradeSeller.rejectedFallback')}
                  <p className="mt-1 text-xs opacity-90">{t('upgradeSeller.rejectedHint')}</p>
                </div>
              </div>
            )}

            {upgradeSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-300"
              >
                <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                <span>{upgradeSuccess}</span>
              </div>
            )}

            {upgradeError && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"
              >
                {upgradeError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <FormField
                label={t('upgradeSeller.streetLabel')}
                htmlFor="seller-store-street"
                required
              >
                <Input
                  id="seller-store-street"
                  name="street"
                  type="text"
                  required
                  autoComplete="address-line1"
                  placeholder={t('upgradeSeller.streetPlaceholder')}
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  disabled={isSubmittingUpgrade}
                />
              </FormField>

              <FormField
                label={t('upgradeSeller.provinceLabel')}
                htmlFor="seller-store-city"
                required
              >
                <Select
                  id="seller-store-city"
                  name="city"
                  required
                  autoComplete="address-level1"
                  value={provinceId}
                  onChange={(e) => {
                    const nextProvinceId = e.target.value;
                    const selectedProvince = provinces.find(
                      (province) => String(province.provinceId) === nextProvinceId,
                    );
                    setProvinceId(nextProvinceId);
                    setCity(selectedProvince?.provinceName || '');
                    setDistrictId('');
                    setDistrict('');
                    setWardCode('');
                    setWard('');
                  }}
                  disabled={isSubmittingUpgrade || isLoadingProvinces}
                >
                  <option value="" disabled>
                    {t('upgradeSeller.selectProvince')}
                  </option>
                  {provinces.map((province) => (
                    <option key={province.provinceId} value={province.provinceId}>
                      {province.provinceName}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label={t('upgradeSeller.districtLabel')}
                htmlFor="seller-store-district"
                required
              >
                <Select
                  id="seller-store-district"
                  name="district"
                  required
                  value={districtId}
                  onChange={(e) => {
                    const nextDistrictId = e.target.value;
                    const selectedDistrict = districts.find(
                      (item) => String(item.districtId) === nextDistrictId,
                    );
                    setDistrictId(nextDistrictId);
                    setDistrict(selectedDistrict?.districtName || '');
                    setWardCode('');
                    setWard('');
                  }}
                  disabled={!provinceId || isSubmittingUpgrade || isLoadingDistricts}
                >
                  <option value="">
                    {isLoadingDistricts && provinceId
                      ? t('upgradeSeller.loadingGhn')
                      : t('upgradeSeller.selectDistrict')}
                  </option>
                  {districts.map((item) => (
                    <option key={item.districtId} value={item.districtId}>
                      {item.districtName}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={t('upgradeSeller.wardLabel')} htmlFor="seller-store-ward" required>
                <Select
                  id="seller-store-ward"
                  name="ward"
                  required
                  value={wardCode}
                  onChange={(e) => {
                    const nextWardCode = e.target.value;
                    const selectedWard = wards.find((item) => item.wardCode === nextWardCode);
                    setWardCode(nextWardCode);
                    setWard(selectedWard?.wardName || '');
                  }}
                  disabled={!districtId || isSubmittingUpgrade || isLoadingWards}
                >
                  <option value="">
                    {isLoadingWards && districtId
                      ? t('upgradeSeller.loadingGhn')
                      : t('upgradeSeller.selectWard')}
                  </option>
                  {wards.map((item) => (
                    <option key={item.wardCode} value={item.wardCode}>
                      {item.wardName}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            {locationError && (
              <div
                role="alert"
                className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
              >
                {t('upgradeSeller.ghnLoadError', { error: locationError })}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <FormField
                label={t('upgradeSeller.storeNameLabel')}
                htmlFor="seller-store-name"
                required
              >
                <Input
                  id="seller-store-name"
                  name="storeName"
                  type="text"
                  required
                  placeholder={t('upgradeSeller.storeNamePlaceholder')}
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  disabled={isSubmittingUpgrade}
                />
              </FormField>

              <FormField
                label={t('upgradeSeller.contactPhoneLabel')}
                htmlFor="seller-contact-phone"
                required
              >
                <Input
                  id="seller-contact-phone"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder={t('upgradeSeller.phonePlaceholder')}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={isSubmittingUpgrade}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <FormField
                label={t('upgradeSeller.businessEmailFieldLabel')}
                htmlFor="seller-business-email"
              >
                <Input
                  id="seller-business-email"
                  name="businessEmail"
                  type="email"
                  autoComplete="email"
                  placeholder={t('upgradeSeller.businessEmailPlaceholder')}
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  disabled={isSubmittingUpgrade}
                />
              </FormField>

              <FormField
                label={t('upgradeSeller.identityCardLabel')}
                htmlFor="seller-identity-card"
              >
                <Input
                  id="seller-identity-card"
                  name="identityCardNumber"
                  type="text"
                  placeholder={t('upgradeSeller.identityCardPlaceholder')}
                  value={identityCardNumber}
                  onChange={(e) => setIdentityCardNumber(e.target.value)}
                  disabled={isSubmittingUpgrade}
                />
              </FormField>
            </div>

            <FormField
              label={t('upgradeSeller.descriptionLabel')}
              htmlFor="seller-store-description"
            >
              <Textarea
                id="seller-store-description"
                name="storeDescription"
                rows={2}
                placeholder={t('upgradeSeller.descriptionPlaceholder')}
                value={storeDescription}
                onChange={(e) => setStoreDescription(e.target.value)}
                disabled={isSubmittingUpgrade}
              />
            </FormField>

            <FormField
              label={t('upgradeSeller.proofFileLabel')}
              htmlFor="seller-proof-file"
              helperText={t('upgradeSeller.legalNote')}
              required
            >
              {(controlProps) => (
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor={controlProps.id}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--color-primary)]"
                  >
                    <Upload
                      className="size-4 shrink-0 text-[var(--color-primary)]"
                      aria-hidden="true"
                    />
                    <span>
                      {proofFile ? proofFile.name : t('upgradeSeller.proofFilePlaceholder')}
                    </span>
                    <input
                      {...controlProps}
                      name="proofFile"
                      type="file"
                      accept="image/*,.pdf,.doc,.docx"
                      className="sr-only"
                      onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                      disabled={isSubmittingUpgrade}
                    />
                  </label>
                  {proofFile && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-[var(--color-danger)]"
                      onClick={() => setProofFile(null)}
                      disabled={isSubmittingUpgrade}
                    >
                      {t('upgradeSeller.removeFile')}
                    </Button>
                  )}
                </div>
              )}
            </FormField>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmittingUpgrade}
            >
              {t('upgradeSeller.cancel')}
            </Button>
            <Button type="submit" loading={isSubmittingUpgrade}>
              {isSubmittingUpgrade ? t('upgradeSeller.submitting') : t('upgradeSeller.submit')}
            </Button>
          </DialogFooter>
        </form>
      )}
    </Dialog>
  );
};

export default UpgradeSellerModal;
