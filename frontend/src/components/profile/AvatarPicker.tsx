import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload as UploadOutlined, User as UserOutlined } from 'lucide-react';
import { Button } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { validateAvatarFile } from '@/features/account/services/profile';
import { toUserErrorMessage } from '../../lib/apiErrors';

interface AvatarPickerProps {
  savedUrl: string;
  file: File | null;
  onChange: (file: File | null) => void;
}

export default function AvatarPicker({ savedUrl, file, onChange }: AvatarPickerProps) {
  const { t } = useTranslation('common');
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const image = file && preview?.file === file ? preview.url : savedUrl;

  return (
    <div className="space-y-2.5 sm:col-span-2">
      <p className="text-xs font-semibold text-[var(--text-primary)]">
        {t('profileEditor.avatarPicker.title')}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        {image ? (
          <SafeImage
            src={image}
            fallbackSrc={DEFAULT_IMAGE_FALLBACK}
            alt={t('profileEditor.avatarPicker.selectedAlt')}
            aspectRatio="square"
            containerClassName="size-16 shrink-0 rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10"
            className="object-cover"
          />
        ) : (
          <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 text-2xl text-[var(--color-primary)]">
            <UserOutlined aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 space-y-1.5">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-3.5 py-2 text-xs font-semibold text-[var(--color-primary)] transition hover:bg-[var(--color-primary)]/15 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--color-primary)] sm:min-h-9">
            <UploadOutlined size={14} aria-hidden="true" />
            <span>{t('profileEditor.avatarPicker.chooseFromDevice')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={t('profileEditor.avatarPicker.ariaLabel')}
              className="sr-only"
              onChange={(event) => {
                const selected = event.target.files?.[0];
                event.target.value = '';
                if (!selected) return;
                try {
                  validateAvatarFile(selected);
                  setError('');
                  onChange(selected);
                } catch (cause) {
                  setError(toUserErrorMessage(cause, t('profileEditor.avatarPicker.invalidImage')));
                }
              }}
            />
          </label>
          <p className="text-[11px] text-[var(--text-muted)]">
            {t('profileEditor.avatarPicker.formatHint')}
          </p>
          {file && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="break-all text-[var(--text-secondary)]">{file.name}</span>
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => {
                  setError('');
                  onChange(null);
                }}
                className="h-auto px-0 py-0 text-xs font-semibold"
              >
                {t('profileEditor.avatarPicker.removeSelected')}
              </Button>
            </div>
          )}
        </div>
      </div>
      <p className="text-[11px] text-[var(--text-muted)]">
        {t('profileEditor.avatarPicker.uploadHint')}
      </p>
      {error && (
        <p role="alert" className="text-xs text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
