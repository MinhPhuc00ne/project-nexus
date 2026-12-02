import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Search, Star, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  FormField,
  Input,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from '../../components/ui';
import { getIntlLocale } from '../../i18n/config';
import { toUserErrorMessage } from '@/lib/apiErrors';
import { formatShortCode } from '@/lib/formatters';
import {
  deleteStaffModeratedReview,
  getStaffModeratedReviews,
  type StaffModeratedReview,
} from '@/features/staff/services/staff';
import { validateStaffReviewDeletion } from './reviewModeration.helpers';

const PAGE_SIZE = 20;

function formatReviewDate(value: string, locale: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(locale);
}

export default function StaffReviewsPanel() {
  const { t, i18n } = useTranslation('staff');
  const locale = getIntlLocale(i18n.language);
  const [type, setType] = useState<'PRODUCT' | 'SHOP'>('PRODUCT');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [items, setItems] = useState<StaffModeratedReview[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<StaffModeratedReview | null>(null);
  const [reason, setReason] = useState('');
  const [pointsToDeduct, setPointsToDeduct] = useState('1');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    void getStaffModeratedReviews({
      page,
      limit: PAGE_SIZE,
      type,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    })
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setItems([]);
        setTotal(0);
        setError(toUserErrorMessage(cause, t('reviews.loadError')));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, type, debouncedSearch, revision, t]);

  function openDelete(review: StaffModeratedReview): void {
    setSelected(review);
    setReason('');
    setPointsToDeduct('1');
    setDeleteError('');
  }

  async function confirmDelete(): Promise<void> {
    if (!selected || deleting) return;
    const points = Number(pointsToDeduct);
    const validation = validateStaffReviewDeletion(
      reason,
      points,
      selected.reviewer.reputationScore,
    );
    if (validation === 'reasonRequired') {
      setDeleteError(t('reviews.reasonRequired'));
      return;
    }
    if (validation === 'pointsInvalid') {
      setDeleteError(t('reviews.pointsInvalid', { max: selected.reviewer.reputationScore }));
      return;
    }

    setDeleting(true);
    setDeleteError('');
    try {
      await deleteStaffModeratedReview(selected, { reason: reason.trim(), pointsToDeduct: points });
      const nextTotal = Math.max(0, total - 1);
      const lastPage = Math.max(1, Math.ceil(nextTotal / PAGE_SIZE));
      setSelected(null);
      setPage((current) => Math.min(current, lastPage));
      setRevision((current) => current + 1);
    } catch (cause: unknown) {
      setDeleteError(toUserErrorMessage(cause, t('reviews.deleteError')));
    } finally {
      setDeleting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="mt-4 space-y-5" aria-label={t('reviews.sectionAria')}>
      <Card className="min-w-0 rounded-2xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
              <Star size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-lg">
                {t('reviews.title')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {t('reviews.description')}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => setRevision((current) => current + 1)}
          >
            <RefreshCw size={14} aria-hidden="true" /> {t('reviews.refresh')}
          </Button>
        </div>

        <div className="mb-4 flex flex-wrap gap-3">
          <div className="min-w-52 flex-1">
            <label htmlFor="staff-reviews-search" className="sr-only">
              {t('reviews.searchLabel')}
            </label>
            <Input
              id="staff-reviews-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('reviews.searchPlaceholder')}
              leftIcon={<Search size={15} />}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              aria-label={t('reviews.typeLabel')}
              value={type}
              onChange={(event) => {
                setPage(1);
                setType(event.target.value as typeof type);
              }}
            >
              <option value="PRODUCT">{t('reviews.product')}</option>
              <option value="SHOP">{t('reviews.shop')}</option>
            </Select>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </p>
        )}
        {loading ? (
          <div role="status" aria-label={t('reviews.loading')} className="space-y-2 py-4">
            <Skeleton variant="text" lines={4} />
          </div>
        ) : items.length ? (
          <Table regionLabel={t('reviews.title')}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('reviews.target')}</TableHead>
                <TableHead>{t('reviews.reviewer')}</TableHead>
                <TableHead>{t('reviews.rating')}</TableHead>
                <TableHead>{t('reviews.comment')}</TableHead>
                <TableHead>{t('reviews.createdAt')}</TableHead>
                <TableHead>{t('reviews.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((review) => (
                <TableRow key={`${review.type}:${review.id}`} className="align-top text-xs">
                  <TableCell className="max-w-48">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {review.target.name}
                    </span>
                    <span className="mt-1 block tabular-nums text-[var(--text-secondary)]">
                      {t(review.type === 'PRODUCT' ? 'reviews.product' : 'reviews.shop')} ·{' '}
                      {formatShortCode(review.orderId, 'ORD')}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-48">
                    <span className="font-medium text-[var(--text-primary)]">
                      {review.reviewer.fullName}
                    </span>
                    <span className="mt-1 block break-all text-[var(--text-secondary)]">
                      {review.reviewer.email}
                    </span>
                    <span className="mt-1 block tabular-nums text-[var(--text-muted)]">
                      {t('reviews.reputation')}: {review.reviewer.reputationScore}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-semibold tabular-nums text-amber-600 dark:text-amber-300">
                    <span className="inline-flex items-center gap-1">
                      <Star size={13} className="fill-current" aria-hidden="true" />
                      {review.rating}/5
                    </span>
                  </TableCell>
                  <TableCell className="max-w-80">
                    <p className="line-clamp-3 whitespace-pre-wrap text-[var(--text-primary)]">
                      {review.comment || t('reviews.noComment')}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums text-[var(--text-secondary)]">
                    {formatReviewDate(review.createdAt, locale)}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={review.reviewer.reputationScore < 1}
                      onClick={() => openDelete(review)}
                    >
                      <Trash2 size={14} aria-hidden="true" /> {t('reviews.delete')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState title={search ? t('reviews.noResults') : t('reviews.empty')} />
        )}

        {!loading && total > PAGE_SIZE && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--text-secondary)]">
            <span className="tabular-nums">
              {t('reviews.pagination', { page, totalPages, total })}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                {t('reviews.previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                {t('reviews.next')}
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !deleting) setSelected(null);
        }}
        size="md"
        closeOnEsc={!deleting}
        closeOnOverlay={!deleting}
        showCloseButton={!deleting}
        closeLabel={t('header.closeAria')}
      >
        <DialogHeader>
          <DialogTitle>{t('reviews.deleteTitle')}</DialogTitle>
          {selected && (
            <DialogDescription>
              {t('reviews.deleteDescription', {
                name: selected.reviewer.fullName,
                target: selected.target.name,
              })}
            </DialogDescription>
          )}
        </DialogHeader>

        {selected && (
          <>
            <div className="space-y-4 px-6 py-4">
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs tabular-nums text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                {t('reviews.penaltyNotice', { score: selected.reviewer.reputationScore })}
              </p>
              <FormField label={t('reviews.reasonLabel')}>
                <Textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  minLength={5}
                  maxLength={1000}
                  rows={4}
                />
              </FormField>
              <FormField label={t('reviews.pointsLabel')}>
                <Input
                  type="number"
                  min={1}
                  max={selected.reviewer.reputationScore}
                  step={1}
                  value={pointsToDeduct}
                  onChange={(event) => setPointsToDeduct(event.target.value)}
                  className="tabular-nums"
                />
              </FormField>
              {deleteError && (
                <p role="alert" className="text-sm text-red-700 dark:text-red-300">
                  {deleteError}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" disabled={deleting} onClick={() => setSelected(null)}>
                {t('reviews.cancel')}
              </Button>
              <Button
                variant="destructive"
                loading={deleting}
                disabled={selected.reviewer.reputationScore < 1}
                onClick={() => void confirmDelete()}
              >
                <Trash2 size={14} aria-hidden="true" />{' '}
                {deleting ? t('reviews.deleting') : t('reviews.confirmDelete')}
              </Button>
            </DialogFooter>
          </>
        )}
      </Dialog>
    </section>
  );
}
