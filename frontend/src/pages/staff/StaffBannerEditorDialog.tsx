import type { Dispatch, FormEvent, RefObject, SetStateAction } from 'react';
import type { JSX } from 'react';
import type { TFunction } from 'i18next';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Image as ImageIcon,
  Link2,
  Plus,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { AuctionEntity } from '@/features/auction/services/auction.service';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../../components/common/SafeImage';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
  Select,
  Switch,
} from '../../components/ui';
import { minEndDateTime } from '../../utils/date-time';

type StaffBannerEditorDialogProps = {
  isOpen: boolean;
  t: TFunction<'staff'>;
  editingId: string | null;
  saving: boolean;
  error: string;
  closeModal: () => void;
  submit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  title: string;
  setTitle: Dispatch<SetStateAction<string>>;
  imageUrl: string;
  imageInputRef: RefObject<HTMLInputElement | null>;
  uploadImage: (file: File) => Promise<void>;
  uploadingImage: boolean;
  uploadedFileName: string;
  imageUploadError: string;
  imageError: boolean;
  setImageError: Dispatch<SetStateAction<boolean>>;
  auctionOptions: AuctionEntity[];
  selectedAuctionId: string;
  setSelectedAuctionId: Dispatch<SetStateAction<string>>;
  targetUrl: string;
  setTargetUrl: Dispatch<SetStateAction<string>>;
  startsAt: string;
  setStartsAt: Dispatch<SetStateAction<string>>;
  endsAt: string;
  setEndsAt: Dispatch<SetStateAction<string>>;
  priority: number;
  setPriority: Dispatch<SetStateAction<number>>;
  isActive: boolean;
  setIsActive: Dispatch<SetStateAction<boolean>>;
};

