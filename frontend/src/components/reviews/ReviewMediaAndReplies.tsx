import { useCallback, useRef, useState, type FormEvent } from 'react';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Textarea } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { useToast } from '../ToastNotification';
import { toUserErrorMessage } from '../../lib/apiErrors';
import ReviewMediaPicker from './ReviewMediaPicker';
import {
  createReviewReplyApi,
  getReviewRepliesApi,
  validateReviewMediaFiles,
  type ReviewMediaItem,
  type ReviewReplyItem,
} from '@/features/reviews/services/reviews.service';

interface ReviewMediaAndRepliesProps {
  reviewId: string;
  kind: 'product' | 'shop';
  media?: ReviewMediaItem[];
  mediaUrls?: string[];
  sellerReply?: string | null;
  canReply: boolean;
  formatDate: (value: string) => string;
}

function isVideoMedia(url: string, mediaType?: string): boolean {
  if (mediaType === 'VIDEO') return true;
  const cleanUrl = url.split('?')[0].toLowerCase();
  return cleanUrl.endsWith('.mp4') || cleanUrl.endsWith('.mov') || cleanUrl.endsWith('.webm');
}

function MediaGallery({ media, mediaUrls }: { media?: ReviewMediaItem[]; mediaUrls?: string[] }) {
  const items: Array<{ key: string; url: string; isVideo: boolean }> =
    media && media.length > 0
      ? media.map((m) => ({ key: m.id, url: m.url, isVideo: isVideoMedia(m.url, m.mediaType) }))
      : (mediaUrls ?? []).map((url, idx) => ({
          key: `${url}-${idx}`,
          url,
          isVideo: isVideoMedia(url),
        }));

  if (items.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {items.map((item) =>
        item.isVideo ? (
          <video
            key={item.key}
            src={item.url}
            controls
            preload="metadata"
            className="h-24 w-36 rounded-lg border border-[var(--border-default)] bg-black object-cover"
          />
        ) : (
          <a
            key={item.key}
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="block overflow-hidden rounded-lg border border-[var(--border-default)] transition hover:opacity-90"
          >
            <SafeImage
              src={item.url}
              fallbackSrc={DEFAULT_IMAGE_FALLBACK}
              alt=""
              aspectRatio="square"
              loading="lazy"
              containerClassName="size-16"
              className="object-cover"
            />
          </a>
        ),
      )}
    </div>
  );
}

