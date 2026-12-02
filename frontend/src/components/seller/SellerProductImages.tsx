import { useEffect, useState } from 'react';
import { X as CloseOutlined } from 'lucide-react';
import { Image as PictureOutlined, Upload as UploadOutlined } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toUserErrorMessage, UserFacingError } from '../../lib/apiErrors';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import {
  PRODUCT_IMAGE_LIMIT,
  validateProductImages,
} from '@/features/catalog/services/sellerProducts';

export default function SellerProductImages({
  files,
  onChange,
  existingImages = [],
  onExistingImagesChange,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  existingImages?: string[];
  onExistingImagesChange?: (images: string[]) => void;
}) {
  const { t } = useTranslation('seller');
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  function select(selected: FileList | null): void {
    if (!selected) return;
    const next = [...files, ...Array.from(selected)];
    try {
      if (next.length + existingImages.length > PRODUCT_IMAGE_LIMIT)
        throw new UserFacingError(t('productForm.images.maxImagesErr'));
      validateProductImages(next);
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('productForm.images.invalidErr')));
      return;
    }
    setError('');
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed border-[var(--color-primary)]/40 bg-blue-50/40 p-7 text-center transition-colors hover:bg-blue-50 dark:bg-blue-950/30 dark:hover:bg-blue-950/45">
        <UploadOutlined className="text-3xl text-[var(--color-primary)]" />
        <span className="text-sm font-semibold text-[var(--text-primary)]">
          {t('productForm.images.chooseLabel')}
        </span>
        <span className="text-xs leading-6 text-[var(--text-muted)]">
          {t('productForm.images.hint', { limit: PRODUCT_IMAGE_LIMIT })}
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(event) => {
            select(event.target.files);
            event.target.value = '';
          }}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {existingImages.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {existingImages.map((url, index) => (
            <li
              key={`${index}-${url}`}
              className="relative rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2"
            >
              <SafeImage
                src={url}
                fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                alt={t('productForm.images.savedAlt', { index: index + 1 })}
                className="aspect-square w-full rounded-lg object-contain"
              />
              <button
                type="button"
                aria-label={t('productForm.images.removeSavedAria', { index: index + 1 })}
                onClick={() => {
                  setError('');
                  onExistingImagesChange?.(
                    existingImages.filter((_, position) => position !== index),
                  );
                }}
                className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-sm hover:text-red-600"
              >
                <CloseOutlined size={14} />
              </button>
              <p className="mt-2 text-[10px] text-[var(--text-muted)]">
                {index === 0
                  ? t('productForm.images.coverLabel')
                  : t('productForm.images.savedLabel')}
              </p>
            </li>
          ))}
        </ul>
      )}
      {previews.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {previews.map((url, index) => (
            <li
              key={url}
              className="relative rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2"
            >
              <SafeImage
                src={url}
                fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                alt={t('productForm.images.newAlt', { index: index + 1 })}
                className="aspect-square w-full rounded-lg object-contain"
              />
              <button
                type="button"
                aria-label={t('productForm.images.removeNewAria', { index: index + 1 })}
                onClick={() => {
                  setError('');
                  onChange(files.filter((_, itemIndex) => itemIndex !== index));
                }}
                className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-sm hover:text-red-600"
              >
                <CloseOutlined size={14} />
              </button>
              <p className="mt-2 truncate text-[10px] text-[var(--text-muted)]">
                {index === 0 ? t('productForm.images.coverPrefix') : ''}
                {files[index]?.name}
              </p>
            </li>
          ))}
        </ul>
      ) : !existingImages.length ? (
        <p className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <PictureOutlined />
          {t('productForm.images.noneSelected')}
        </p>
      ) : null}
      <p className="text-xs leading-6 text-[var(--text-muted)]">
        {t('productForm.images.footerHint')}
      </p>
    </div>
  );
}
