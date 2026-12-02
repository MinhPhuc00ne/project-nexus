import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { getStaffDisputes, resolveStaffDispute } from '@/features/staff/services/staff';
import type {
  StaffDispute,
  StaffDisputeStatus,
  StaffDisputesPage,
} from '@/features/staff/services/staff';
import {
  Badge,
  Button,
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
  Textarea,
} from '../../components/ui';
import { getIntlLocale } from '../../i18n/config';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import { toUserErrorMessage } from '../../lib/apiErrors';

const DISPUTE_STATUSES: StaffDisputeStatus[] = [
  'OPEN',
  'UNDER_REVIEW',
  'RESOLVED_SELLER_FAVOR',
  'RESOLVED_BUYER_FAVOR',
  'CANCELLED',
];

function disputeBadgeVariant(
  status: StaffDisputeStatus,
): 'primary' | 'warning' | 'success' | 'default' {
  if (status === 'OPEN') return 'warning';
  if (status === 'UNDER_REVIEW') return 'primary';
  if (status === 'RESOLVED_BUYER_FAVOR' || status === 'RESOLVED_SELLER_FAVOR') return 'success';
  return 'default';
}

export default function StaffDisputesPanel() {
  const { t, i18n } = useTranslation('staff');
  const locale = getIntlLocale(i18n.language);
  const [result, setResult] = useState<StaffDisputesPage | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<StaffDisputeStatus | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<StaffDispute | null>(null);
  const [verdict, setVerdict] = useState<'BUYER' | 'SELLER'>('BUYER');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    void getStaffDisputes({
      page,
      limit: 10,
      status: status || undefined,
      search: search || undefined,
    })
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(toUserErrorMessage(cause, t('disputes.loadErr')));
          setResult(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, status, search, reload, t]);

  async function submitResolution(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !reason.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      await resolveStaffDispute(selected.orderId, verdict, reason.trim());
      setSelected(null);
      setReason('');
      setReload((value) => value + 1);
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('disputes.saveErr')));
    } finally {
      setSaving(false);
    }
  }

  const counters = result?.counters;
  const summaryCards = [
    { label: t('disputes.summary.all'), value: counters?.all },
    { label: t('disputes.summary.pending'), value: counters?.pendingReview },
    { label: t('disputes.summary.underReview'), value: counters?.underReview },
    {
      label: t('disputes.summary.resolved'),
      value: (counters?.resolvedBuyerFavor ?? 0) + (counters?.resolvedSellerFavor ?? 0),
    },
  ];

  return (
    <section className="mt-5 space-y-4" aria-label={t('disputes.sectionAria')}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map(({ label, value }) => (
          <div
            key={label}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-sm"
          >
            <p className="text-xs font-medium text-[var(--text-secondary)]">{label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {value ?? '—'}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
        <div className="min-w-56 flex-1">
          <Input
            aria-label={t('disputes.searchAria')}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t('disputes.searchPlaceholder')}
          />
        </div>
        <div className="w-full sm:w-56">
          <Select
            aria-label={t('disputes.statusAria')}
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value as StaffDisputeStatus | '');
            }}
          >
            <option value="">{t('disputes.allStatuses')}</option>
            {DISPUTE_STATUSES.map((key) => (
              <option key={key} value={key}>
                {t(`disputes.statuses.${key}`)}
              </option>
            ))}
          </Select>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setReload((value) => value + 1)}
          className="font-medium"
        >
          {t('disputes.reload')}
        </Button>
      </div>

      {error && !selected && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </p>
      )}
      {loading ? (
        <div
          role="status"
          aria-label={t('disputes.loading')}
          className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
        >
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : result?.items.length ? (
        <div className="space-y-3">
          {result.items.map((dispute) => {
            const canResolve = dispute.status === 'OPEN' || dispute.status === 'UNDER_REVIEW';
            const evidenceUrls = Array.isArray(dispute.evidenceUrls)
              ? dispute.evidenceUrls.filter((url): url is string => typeof url === 'string')
              : [];
            return (
              <article
                key={dispute.id}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold tabular-nums text-[var(--text-primary)]">
                      {t('disputes.cardTitle', {
                        id: formatShortCode(dispute.id, 'DSP').replace(/^#/, ''),
                      })}
                    </h2>
                    <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                      {t('disputes.orderAndTime', {
                        orderId: formatShortCode(dispute.orderId, 'ORD'),
                        time: new Date(dispute.createdAt).toLocaleString(locale),
                      })}
                    </p>
                  </div>
                  <Badge variant={disputeBadgeVariant(dispute.status)} size="md">
                    {t(`disputes.statuses.${dispute.status}`)}
                  </Badge>
                </div>
                <p className="mt-3 text-sm text-[var(--text-primary)]">{dispute.reason}</p>
                {evidenceUrls.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {evidenceUrls.map((url, index) => (
                      <a
                        key={`${dispute.id}-evidence-${index}`}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-11 items-center rounded-lg border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 px-3 py-1.5 text-xs font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/15 sm:min-h-8"
                      >
                        {t('disputes.openEvidence', { index: index + 1 })}
                      </a>
                    ))}
                  </div>
                )}
                <div className="mt-3 grid gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
                  <p>
                    {t('disputes.openedBy')}{' '}
                    <b className="text-[var(--text-primary)]">{dispute.openedBy.fullName}</b> (
                    {dispute.openedBy.email})
                  </p>
                  <p className="tabular-nums">
                    {t('disputes.orderTotal')}{' '}
                    <b className="text-[var(--text-primary)]">
                      {formatCurrency(dispute.order.totalAmount)}
                    </b>
                  </p>
                  <p>{t('disputes.buyer', { name: dispute.order.buyer.fullName })}</p>
                  <p>{t('disputes.seller', { name: dispute.order.seller.fullName })}</p>
                </div>
                {dispute.order.items.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-[var(--border-default)] pt-3 text-xs tabular-nums text-[var(--text-secondary)]">
                    {dispute.order.items.map((item) => (
                      <li key={item.id}>
                        {item.title} × {item.quantity} — {formatCurrency(item.totalPrice)}
                      </li>
                    ))}
                  </ul>
                )}
                {dispute.resolutionNotes && (
                  <p className="mt-3 rounded-lg bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
                    {t('disputes.resolutionNotes', { notes: dispute.resolutionNotes })}
                  </p>
                )}
                {canResolve && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setSelected(dispute);
                      setVerdict('BUYER');
                      setReason('');
                      setError('');
                    }}
                    className="mt-4 font-semibold"
                  >
                    {t('disputes.resolveBtn')}
                  </Button>
                )}
              </article>
            );
          })}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-secondary)]">
            <span className="tabular-nums">
              {t('disputes.pagination', {
                page: result.page,
                totalPages: Math.max(1, result.totalPages),
                total: result.total,
              })}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => value - 1)}
              >
                {t('disputes.prev')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= result.totalPages || loading}
                onClick={() => setPage((value) => value + 1)}
              >
                {t('disputes.next')}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <EmptyState title={t('disputes.empty')} />
      )}

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !saving) {
            setSelected(null);
          }
        }}
        size="md"
        closeOnEsc={!saving}
        closeOnOverlay={!saving}
        showCloseButton={!saving}
        closeLabel={t('header.closeAria')}
      >
        <DialogHeader>
          <DialogTitle>{t('disputes.modalTitle')}</DialogTitle>
          <DialogDescription className="tabular-nums">
            {selected
              ? t('disputes.modalDesc', { orderId: formatShortCode(selected.orderId, 'ORD') })
              : ''}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submitResolution}>
          <div className="space-y-4 px-6 py-4">
            <FormField label={t('disputes.verdictLabel')}>
              <Select
                value={verdict}
                onChange={(event) => setVerdict(event.target.value as 'BUYER' | 'SELLER')}
              >
                <option value="BUYER">{t('disputes.verdictBuyer')}</option>
                <option value="SELLER">{t('disputes.verdictSeller')}</option>
              </Select>
            </FormField>

            <FormField label={t('disputes.reasonLabel')} required>
              <Textarea
                required
                minLength={1}
                maxLength={2000}
                rows={4}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </FormField>

            {error && (
              <p role="alert" className="text-sm text-red-700 dark:text-red-300">
                {error}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setSelected(null)}
            >
              {t('disputes.cancel')}
            </Button>
            <Button type="submit" loading={saving} disabled={!reason.trim()}>
              {saving ? t('disputes.saving') : t('disputes.confirmResolve')}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </section>
  );
}
