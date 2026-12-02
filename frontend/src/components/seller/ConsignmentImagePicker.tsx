import { useEffect, useState, type ChangeEvent, type ReactElement } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';

/**
 * Configuration for an image picker used by an auction consignment form.
 */
export interface ConsignmentImagePickerProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  onError: (message: string) => void;
  label: string;
  previewLabel: string;
  previewDescription: string;
}

/**
 * Renders a bounded image upload control with previews and removal actions.
 *
 * @param props - Image collection, update callbacks, and localized labels.
 * @returns Image selection input and its current previews.
 */
export default function ConsignmentImagePicker({
  files,
  onFilesChange,
  onError,
  label,
  previewLabel,
  previewDescription,
}: ConsignmentImagePickerProps): ReactElement {
  const { t } = useTranslation('seller');
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const selectFiles = (event: ChangeEvent<HTMLInputElement>): void => {
    const selected = Array.from(event.target.files ?? []);
    if (!selected.length) return;
    if (selected.some((file) => !file.type.startsWith('image/'))) {
      onError(t('auctions.consignment.pickerOnlyImagesErr'));
      event.target.value = '';
      return;
    }
    const merged = [...files, ...selected];
    if (merged.length > 5) {
      onError(t('auctions.consignment.pickerMax5Err'));
      event.target.value = '';
      return;
    }
    onFilesChange(merged);
    event.target.value = '';
  };

  return (
    <>
      <label className="flex min-h-28 cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-[var(--color-primary)]/40 bg-blue-50/60 px-5 py-7 text-center text-sm text-[var(--text-secondary)] transition-colors hover:bg-blue-50 dark:bg-blue-950/30 dark:hover:bg-blue-950/45">
        <ImagePlus className="text-[var(--color-primary)]" size={28} aria-hidden="true" />
        <span className="font-medium text-[var(--color-primary)]">{label}</span>
        <span className="text-xs text-[var(--text-muted)]">
          {t('auctions.consignment.pickerHint')}
        </span>
        <input className="sr-only" type="file" accept="image/*" multiple onChange={selectFiles} />
      </label>
      {previews.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
            {t('auctions.consignment.pickerSelectedCount', {
              count: previews.length,
              label: previewLabel,
              desc: previewDescription,
            })}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {previews.map((url, index) => (
              <div
                key={url}
                className="group relative aspect-square overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-xs"
              >
                <SafeImage
                  src={url}
                  fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                  alt={`${previewLabel} ${index + 1}`}
                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                />
                {previewDescription && index === 0 && (
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-[var(--color-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                    {t('auctions.consignment.pickerMainBadge')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onFilesChange(files.filter((_, fileIndex) => fileIndex !== index))}
                  aria-label={t('auctions.consignment.pickerRemoveAria', {
                    label: previewLabel.toLocaleLowerCase(),
                    index: index + 1,
                  })}
                  title={t('auctions.consignment.pickerRemoveTitle')}
                  className="absolute right-1.5 top-1.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-slate-900/75 p-1 text-white shadow-xs transition-colors hover:bg-red-600"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
