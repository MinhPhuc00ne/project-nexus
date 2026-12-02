import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw, WalletCards } from 'lucide-react';
import {
  listAdminWithdrawals,
  reviewAdminWithdrawal,
  type AdminWithdrawalRequest,
  type AdminWithdrawalStatus,
} from '@/features/admin/services/admin';
import { getIntlLocale } from '../../../i18n/config';
import { toUserErrorMessage, UserFacingError } from '../../../lib/apiErrors';
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from '../../ui/dialog';
import { Select } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Textarea } from '../../ui/textarea';
import { Badge, Button, EmptyState, Panel } from '../shared/AdminUI';
import { formatMoney } from '../shared/adminData';
import { useToast } from '../../ToastNotification';

const WITHDRAWAL_STATUSES: AdminWithdrawalStatus[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'COMPLETED',
];

export default function WithdrawalManagement() {
  const { t, i18n } = useTranslation('admin');
  const toast = useToast();
  const date = (value: string | null) =>
    value ? new Date(value).toLocaleString(getIntlLocale(i18n.language)) : '—';
  const [status, setStatus] = useState<AdminWithdrawalStatus | ''>('PENDING');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    items: AdminWithdrawalRequest[];
    total: number;
    totalPages: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [target, setTarget] = useState<AdminWithdrawalRequest | null>(null);
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [rejectionReason, setRejectionReason] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void listAdminWithdrawals({ page, limit: 10, status: status || undefined }, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult(data);
        const lastPage = Math.max(1, data.totalPages);
        if (page > lastPage) setPage(lastPage);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setResult(null);
          setError(toUserErrorMessage(cause, t('finance.withdrawals.loadErr')));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, status, revision, t]);

  function openReview(item: AdminWithdrawalRequest, next: 'APPROVED' | 'REJECTED') {
    setTarget(item);
    setDecision(next);
    setRejectionReason('');
    setAdminNote('');
    setActionError('');
  }

  async function submitReview(event: FormEvent) {
    event.preventDefault();
    if (!target || saving || (decision === 'REJECTED' && !rejectionReason.trim())) return;
    setSaving(true);
    setActionError('');
    try {
      const response = await reviewAdminWithdrawal(target.id, {
        status: decision,
        ...(decision === 'REJECTED' ? { rejectionReason: rejectionReason.trim() } : {}),
        ...(adminNote.trim() ? { adminNote: adminNote.trim() } : {}),
      });
      if (!response.success) throw new UserFacingError(t('finance.withdrawals.processErr'));
      toast.success(
        t(
          decision === 'APPROVED'
            ? 'finance.withdrawals.approveSuccess'
            : 'finance.withdrawals.rejectSuccess',
        ),
      );
      setTarget(null);
      setRevision((value) => value + 1);
    } catch (cause) {
      const message = toUserErrorMessage(cause, t('finance.withdrawals.processErr'));
      setActionError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const tone = (value: AdminWithdrawalStatus) => {
    if (value === 'APPROVED' || value === 'COMPLETED') return 'green' as const;
    if (value === 'REJECTED') return 'red' as const;
    return 'amber' as const;
  };

  function renderWithdrawals() {
    if (loading) {
      return (
        <p role="status" className="py-10 text-center text-sm text-[var(--text-muted)]">
          {t('finance.withdrawals.loading')}
        </p>
      );
    }
    if (error) {
      return (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {error}
          <div className="mt-3">
            <Button variant="secondary" onClick={() => setRevision((value) => value + 1)}>
              {t('finance.withdrawals.retry')}
            </Button>
          </div>
        </div>
      );
    }
    if (!result?.items.length) {
      return <EmptyState text={t('finance.withdrawals.empty')} />;
    }
    return (
      <>
        <Table className="min-w-[980px] text-left text-xs">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {[
                t('finance.withdrawals.cols.seller'),
                t('finance.withdrawals.cols.amount'),
                t('finance.withdrawals.cols.bank'),
                t('finance.withdrawals.cols.submittedAt'),
                t('finance.withdrawals.cols.status'),
                t('finance.withdrawals.cols.actions'),
              ].map((label) => (
                <TableHead
                  key={label}
                  className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]"
                >
                  {label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.map((item) => (
              <TableRow key={item.id} className="align-top">
                <TableCell className="p-3">
                  <p className="font-semibold text-[var(--text-primary)]">{item.sellerName}</p>
                  <p className="mt-1 text-[var(--text-secondary)]">{item.sellerEmail}</p>
                  {item.sellerPhone && (
                    <p className="mt-1 tabular-nums text-[var(--text-muted)]">{item.sellerPhone}</p>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap p-3 font-bold tabular-nums text-[var(--text-primary)]">
                  {formatMoney(item.amount)}
                </TableCell>
                <TableCell className="p-3">
                  <p className="font-medium text-[var(--text-primary)]">{item.bankName}</p>
                  <p className="mt-1 tabular-nums text-[var(--text-secondary)]">
                    {item.accountNumber}
                  </p>
                  <p className="mt-1 uppercase text-[var(--text-muted)]">
                    {item.accountHolderName}
                  </p>
                </TableCell>
                <TableCell className="whitespace-nowrap p-3 tabular-nums text-[var(--text-muted)]">
                  {date(item.createdAt)}
                </TableCell>
                <TableCell className="p-3">
                  <Badge tone={tone(item.status)}>
                    {t(`finance.withdrawals.statuses.${item.status}`)}
                  </Badge>
                  {item.rejectionReason && (
                    <p className="mt-2 max-w-48 text-rose-700 dark:text-rose-300">
                      {t('finance.withdrawals.reasonPrefix', { reason: item.rejectionReason })}
                    </p>
                  )}
                  {item.adminNote && (
                    <p className="mt-2 max-w-48 text-[var(--text-secondary)]">
                      {t('finance.withdrawals.notePrefix', { note: item.adminNote })}
                    </p>
                  )}
                  {item.reviewedBy && (
                    <p className="mt-2 tabular-nums text-[var(--text-muted)]">
                      {t('finance.withdrawals.reviewedBy', {
                        name: item.reviewedBy.fullName,
                        date: date(item.reviewedAt),
                      })}
                    </p>
                  )}
                </TableCell>
                <TableCell className="p-3">
                  {item.status === 'PENDING' ? (
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => openReview(item, 'APPROVED')}>
                        {t('finance.withdrawals.approveBtn')}
                      </Button>
                      <Button variant="danger" onClick={() => openReview(item, 'REJECTED')}>
                        {t('finance.withdrawals.rejectBtn')}
                      </Button>
                    </div>
                  ) : (
                    <span className="text-[var(--text-muted)]">
                      {t('finance.withdrawals.processed')}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="mt-4 flex items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
          <span>
            {t('finance.withdrawals.pageLabel', {
              page,
              totalPages: Math.max(1, result.totalPages),
            })}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              {t('finance.withdrawals.prev')}
            </Button>
            <Button
              variant="secondary"
              disabled={page >= result.totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              {t('finance.withdrawals.next')}
            </Button>
          </div>
        </div>
      </>
    );
  }

  function getSubmitLabel() {
    if (saving) {
      return t('finance.withdrawals.processing');
    }
    if (decision === 'APPROVED') {
      return t('finance.withdrawals.confirmApprove');
    }
    return t('finance.withdrawals.confirmReject');
  }
  return (
    <Panel
      title={t('finance.withdrawals.title')}
      subtitle={t('finance.withdrawals.subtitle')}
      icon={<WalletCards size={19} aria-hidden="true" />}
      action={
        <Button
          variant="secondary"
          disabled={loading}
          onClick={() => setRevision((value) => value + 1)}
        >
          <RefreshCw size={14} aria-hidden="true" /> {t('finance.withdrawals.refresh')}
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <label className="text-xs text-[var(--text-muted)]">
          {t('finance.withdrawals.statusLabel')}
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as AdminWithdrawalStatus | '');
              setPage(1);
            }}
            containerClassName="mt-1 w-auto min-w-44"
            className="text-xs"
          >
            <option value="">{t('finance.withdrawals.allStatuses')}</option>
            {WITHDRAWAL_STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`finance.withdrawals.statuses.${value}`)}
              </option>
            ))}
          </Select>
        </label>
        <span className="text-xs tabular-nums text-[var(--text-muted)]">
          {t('finance.withdrawals.totalCount', { count: result?.total ?? 0 })}
        </span>
      </div>
      {renderWithdrawals()}
      <Dialog
        open={Boolean(target)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !saving) setTarget(null);
        }}
        closeOnOverlay={!saving}
        closeOnEsc={!saving}
        showCloseButton={!saving}
        size="md"
      >
        <DialogHeader>
          <DialogTitle>
            {decision === 'APPROVED'
              ? t('finance.withdrawals.modalApproveTitle')
              : t('finance.withdrawals.modalRejectTitle')}
          </DialogTitle>
        </DialogHeader>
        {target && (
          <form onSubmit={(event) => void submitReview(event)}>
            <div className="space-y-3 px-6 py-4">
              <p className="text-sm tabular-nums text-[var(--text-secondary)]">
                {target.sellerName} · {formatMoney(target.amount)} · {target.bankName}{' '}
                {target.accountNumber}
              </p>
              {decision === 'REJECTED' && (
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  {t('finance.withdrawals.rejectReasonLabel')}
                  <Textarea
                    required
                    autoFocus
                    maxLength={1000}
                    value={rejectionReason}
                    onChange={(event) => setRejectionReason(event.target.value)}
                    rows={3}
                    className="mt-1 text-sm"
                  />
                </label>
              )}
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('finance.withdrawals.adminNoteLabel')}
                <Textarea
                  maxLength={1000}
                  value={adminNote}
                  onChange={(event) => setAdminNote(event.target.value)}
                  rows={2}
                  className="mt-1 text-sm"
                />
              </label>
              {actionError && (
                <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
                  {actionError}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => setTarget(null)}
              >
                {t('finance.withdrawals.cancel')}
              </Button>
              <Button
                type="submit"
                variant={decision === 'REJECTED' ? 'danger' : 'primary'}
                disabled={saving || (decision === 'REJECTED' && !rejectionReason.trim())}
              >
                {getSubmitLabel()}
              </Button>
            </DialogFooter>
          </form>
        )}
      </Dialog>
    </Panel>
  );
}