function RepliesList({
  loading,
  loadError,
  replies,
  sellerReply,
  page,
  totalPages,
  formatDate,
  onLoadMore,
}: {
  loading: boolean;
  loadError: string | null;
  replies: ReviewReplyItem[];
  sellerReply?: string | null;
  page: number;
  totalPages: number;
  formatDate: (value: string) => string;
  onLoadMore: () => void;
}) {
  const { t } = useTranslation('guest');

  if (loading && replies.length === 0) {
    return (
      <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        <span>{t('product.reviewReplies.loading')}</span>
      </p>
    );
  }
  if (loadError) {
    return (
      <p role="alert" className="text-xs text-[var(--color-danger)]">
        {loadError}
      </p>
    );
  }
  if (replies.length === 0) {
    if (sellerReply) {
      return (
        <div className="rounded-lg border border-[var(--color-primary)]/25 bg-[var(--bg-surface)] p-2.5 text-xs">
          <Badge variant="primary" size="sm">
            {t('product.reviewReplies.sellerBadge')}
          </Badge>
          <p className="mt-1.5 text-[var(--text-primary)]">{sellerReply}</p>
        </div>
      );
    }
    return (
      <p className="text-xs text-[var(--text-secondary)]">{t('product.reviewReplies.empty')}</p>
    );
  }

  return (
    <div className="space-y-2">
      {replies.map((reply) => {
        const isSeller = reply.authorRole === 'SELLER';
        return (
          <div
            key={reply.id}
            className={`rounded-lg border p-2.5 text-xs ${
              isSeller
                ? 'border-[var(--color-primary)]/25 bg-[var(--bg-surface)]'
                : 'border-[var(--border-default)] bg-[var(--bg-surface)]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <strong className="text-[var(--text-primary)]">{reply.author.fullName}</strong>
                <Badge variant={isSeller ? 'primary' : 'default'} size="sm">
                  {isSeller
                    ? t('product.reviewReplies.sellerBadge')
                    : t('product.reviewReplies.buyerBadge')}
                </Badge>
              </div>
              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {formatDate(reply.createdAt)}
              </span>
            </div>
            <p className="mt-1 whitespace-pre-line text-[var(--text-secondary)]">{reply.content}</p>
            <MediaGallery media={reply.media} />
          </div>
        );
      })}

      {page < totalPages && (
        <Button type="button" variant="link" size="sm" disabled={loading} onClick={onLoadMore}>
          {loading ? t('product.reviewReplies.loading') : t('product.reviewReplies.loadMore')}
        </Button>
      )}
    </div>
  );
}

/**
 * Renders attached review media and an expandable 2-way Buyer and Seller reply thread.
 */
export default function ReviewMediaAndReplies({
  reviewId,
  kind,
  media,
  mediaUrls,
  sellerReply,
  canReply,
  formatDate,
}: ReviewMediaAndRepliesProps) {
  const { t } = useTranslation('guest');
  const toast = useToast();

  const [expanded, setExpanded] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [replies, setReplies] = useState<ReviewReplyItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [content, setContent] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const fetchReplies = useCallback(
    async (targetPage: number, append: boolean) => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getReviewRepliesApi(kind, reviewId, targetPage, 20);
        setReplies((prev) => (append ? [...prev, ...res.items] : res.items));
        setPage(res.page);
        setTotalPages(Math.max(1, res.totalPages || 1));
        setLoaded(true);
      } catch (err) {
        setLoadError(toUserErrorMessage(err, t('product.reviewReplies.loadError')));
      } finally {
        setLoading(false);
      }
    },
    [kind, reviewId, t],
  );

  const handleToggle = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !loaded && !loading) {
      void fetchReplies(1, false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canReply || submitting || submittingRef.current) return;

    const trimmed = content.trim();
    if (!trimmed) {
      setFormError(t('product.reviewReplies.contentRequired'));
      return;
    }
    const mediaErr = validateReviewMediaFiles(files);
    if (mediaErr) {
      setFormError(t(`product.reviewMediaErrors.${mediaErr}`));
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const created = await createReviewReplyApi(kind, reviewId, { content: trimmed, files });
      setReplies((prev) => [...prev, created]);
      setLoaded(true);
      setContent('');
      setFiles([]);
      toast.success(t('product.reviewReplies.sendSuccess'));
    } catch (err) {
      const msg = toUserErrorMessage(err, t('product.reviewReplies.sendError'));
      setFormError(msg);
      toast.error(msg);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-2">
      <MediaGallery media={media} mediaUrls={mediaUrls} />

      {sellerReply && !expanded && (
        <div className="mt-2 rounded-lg border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 px-3 py-2 text-xs text-[var(--text-primary)]">
          <span className="font-semibold text-[var(--color-primary)]">
            {t('product.reviewReplies.sellerBadge')}:{' '}
          </span>
          <span>{sellerReply}</span>
        </div>
      )}

      <div className="mt-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={expanded}
          onClick={handleToggle}
          className="text-[11px]"
        >
          <MessageSquare className="size-3" aria-hidden="true" />
          <span>
            {expanded
              ? t('product.reviewReplies.toggleClose')
              : t('product.reviewReplies.toggleOpen')}
          </span>
        </Button>
      </div>

      {expanded && (
        <div className="mt-2.5 space-y-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3">
          <RepliesList
            loading={loading}
            loadError={loadError}
            replies={replies}
            sellerReply={sellerReply}
            page={page}
            totalPages={totalPages}
            formatDate={formatDate}
            onLoadMore={() => void fetchReplies(page + 1, true)}
          />

          {canReply && (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2 pt-1">
              <Textarea
                rows={2}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t('product.reviewReplies.placeholder')}
                maxLength={2000}
                disabled={submitting}
                className="text-xs"
              />
              <ReviewMediaPicker files={files} onChange={setFiles} disabled={submitting} />
              {formError && (
                <p role="alert" className="text-xs text-[var(--color-danger)]">
                  {formError}
                </p>
              )}
              <div className="flex justify-end">
                <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
                  {!submitting && <Send className="size-3.5" aria-hidden="true" />}
                  <span>
                    {submitting
                      ? t('product.reviewReplies.sending')
                      : t('product.reviewReplies.send')}
                  </span>
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
