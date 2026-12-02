import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { Save as SaveOutlined } from 'lucide-react';
import {
  MapPin as EnvironmentOutlined,
  Upload as UploadOutlined,
  Store as ShopOutlined,
  Trash2 as DeleteOutlined,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SellerShopProfile } from '@/features/catalog/types/shop.types';
import { VIETNAM_PROVINCES } from '../../constants/vietnamProvinces';
import { updateSellerShopProfile, uploadShopAvatarFile } from '@/features/catalog/services/shops';
import { useToast } from '../ToastNotification';
import { UserFacingError } from '../../lib/apiErrors';
import { SellerButton } from './SellerUI';
import useSellerAction from './useSellerAction';
import { sellerInputClass, sellerLabelClass } from './SellerResourceState';
import { shopFormFromProfile, shopFormPayload } from './sellerShopForm';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';

export default function SellerShopEditor({
  profile,
  section,
  onSaved,
}: {
  profile: SellerShopProfile;
  section: 'store' | 'shipping';
  onSaved: () => void;
}): ReactElement {
  const { t } = useTranslation('seller');
  const initial = shopFormFromProfile(profile);
  const [form, setForm] = useState(initial);
  const initialShopAvatar = profile.shopAvatarUrl ?? '';
  const [shopAvatarUrl, setShopAvatarUrl] = useState<string>(initialShopAvatar);
  const [shopAvatarFile, setShopAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const action = useSellerAction();
  const toast = useToast();

  useEffect(() => {
    if (!shopAvatarFile) {
      setAvatarPreview('');
      return;
    }
    const objectUrl = URL.createObjectURL(shopAvatarFile);
    setAvatarPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [shopAvatarFile]);

  const setField = (key: keyof typeof form, value: string): void =>
    setForm((current) => ({ ...current, [key]: value }));

  const displayedShopAvatar = avatarPreview || shopAvatarUrl;

  function submit(event: FormEvent): void {
    event.preventDefault();
    void action.run(
      async () => {
        if (profile.isShopSuspended) throw new UserFacingError(t('settings.editor.suspendedErr'));

        let finalShopAvatar: string | null = shopAvatarUrl || null;

        if (section === 'store') {
          if (shopAvatarFile) {
            finalShopAvatar = await uploadShopAvatarFile(shopAvatarFile);
            setShopAvatarUrl(finalShopAvatar);
            setShopAvatarFile(null);
          }
        }

        const payload = shopFormPayload(form, initial, section);
        return updateSellerShopProfile({
          ...payload,
          ...(section === 'store' ? { shopAvatarUrl: finalShopAvatar } : {}),
        });
      },
      (result) => {
        toast.success(result.message);
        onSaved();
      },
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {profile.isShopSuspended && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {t('settings.editor.suspendedBanner')}
          {profile.suspensionReason
            ? ` ${t('settings.editor.suspendedReason', { reason: profile.suspensionReason })}`
            : ''}
        </p>
      )}
      <fieldset
        disabled={action.pending || profile.isShopSuspended}
        className="space-y-5 disabled:opacity-60"
      >
        {section === 'store' ? (
          <>
            {/* Shop Avatar is kept separate from personal Seller Avatar */}
            <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    {t('settings.editor.logoTitle')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {t('settings.editor.logoDesc')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-2xl text-[var(--color-primary)] shadow-xs">
                  {displayedShopAvatar ? (
                    <SafeImage
                      src={displayedShopAvatar}
                      fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                      alt={form.storeName || t('settings.editor.logoAlt')}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ShopOutlined />
                  )}
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md bg-[var(--color-primary)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--color-primary-hover)] sm:min-h-9">
                      <UploadOutlined /> {t('settings.editor.uploadLogo')}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          const selected = e.target.files?.[0];
                          e.target.value = '';
                          if (selected) setShopAvatarFile(selected);
                        }}
                      />
                    </label>
                    {(displayedShopAvatar || shopAvatarFile) && (
                      <button
                        type="button"
                        onClick={() => {
                          setShopAvatarFile(null);
                          setShopAvatarUrl('');
                        }}
                        className="inline-flex min-h-11 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] sm:min-h-9"
                      >
                        <DeleteOutlined /> {t('settings.editor.removeLogo')}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {t('settings.editor.logoFormat')}
                  </p>
                </div>
              </div>
            </div>

            <label className={sellerLabelClass}>
              {t('settings.editor.storeName')}
              <input
                className={sellerInputClass}
                required
                maxLength={160}
                value={form.storeName}
                onChange={(e) => setField('storeName', e.target.value)}
              />
            </label>
            <label className={sellerLabelClass}>
              {t('settings.editor.storeDesc')}
              <textarea
                className={sellerInputClass}
                rows={5}
                maxLength={3000}
                value={form.storeDescription}
                onChange={(e) => setField('storeDescription', e.target.value)}
                placeholder={t('settings.editor.storeDescPlaceholder')}
              />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className={sellerLabelClass}>
                {t('settings.editor.phone')}
                <input
                  className={sellerInputClass}
                  required
                  type="tel"
                  maxLength={20}
                  value={form.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                />
              </label>
              <label className={sellerLabelClass}>
                {t('settings.editor.businessEmail')}
                <input
                  className={sellerInputClass}
                  type="email"
                  maxLength={254}
                  value={form.businessEmail}
                  onChange={(e) => setField('businessEmail', e.target.value)}
                />
              </label>
            </div>
            <p className="rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-xs leading-6 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
              {t('settings.editor.brandHint')}
            </p>
          </>
        ) : (
          <>
            <label className={sellerLabelClass}>
              {t('settings.editor.street')}
              <input
                className={sellerInputClass}
                required
                maxLength={300}
                value={form.street}
                onChange={(e) => setField('street', e.target.value)}
                placeholder={t('settings.editor.streetPlaceholder')}
              />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className={sellerLabelClass}>
                {t('settings.editor.ward')}
                <input
                  className={sellerInputClass}
                  maxLength={150}
                  value={form.ward}
                  onChange={(e) => setField('ward', e.target.value)}
                />
              </label>
              <label className={sellerLabelClass}>
                {t('settings.editor.district')}
                <input
                  className={sellerInputClass}
                  maxLength={150}
                  value={form.district}
                  onChange={(e) => setField('district', e.target.value)}
                />
              </label>
            </div>
            <label className={sellerLabelClass}>
              {t('settings.editor.city')}
              <select
                className={sellerInputClass}
                required
                value={form.city}
                onChange={(e) => setField('city', e.target.value)}
              >
                <option value="">{t('settings.editor.selectCity')}</option>
                {form.city && !VIETNAM_PROVINCES.includes(form.city) && (
                  <option value={form.city}>
                    {t('settings.editor.savedSuffix', { city: form.city })}
                  </option>
                )}
                {VIETNAM_PROVINCES.map((city) => (
                  <option value={city} key={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>
            <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/60 dark:bg-blue-950/35">
              <p className="mb-4 flex items-center gap-2 text-xs font-medium text-[var(--color-primary)]">
                <EnvironmentOutlined /> {t('settings.editor.coordsTitle')}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={sellerLabelClass}>
                  {t('settings.editor.latitude')}
                  <input
                    className={sellerInputClass}
                    type="number"
                    step="any"
                    min={-90}
                    max={90}
                    value={form.latitude}
                    onChange={(e) => setField('latitude', e.target.value)}
                    placeholder={t('settings.editor.latPlaceholder')}
                  />
                </label>
                <label className={sellerLabelClass}>
                  {t('settings.editor.longitude')}
                  <input
                    className={sellerInputClass}
                    type="number"
                    step="any"
                    min={-180}
                    max={180}
                    value={form.longitude}
                    onChange={(e) => setField('longitude', e.target.value)}
                    placeholder={t('settings.editor.lonPlaceholder')}
                  />
                </label>
              </div>
              <p className="mt-3 text-xs leading-6 text-[var(--text-muted)]">
                {t('settings.editor.coordsHint')}
              </p>
            </div>
          </>
        )}
      </fieldset>
      {action.error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {action.error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--border-default)] pt-4">
        <SellerButton
          secondary
          disabled={action.pending}
          onClick={() => {
            setForm(initial);
            setShopAvatarFile(null);
            setShopAvatarUrl(initialShopAvatar);
          }}
        >
          {t('settings.editor.cancelChanges')}
        </SellerButton>
        <SellerButton type="submit" disabled={action.pending || profile.isShopSuspended}>
          <SaveOutlined />{' '}
          {action.pending ? t('settings.editor.saving') : t('settings.editor.saveChanges')}
        </SellerButton>
      </div>
    </form>
  );
}
