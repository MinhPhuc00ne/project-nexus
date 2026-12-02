import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload } from 'lucide-react';
import { bannerLink, type BannerInput } from '@/features/catalog/services/banners';
import { uploadBannerImage } from '@/features/catalog/services/banners.service';
import { Button } from '../shared/AdminUI';
import Popup from '../../Popup';
import SafeImage from '../../common/SafeImage';
import { Checkbox } from '../../ui/checkbox';
import { Input } from '../../ui/input';
import { minEndDateTime } from '../../../utils/date-time';
import { toUserErrorMessage } from '../../../lib/apiErrors';

const localDate = (value: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

interface BannerFormProps {
  id?: string;
  value: BannerInput;
  saving: boolean;
  formError: string;
  onUpdate: (patch: Partial<BannerInput>) => void;
  submit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onCancel: () => void;
}

export default function BannerForm({
  id,
  value,
  saving,
  formError,
  onUpdate,
  submit,
  onCancel,
}: BannerFormProps) {
  const { t } = useTranslation('admin');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [fileName, setFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const update = (patch: Partial<BannerInput>) => {
    onUpdate(patch);
    if ('imageUrl' in patch) setPreviewFailed(false);
  };

  async function selectImage(file: File) {
    setUploading(true);
    setUploadError('');
    try {
      const imageUrl = await uploadBannerImage(file);
      update({ imageUrl });
      setFileName(file.name);
    } catch (error) {
      setUploadError(toUserErrorMessage(error, t('banners.form.uploadErr')));
    } finally {
      setUploading(false);
    }
  }

  function getUploadLabel() {
    if (uploading) {
      return t('banners.form.uploading');
    }
    if (value.imageUrl) {
      return t('banners.form.changeImage');
    }
    return t('banners.form.uploadImage');
  }

  function getSubmitLabel() {
    if (uploading) {
      return t('banners.form.uploading');
    }
    if (saving) {
      return t('banners.form.saving');
    }
    return t('banners.form.saveBtn');
  }
  return (
    <Popup
      isOpen
      title={id ? t('management.editBanner') : t('management.addBanner')}
      size="xl"
      onClose={() => {
        if (!saving && !uploading) onCancel();
      }}
      closeOnOverlay={!saving && !uploading}
      closeOnEsc={!saving && !uploading}
      showCloseButton={!saving && !uploading}
    >
      <p className="mb-5 text-xs text-[var(--text-muted)]">{t('management.bannerImageHint')}</p>
      <form
        onSubmit={(event) => {
          if (uploading || uploadError || !value.imageUrl) {
            event.preventDefault();
            return;
          }
          void submit(event);
        }}
      >
        <fieldset disabled={saving || uploading} className="grid min-w-0 gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <label className="block space-y-2 text-xs font-semibold text-[var(--text-primary)]">
              {t('banners.form.titleLabel')}
              <Input
                required
                minLength={2}
                maxLength={150}
                value={value.title}
                onChange={(event) => update({ title: event.target.value })}
              />
            </label>
            <label className="block space-y-2 text-xs font-semibold text-[var(--text-primary)]">
              {t('banners.form.targetUrlLabel')}
              <Input
                type="url"
                pattern="https?://.+"
                placeholder="https://..."
                value={value.targetUrl ?? ''}
                onChange={(event) => update({ targetUrl: event.target.value || null })}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-2 text-xs font-semibold text-[var(--text-primary)]">
                {t('banners.form.startsAtLabel')}
                <Input
                  type="datetime-local"
                  value={localDate(value.startsAt)}
                  className="tabular-nums"
                  onChange={(event) => {
                    const startsAt = event.target.value
                      ? new Date(event.target.value).toISOString()
                      : null;
                    update({
                      startsAt,
                      ...(startsAt &&
                      value.endsAt &&
                      Date.parse(value.endsAt) <= Date.parse(startsAt)
                        ? { endsAt: null }
                        : {}),
                    });
                  }}
                />
              </label>
              <label className="block space-y-2 text-xs font-semibold text-[var(--text-primary)]">
                {t('banners.form.endsAtLabel')}
                <Input
                  type="datetime-local"
                  value={localDate(value.endsAt)}
                  min={minEndDateTime(value.startsAt)}
                  className="tabular-nums"
                  onChange={(event) =>
                    update({
                      endsAt: event.target.value
                        ? new Date(event.target.value).toISOString()
                        : null,
                    })
                  }
                />
              </label>
            </div>
            <p className="text-xs text-[var(--text-muted)]">{t('banners.form.scheduleHint')}</p>
            <label className="block space-y-2 text-xs font-semibold text-[var(--text-primary)]">
              {t('banners.form.priorityLabel')}
              <Input
                required
                type="number"
                min={1}
                max={1000}
                step={1}
                value={value.priority}
                className="tabular-nums"
                onChange={(event) => update({ priority: event.target.valueAsNumber })}
              />
            </label>
            <Checkbox
              checked={value.isActive}
              onChange={(event) => update({ isActive: event.target.checked })}
              label={t('banners.form.activeLabel')}
            />
          </div>
          <div className="min-w-0">
            <p className="mb-3 text-xs font-semibold text-[var(--text-primary)]">
              {t('banners.form.imageSectionTitle')}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              aria-label={t('banners.form.chooseImageAria')}
              className="hidden"
              accept=".jpg,.jpeg,.png,.webp,.gif,.svg"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void selectImage(file);
              }}
            />
            <div className="flex aspect-[3/1] w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]">
              {bannerLink(value.imageUrl) && !previewFailed ? (
                <SafeImage
                  src={value.imageUrl}
                  alt={value.title || t('banners.form.imageAltFallback')}
                  className="h-full w-full object-contain"
                  onError={() => setPreviewFailed(true)}
                />
              ) : (
                <p className="text-xs text-[var(--text-muted)]">{t('banners.form.noImage')}</p>
              )}
            </div>
            <div className="mt-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                disabled={saving || uploading}
              >
                <Upload size={18} />
                {getUploadLabel()}
              </Button>
            </div>
            <p className="mt-3 text-xs text-[var(--text-muted)]">{t('banners.form.imageHint')}</p>
            {uploading && (
              <p role="status" className="mt-2 text-sm text-[var(--text-muted)]">
                {t('banners.form.uploading')}
              </p>
            )}
            {fileName && !uploading && (
              <p className="mt-2 break-words text-xs text-[var(--text-muted)]">
                {t('banners.form.uploadedFile', { name: fileName })}
              </p>
            )}
            {previewFailed && (
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                {t('banners.form.previewErr')}
              </p>
            )}
            {uploadError && (
              <p role="alert" className="mt-2 text-sm text-rose-600 dark:text-rose-400">
                {uploadError}
              </p>
            )}
          </div>
          {formError && (
            <p role="alert" className="text-sm text-rose-600 dark:text-rose-400 lg:col-span-2">
              {formError}
            </p>
          )}
          <div className="flex gap-2 lg:col-span-2">
            <Button type="submit" disabled={uploading || !!uploadError || !value.imageUrl}>
              {getSubmitLabel()}
            </Button>
            <Button type="button" variant="secondary" onClick={onCancel}>
              {t('banners.form.cancel')}
            </Button>
          </div>
        </fieldset>
      </form>
    </Popup>
  );
}
