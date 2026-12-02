import { useId, useState, type ChangeEvent } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { validateReviewMediaFiles } from '@/features/reviews/services/reviews.service';

interface ReviewMediaPickerProps {
  files: File[];
  onChange: (nextFiles: File[]) => void;
  disabled?: boolean;
}

/**
 * Reusable image and video attachment picker for Buyer review and reply forms.
 */
export default function ReviewMediaPicker({
  files,
  onChange,
  disabled = false,
}: ReviewMediaPickerProps) {
  const { t } = useTranslation('guest');
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);

  const handlePick = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (picked.length === 0) return;

    const merged = [...files, ...picked];
    const code = validateReviewMediaFiles(merged);
    if (code) {
      setError(t(`product.reviewMediaErrors.${code}`));
      return;
    }

    setError(null);
    onChange(merged);
  };

  const handleRemove = (index: number) => {
    setError(null);
    onChange(files.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor={inputId}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--color-primary)]/50 hover:text-[var(--color-primary)] sm:min-h-9 ${
            disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
          }`}
        >
          <ImagePlus className="size-3.5" aria-hidden="true" />
          <span>{t('product.attachReviewMedia')}</span>
        </label>
        <input
          id={inputId}
          type="file"
          multiple
          disabled={disabled}
          accept="image/png,image/jpeg,image/webp,video/mp4,video/quicktime,.mp4,.mov"
          onChange={handlePick}
          className="sr-only"
        />
        <span className="text-[11px] text-[var(--text-muted)]">{t('product.reviewMediaHint')}</span>
      </div>

      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {files.map((file, index) => (
            <span
              key={`${file.name}-${file.size}-${index}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
            >
              <span className="max-w-[160px] truncate">{file.name}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={t('product.removeReviewFile', { name: file.name })}
                onClick={() => handleRemove(index)}
                className="inline-flex min-h-8 min-w-8 items-center justify-center rounded text-[var(--text-muted)] transition hover:text-[var(--color-danger)] sm:min-h-5 sm:min-w-5"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="text-[11px] text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