export default function StaffBannerEditorDialog({
  isOpen,
  t,
  editingId,
  saving,
  error,
  closeModal,
  submit,
  title,
  setTitle,
  imageUrl,
  imageInputRef,
  uploadImage,
  uploadingImage,
  uploadedFileName,
  imageUploadError,
  imageError,
  setImageError,
  auctionOptions,
  selectedAuctionId,
  setSelectedAuctionId,
  targetUrl,
  setTargetUrl,
  startsAt,
  setStartsAt,
  endsAt,
  setEndsAt,
  priority,
  setPriority,
  isActive,
  setIsActive,
}: StaffBannerEditorDialogProps): JSX.Element {
  const isBusy = saving || uploadingImage;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isBusy) {
          closeModal();
        }
      }}
      size="lg"
      closeOnEsc={!isBusy}
      closeOnOverlay={!isBusy}
      showCloseButton={!isBusy}
      closeLabel={t('header.closeAria')}
    >
      <DialogHeader>
        <DialogTitle>
          {editingId ? t('banners.modalEditTitle') : t('banners.modalCreateTitle')}
        </DialogTitle>
        <DialogDescription>
          {editingId ? t('banners.modalEditSubtitle') : t('banners.modalCreateSubtitle')}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <FormField label={t('banners.titleLabel')} required>
            <Input
              required
              minLength={2}
              maxLength={150}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t('banners.titlePlaceholder')}
            />
          </FormField>

          {/* Banner image upload */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text-primary)]">
              {t('banners.imageLabel')}{' '}
              <span aria-hidden="true" className="text-[var(--color-danger)]">
                *
              </span>
            </label>
            <input
              ref={imageInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.gif,.svg"
              aria-label={t('banners.chooseImage')}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void uploadImage(file);
              }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => imageInputRef.current?.click()}
                disabled={isBusy}
                className="rounded-xl"
              >
                <Upload size={15} aria-hidden="true" />
                {uploadingImage
                  ? t('banners.uploadingImage')
                  : imageUrl
                    ? t('banners.changeImage')
                    : t('banners.uploadImage')}
              </Button>
              <span className="text-[11px] text-[var(--text-muted)]">
                {t('banners.imageUploadHint')}
              </span>
            </div>
            {uploadingImage && (
              <p role="status" className="text-xs text-[var(--text-secondary)]">
                {t('banners.uploadingImage')}
              </p>
            )}
            {uploadedFileName && !uploadingImage && (
              <p className="break-all text-xs text-[var(--text-secondary)]">
                {t('banners.uploadedImage', { name: uploadedFileName })}
              </p>
            )}
            {imageUploadError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {imageUploadError}
              </p>
            )}
          </div>

          {/* LIVE IMAGE PREVIEW */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
              <span className="flex items-center gap-1">
                <Eye size={13} className="text-[var(--color-primary)]" aria-hidden="true" />{' '}
                {t('banners.previewTitle')}
              </span>
              <span className="text-[10.5px] font-normal text-[var(--text-muted)]">
                {t('banners.previewRatio')}
              </span>
            </div>

            <div className="relative flex aspect-[21/9] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)]">
              {imageUrl.trim() ? (
                imageError ? (
                  <div className="flex flex-col items-center justify-center p-4 text-center text-red-600 dark:text-red-400">
                    <AlertCircle size={22} className="mb-1" aria-hidden="true" />
                    <span className="text-xs font-medium">{t('banners.imageLoadErr')}</span>
                    <span className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                      {t('banners.imageLoadHint')}
                    </span>
                  </div>
                ) : (
                  <SafeImage
                    src={imageUrl.trim()}
                    fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                    alt={t('banners.previewAlt')}
                    className="h-full w-full object-cover transition-opacity duration-200"
                    onError={() => setImageError(true)}
                  />
                )
              ) : (
                <div className="flex flex-col items-center justify-center p-4 text-center text-[var(--text-muted)]">
                  <ImageIcon size={26} className="mb-1.5 opacity-60" aria-hidden="true" />
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {t('banners.previewPlaceholderTitle')}
                  </span>
                  <span className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                    {t('banners.previewPlaceholderHint')}
                  </span>
                </div>
              )}
            </div>
          </div>

          <FormField
            label={t('banners.auctionLinkLabel')}
            helperText={t('banners.auctionLinkHint')}
          >
            <Select
              value={selectedAuctionId}
              onChange={(event) => setSelectedAuctionId(event.target.value)}
            >
              <option value="">{t('banners.noAuctionLink')}</option>
              {auctionOptions.map((auction) => (
                <option key={auction.id} value={auction.id}>
                  {auction.title} · {auction.status}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label={t('banners.targetUrlLabel')}>
            <Input
              type="url"
              value={targetUrl}
              onChange={(event) => setTargetUrl(event.target.value)}
              disabled={Boolean(selectedAuctionId)}
              placeholder={t('banners.targetUrlPlaceholder')}
              leftIcon={<Link2 size={15} />}
            />
          </FormField>

          {/* Schedule */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField label={t('banners.startsAtLabel')}>
              <Input
                type="datetime-local"
                value={startsAt}
                onChange={(event) => {
                  const start = event.target.value;
                  setStartsAt(start);
                  if (start && endsAt && new Date(endsAt) <= new Date(start)) setEndsAt('');
                }}
                leftIcon={<Calendar size={14} />}
              />
            </FormField>

            <FormField label={t('banners.endsAtLabel')}>
              <Input
                type="datetime-local"
                value={endsAt}
                min={minEndDateTime(startsAt)}
                onChange={(event) => setEndsAt(event.target.value)}
                leftIcon={<Clock size={14} />}
              />
            </FormField>
          </div>

          {/* Priority & Active Switch */}
          <div className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/70 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="block text-xs font-semibold text-[var(--text-primary)]">
                  {t('banners.priorityTitle')}
                </span>
                <span className="text-[10.5px] text-[var(--text-secondary)]">
                  {t('banners.priorityHint')}
                </span>
              </div>
              <Input
                type="number"
                min={-1000}
                max={1000}
                value={priority}
                aria-label={t('banners.priorityTitle')}
                onChange={(event) => setPriority(Number(event.target.value))}
                className="w-24 text-center font-bold tabular-nums text-[var(--color-primary)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-medium text-[var(--text-muted)]">
                {t('banners.quickSelect')}
              </span>
              {[
                { label: t('banners.priorityPresets.high'), val: 100 },
                { label: t('banners.priorityPresets.medium'), val: 50 },
                { label: t('banners.priorityPresets.normal'), val: 0 },
              ].map(({ label, val }) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPriority(val)}
                  className={`min-h-11 cursor-pointer rounded-lg border px-2.5 py-1 text-[10.5px] font-medium tabular-nums transition-colors sm:min-h-8 ${
                    priority === val
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/12 font-semibold text-[var(--color-primary)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-1 flex items-center justify-between gap-3 border-t border-[var(--border-default)] pt-3">
              <div>
                <span className="block text-xs font-semibold text-[var(--text-primary)]">
                  {t('banners.activateNowTitle')}
                </span>
                <span className="text-[10.5px] text-[var(--text-secondary)]">
                  {t('banners.activateNowHint')}
                </span>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                aria-label={t('banners.activateNowTitle')}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={closeModal} disabled={isBusy}>
            {t('banners.cancel')}
          </Button>
          <Button
            type="submit"
            disabled={isBusy || !!imageUploadError || !imageUrl.trim()}
            className="font-bold"
          >
            {saving ? (
              <>
                <RotateCcw size={14} className="animate-spin" aria-hidden="true" />
                <span>{t('banners.saving')}</span>
              </>
            ) : editingId ? (
              <>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>{t('banners.saveChanges')}</span>
              </>
            ) : (
              <>
                <Plus size={14} aria-hidden="true" />
                <span>{t('banners.createAndActivate')}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
