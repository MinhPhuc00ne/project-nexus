import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type JSX } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  AlertCircle,
  Calendar,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  History,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  deactivateStaffBanner,
  getStaffBannerDisableHistory,
  getStaffBanners,
  saveStaffBanner,
  type StaffBannerDisableHistoryItem,
  type StaffBanner,
} from '@/features/staff/services/staff';
import { getAuctionsApi, type AuctionEntity } from '@/features/auction/services/auction.service';
import { uploadBannerImage } from '@/features/catalog/services/banners.service';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../../components/common/SafeImage';
import { Button, EmptyState, Skeleton } from '../../components/ui';
import StaffBannerEditorDialog from './StaffBannerEditorDialog';
import { getIntlLocale } from '../../i18n/config';
import { toUserErrorMessage } from '../../lib/apiErrors';

function toLocalDateTime(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function toIsoDateTime(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

function formatBannerSchedule(
  t: TFunction<'staff'>,
  locale: string,
  startsAt?: string | null,
  endsAt?: string | null,
): string {
  if (!startsAt && !endsAt) return t('banners.continuous');
  const startStr = startsAt
    ? new Date(startsAt).toLocaleDateString(locale, {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : t('banners.now');
  const endStr = endsAt
    ? new Date(endsAt).toLocaleDateString(locale, {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : t('banners.indefinite');
  return `${startStr} → ${endStr}`;
}

export default function StaffBannersPanel(): JSX.Element {
  const { t, i18n } = useTranslation('staff');
  const locale = getIntlLocale(i18n.language);
  const [items, setItems] = useState<StaffBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [priority, setPriority] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'inactive'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [auctionOptions, setAuctionOptions] = useState<AuctionEntity[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [historyItems, setHistoryItems] = useState<StaffBannerDisableHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [bannerToDeactivate, setBannerToDeactivate] = useState<StaffBanner | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await getStaffBanners());
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('banners.loadErr')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void getAuctionsApi({ limit: 100 })
      .then((response) => setAuctionOptions(response.items))
      .catch(() => setAuctionOptions([]));
  }, []);

  async function loadHistory(): Promise<void> {
    setHistoryLoading(true);
    try {
      const response = await getStaffBannerDisableHistory({ limit: 20 });
      setHistoryItems(response.items);
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('banners.loadHistoryErr')));
    } finally {
      setHistoryLoading(false);
    }
  }

  function openCreateModal(): void {
    setError('');
    setEditingId(null);
    setTitle('');
    setImageUrl('');
    setImageUploadError('');
    setUploadedFileName('');
    setTargetUrl('');
    setStartsAt('');
    setEndsAt('');
    setPriority(0);
    setIsActive(true);
    setImageError(false);
    setSelectedAuctionId('');
    setIsModalOpen(true);
  }

  function editBanner(item: StaffBanner): void {
    setError('');
    setEditingId(item.id);
    setTitle(item.title);
    setImageUrl(item.imageUrl);
    setImageUploadError('');
    setUploadedFileName('');
    setTargetUrl(item.targetUrl || '');
    setStartsAt(toLocalDateTime(item.startsAt));
    setEndsAt(toLocalDateTime(item.endsAt));
    setPriority(item.priority);
    setIsActive(item.isActive);
    setImageError(false);
    setSelectedAuctionId(item.auctionId ?? '');
    setIsModalOpen(true);
  }

  function closeModal(): void {
    if (uploadingImage) return;
    setIsModalOpen(false);
    setEditingId(null);
  }

  async function uploadImage(file: File): Promise<void> {
    setUploadingImage(true);
    setImageUploadError('');
    setUploadedFileName('');
    try {
      const uploadedUrl = await uploadBannerImage(file);
      setImageUrl(uploadedUrl);
      setImageError(false);
      setUploadedFileName(file.name);
    } catch (cause) {
      setImageUploadError(toUserErrorMessage(cause, t('banners.imageUploadErr')));
    } finally {
      setUploadingImage(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (saving || uploadingImage || imageUploadError || !imageUrl.trim()) return;
    setSaving(true);
    setError('');
    try {
      await saveStaffBanner(
        {
          title: title.trim(),
          imageUrl: imageUrl.trim(),
          targetUrl: selectedAuctionId ? null : targetUrl.trim() || null,
          auctionId: selectedAuctionId || null,
          startsAt: toIsoDateTime(startsAt),
          endsAt: toIsoDateTime(endsAt),
          isActive,
          priority,
        },
        editingId || undefined,
      );
      setIsModalOpen(false);
      setEditingId(null);
      await load();
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('banners.saveErr')));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeactivateBanner(): Promise<void> {
    if (!bannerToDeactivate || deactivating) return;
    setDeactivating(true);
    setError('');
    try {
      await deactivateStaffBanner(bannerToDeactivate.id);
      setBannerToDeactivate(null);
      await load();
      if (showHistory) await loadHistory();
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('banners.deactivateErr')));
    } finally {
      setDeactivating(false);
    }
  }

  const filteredItems = useMemo(() => {
    if (filterTab === 'active') return items.filter((i) => i.isActive);
    if (filterTab === 'inactive') return items.filter((i) => !i.isActive);
    return items;
  }, [items, filterTab]);

  const activeCount = useMemo(() => items.filter((i) => i.isActive).length, [items]);

  return (
    <section className="mt-2 space-y-4" aria-label={t('banners.sectionAria')}>
      {/* Top Error Alert */}
      {error && !isModalOpen && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 shadow-xs dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Main Command Header: Status Filter Tabs & Create Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs">
        <div className="flex items-center gap-3">
          {/* Segmented Filter Control */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`min-h-11 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums transition-all sm:min-h-8 ${
                filterTab === 'all'
                  ? 'bg-[var(--bg-surface)] font-semibold text-[var(--color-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('banners.filterAll', { count: items.length })}
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('active')}
              className={`min-h-11 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums transition-all sm:min-h-8 ${
                filterTab === 'active'
                  ? 'bg-[var(--bg-surface)] font-semibold text-emerald-600 shadow-xs dark:text-emerald-300'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('banners.filterActive', { count: activeCount })}
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('inactive')}
              className={`min-h-11 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums transition-all sm:min-h-8 ${
                filterTab === 'inactive'
                  ? 'bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('banners.filterInactive', { count: items.length - activeCount })}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const next = !showHistory;
              setShowHistory(next);
              if (next) void loadHistory();
            }}
            className="rounded-xl font-bold"
          >
            <History size={16} aria-hidden="true" />
            <span>{t('banners.historyBtn')}</span>
          </Button>
          <Button onClick={openCreateModal} size="sm" className="rounded-xl font-bold">
            <Plus size={16} aria-hidden="true" />
            <span>{t('banners.createBtn')}</span>
          </Button>
        </div>
      </div>

      {showHistory && (
        <section className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xs">
          <div className="flex items-center justify-between border-b border-[var(--border-default)] px-4 py-3">
            <div>
              <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                {t('banners.historyTitle')}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t('banners.historySubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadHistory()}
              disabled={historyLoading}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg p-2 text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/10 disabled:opacity-50 sm:min-h-9 sm:min-w-9"
              aria-label={t('banners.reloadHistoryAria')}
            >
              <RotateCcw
                size={15}
                className={historyLoading ? 'animate-spin' : ''}
                aria-hidden="true"
              />
            </button>
          </div>
          {historyLoading ? (
            <div className="space-y-2 p-4" role="status" aria-label={t('banners.loadingHistory')}>
              <Skeleton variant="text" lines={3} />
            </div>
          ) : historyItems.length === 0 ? (
            <p className="p-5 text-center text-xs text-[var(--text-muted)]">
              {t('banners.emptyHistory')}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-default)] p-0">
              {historyItems.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-start justify-between gap-4 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="m-0 font-semibold text-[var(--text-primary)]">
                      {entry.bannerTitle}
                    </p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {entry.actorName} ({entry.actorRole}) · {entry.source}
                    </p>
                  </div>
                  <time className="shrink-0 tabular-nums text-[var(--text-muted)]">
                    {new Date(entry.createdAt).toLocaleString(locale)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Banner Gallery Grid / Empty State */}
      {loading ? (
        <div
          className="grid grid-cols-1 gap-4.5 md:grid-cols-2 lg:grid-cols-3"
          role="status"
          aria-label={t('banners.loading')}
        >
          <Skeleton variant="card" className="h-56" />
          <Skeleton variant="card" className="h-56" />
          <Skeleton variant="card" className="h-56" />
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-4.5 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xs transition-all hover:border-[var(--border-strong)] hover:shadow-md"
            >
              {/* Banner Image Thumbnail with 21:9 ratio */}
              <div className="relative aspect-[21/9] w-full overflow-hidden bg-[var(--bg-muted)]">
                <SafeImage
                  src={item.imageUrl}
                  fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-102"
                />

                {/* Overlaid Badges */}
                <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[9.5px] font-bold tabular-nums text-white shadow-xs backdrop-blur-xs">
                    <Flame size={10} className="text-amber-400" aria-hidden="true" />{' '}
                    {t('banners.priorityBadge', { priority: item.priority })}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[9.5px] font-bold shadow-xs backdrop-blur-xs ${
                      item.isActive
                        ? 'bg-emerald-600/90 text-white'
                        : 'bg-slate-700/85 text-slate-100'
                    }`}
                  >
                    {item.isActive ? (
                      <Eye size={10} aria-hidden="true" />
                    ) : (
                      <EyeOff size={10} aria-hidden="true" />
                    )}
                    {item.isActive ? t('banners.activeBadge') : t('banners.inactiveBadge')}
                  </span>
                </div>
              </div>

              {/* Banner Details Body */}
              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div className="space-y-1.5">
                  <h4 className="m-0 line-clamp-1 text-[13.5px] font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h4>

                  <div className="flex items-center gap-1.5 text-[11px] tabular-nums text-[var(--text-secondary)]">
                    <Calendar
                      size={12}
                      className="shrink-0 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {formatBannerSchedule(t, locale, item.startsAt, item.endsAt)}
                    </span>
                  </div>

                  {item.targetUrl ? (
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-primary)]">
                      <ExternalLink size={12} className="shrink-0" aria-hidden="true" />
                      <a
                        href={item.targetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate hover:underline"
                      >
                        {item.targetUrl}
                      </a>
                    </div>
                  ) : (
                    <div className="text-[11px] italic text-[var(--text-muted)]">
                      {t('banners.noTargetUrl')}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 border-t border-[var(--border-default)] pt-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => editBanner(item)}
                    className="flex-1 rounded-lg text-xs font-semibold"
                  >
                    <Edit3 size={13} className="text-[var(--text-muted)]" aria-hidden="true" />
                    <span>{t('banners.editBtn')}</span>
                  </Button>

                  {item.isActive && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setBannerToDeactivate(item)}
                      className="flex-1 rounded-lg border-red-200 bg-red-50/70 text-xs font-semibold text-red-700 hover:bg-red-100/70 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-950/60"
                    >
                      <EyeOff size={13} aria-hidden="true" />
                      <span>{t('banners.disableBtn')}</span>
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Sparkles size={28} aria-hidden="true" />}
          title={t('banners.emptyTitle')}
          description={
            filterTab !== 'all' ? t('banners.emptyFilteredDesc') : t('banners.emptyAllDesc')
          }
          action={
            filterTab === 'all' ? (
              <Button onClick={openCreateModal} size="sm" className="rounded-xl font-bold">
                <Plus size={15} aria-hidden="true" />
                <span>{t('banners.createFirstBtn')}</span>
              </Button>
            ) : undefined
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(bannerToDeactivate)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !deactivating) {
            setBannerToDeactivate(null);
          }
        }}
        title={t('banners.confirmDeactivateTitle')}
        description={
          bannerToDeactivate
            ? t('banners.confirmDeactivate', { title: bannerToDeactivate.title })
            : ''
        }
        confirmLabel={t('banners.disableBtn')}
        cancelLabel={t('banners.cancel')}
        variant="destructive"
        loading={deactivating}
        onConfirm={confirmDeactivateBanner}
      />

      {/* ================= MODAL DIALOG: CREATE / EDIT BANNER ================= */}
      <StaffBannerEditorDialog
        isOpen={isModalOpen}
        t={t}
        editingId={editingId}
        saving={saving}
        error={error}
        closeModal={closeModal}
        submit={submit}
        title={title}
        setTitle={setTitle}
        imageUrl={imageUrl}
        imageInputRef={imageInputRef}
        uploadImage={uploadImage}
        uploadingImage={uploadingImage}
        uploadedFileName={uploadedFileName}
        imageUploadError={imageUploadError}
        imageError={imageError}
        setImageError={setImageError}
        auctionOptions={auctionOptions}
        selectedAuctionId={selectedAuctionId}
        setSelectedAuctionId={setSelectedAuctionId}
        targetUrl={targetUrl}
        setTargetUrl={setTargetUrl}
        startsAt={startsAt}
        setStartsAt={setStartsAt}
        endsAt={endsAt}
        setEndsAt={setEndsAt}
        priority={priority}
        setPriority={setPriority}
        isActive={isActive}
        setIsActive={setIsActive}
      />
    </section>
  );
}
