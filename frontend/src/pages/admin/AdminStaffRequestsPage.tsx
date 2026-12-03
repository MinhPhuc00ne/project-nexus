import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Search } from 'lucide-react';
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { Textarea } from '../../components/ui/textarea';
import { Badge, Button, EmptyState, Panel } from '../../components/adminDashboard/shared/AdminUI';
import { useToast } from '../../components/ToastNotification';
import { getIntlLocale } from '../../i18n/config';
import { toUserErrorMessage } from '../../lib/apiErrors';
import {
  listAdminStaffRequests,
  replyToStaffRequest,
  type StaffRequestItem,
  type StaffRequestPriority,
  type StaffRequestStatus,
} from '@/features/staff/services/staffRequests';

const PAGE_SIZE = 10;

const STATUS_BADGE_TONE: Record<StaffRequestStatus, 'amber' | 'blue' | 'green' | 'red'> = {
  PENDING: 'amber',
  IN_PROGRESS: 'blue',
  RESOLVED: 'green',
  REJECTED: 'red',
};

const PRIORITY_BADGE_TONE: Record<StaffRequestPriority, 'gray' | 'blue' | 'amber' | 'red'> = {
  LOW: 'gray',
  NORMAL: 'blue',
  HIGH: 'amber',
  URGENT: 'red',
};

const STATUS_FALLBACK: Record<StaffRequestStatus, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
};

const PRIORITY_FALLBACK: Record<StaffRequestPriority, string> = {
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
  URGENT: 'Urgent',
};

function formatDateTime(value: string | null | undefined, language: string): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(getIntlLocale(language), {
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(date);
}

export default function AdminStaffRequestsPage() {
  const { t, i18n } = useTranslation('admin');
  const toast = useToast();

  const [status, setStatus] = useState<StaffRequestStatus | ''>('');
  const [priority, setPriority] = useState<StaffRequestPriority | ''>('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<StaffRequestItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState<StaffRequestItem | null>(null);
  const [replyStatus, setReplyStatus] = useState<StaffRequestStatus>('IN_PROGRESS');
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listAdminStaffRequests({
        status,
        priority,
        search: debouncedSearch,
        page,
        limit: PAGE_SIZE,
      });
      setItems(response.items);
      setTotal(response.total);
      setTotalPages(Math.max(1, response.totalPages));
    } catch (cause) {
      setError(
        toUserErrorMessage(
          cause,
          t('staffRequests.loadError', { defaultValue: 'Could not load staff requests.' }),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, priority, status, t]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  function openReplyModal(item: StaffRequestItem) {
    setSelected(item);
    setReplyStatus(item.status === 'PENDING' ? 'IN_PROGRESS' : item.status);
    setReplyText(item.adminReply ?? '');
  }

  async function handleReplySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;

    const trimmedReply = replyText.trim();
    if (!trimmedReply) {
      toast.error(
        t('staffRequests.replyRequired', { defaultValue: 'Please enter a reply message.' }),
      );
      return;
    }

    setSaving(true);
    try {
      await replyToStaffRequest(selected.id, {
        status: replyStatus,
        adminReply: trimmedReply,
      });
      toast.success(
        t('staffRequests.replySuccess', {
          defaultValue: 'Reply saved and staff member notified.',
        }),
      );
      setSelected(null);
      await loadRequests();
    } catch (cause) {
      toast.error(
        toUserErrorMessage(
          cause,
          t('staffRequests.replyError', { defaultValue: 'Could not send reply.' }),
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <Panel
        title={t('staffRequests.title', { defaultValue: 'Staff Requests' })}
        subtitle={t('staffRequests.subtitle', {
          count: total,
          defaultValue: `${total} staff requests`,
        })}
        action={
          <Button variant="secondary" onClick={() => void loadRequests()} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            <span>{t('staffRequests.refresh', { defaultValue: 'Refresh' })}</span>
          </Button>
        }
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('staffRequests.searchPlaceholder', {
                defaultValue: 'Search by title, category, or staff...',
              })}
              className="pl-9"
            />
          </div>

          <Select
            aria-label={t('staffRequests.filterStatus', { defaultValue: 'Filter by status' })}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as StaffRequestStatus | '');
              setPage(1);
            }}
          >
            <option value="">
              {t('staffRequests.allStatuses', { defaultValue: 'All statuses' })}
            </option>
            <option value="PENDING">
              {t('staffRequests.status.PENDING', { defaultValue: STATUS_FALLBACK.PENDING })}
            </option>
            <option value="IN_PROGRESS">
              {t('staffRequests.status.IN_PROGRESS', {
                defaultValue: STATUS_FALLBACK.IN_PROGRESS,
              })}
            </option>
            <option value="RESOLVED">
              {t('staffRequests.status.RESOLVED', { defaultValue: STATUS_FALLBACK.RESOLVED })}
            </option>
            <option value="REJECTED">
              {t('staffRequests.status.REJECTED', { defaultValue: STATUS_FALLBACK.REJECTED })}
            </option>
          </Select>

          <Select
            aria-label={t('staffRequests.filterPriority', { defaultValue: 'Filter by priority' })}
            value={priority}
            onChange={(event) => {
              setPriority(event.target.value as StaffRequestPriority | '');
              setPage(1);
            }}
          >
            <option value="">
              {t('staffRequests.allPriorities', { defaultValue: 'All priorities' })}
            </option>
            <option value="LOW">
              {t('staffRequests.priority.LOW', { defaultValue: PRIORITY_FALLBACK.LOW })}
            </option>
            <option value="NORMAL">
              {t('staffRequests.priority.NORMAL', { defaultValue: PRIORITY_FALLBACK.NORMAL })}
            </option>
            <option value="HIGH">
              {t('staffRequests.priority.HIGH', { defaultValue: PRIORITY_FALLBACK.HIGH })}
            </option>
            <option value="URGENT">
              {t('staffRequests.priority.URGENT', { defaultValue: PRIORITY_FALLBACK.URGENT })}
            </option>
          </Select>
        </div>

        {error && (
          <p role="alert" className="mb-4 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        {!loading && items.length === 0 ? (
          <EmptyState
            text={t('staffRequests.emptyTitle', { defaultValue: 'No staff requests found' })}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    {t('staffRequests.columns.staff', { defaultValue: 'Staff Member' })}
                  </TableHead>
                  <TableHead>
                    {t('staffRequests.columns.request', { defaultValue: 'Request' })}
                  </TableHead>
                  <TableHead>
                    {t('staffRequests.columns.priority', { defaultValue: 'Priority' })}
                  </TableHead>
                  <TableHead>
                    {t('staffRequests.columns.status', { defaultValue: 'Status' })}
                  </TableHead>
                  <TableHead>
                    {t('staffRequests.columns.createdAt', { defaultValue: 'Submitted' })}
                  </TableHead>
                  <TableHead className="text-right">
                    {t('staffRequests.columns.actions', { defaultValue: 'Actions' })}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="font-semibold text-[var(--text-primary)]">
                        {item.staff?.fullName ?? '—'}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {item.staff?.email ?? '—'}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-md">
                      <div className="font-semibold text-[var(--text-primary)]">{item.title}</div>
                      <div className="text-xs text-[var(--text-muted)]">{item.category}</div>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {item.content}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge tone={PRIORITY_BADGE_TONE[item.priority]}>
                        {t(`staffRequests.priority.${item.priority}`, {
                          defaultValue: PRIORITY_FALLBACK[item.priority],
                        })}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge tone={STATUS_BADGE_TONE[item.status]}>
                        {t(`staffRequests.status.${item.status}`, {
                          defaultValue: STATUS_FALLBACK[item.status],
                        })}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-[var(--text-muted)]">
                      {formatDateTime(item.createdAt, i18n.language)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="secondary" onClick={() => openReplyModal(item)}>
                        {item.adminReply
                          ? t('staffRequests.updateReply', { defaultValue: 'Update Reply' })
                          : t('staffRequests.reply', { defaultValue: 'Reply' })}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
          <span>
            {t('staffRequests.pageOf', {
              page,
              total: Math.max(totalPages, 1),
              defaultValue: `Page ${page} of ${Math.max(totalPages, 1)}`,
            })}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              {t('staffRequests.prev', { defaultValue: 'Previous' })}
            </Button>
            <Button
              variant="secondary"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => prev + 1)}
            >
              {t('staffRequests.next', { defaultValue: 'Next' })}
            </Button>
          </div>
        </div>
      </Panel>

      {selected && (
        <Dialog
          open
          onOpenChange={(nextOpen) => {
            if (!nextOpen && !saving) setSelected(null);
          }}
          size="lg"
          closeLabel={t('staffRequests.close', { defaultValue: 'Close' })}
        >
          <DialogHeader>
            <DialogTitle>{selected.title}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--text-muted)]">
                <span>
                  {selected.staff?.fullName} ({selected.staff?.email}) • {selected.category}
                </span>
                <span>{formatDateTime(selected.createdAt, i18n.language)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text-primary)]">
                {selected.content}
              </p>
            </div>

            <form onSubmit={handleReplySubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  {t('staffRequests.modal.statusLabel', { defaultValue: 'Status' })}
                </label>
                <Select
                  value={replyStatus}
                  onChange={(event) => setReplyStatus(event.target.value as StaffRequestStatus)}
                >
                  <option value="PENDING">
                    {t('staffRequests.status.PENDING', { defaultValue: STATUS_FALLBACK.PENDING })}
                  </option>
                  <option value="IN_PROGRESS">
                    {t('staffRequests.status.IN_PROGRESS', {
                      defaultValue: STATUS_FALLBACK.IN_PROGRESS,
                    })}
                  </option>
                  <option value="RESOLVED">
                    {t('staffRequests.status.RESOLVED', {
                      defaultValue: STATUS_FALLBACK.RESOLVED,
                    })}
                  </option>
                  <option value="REJECTED">
                    {t('staffRequests.status.REJECTED', {
                      defaultValue: STATUS_FALLBACK.REJECTED,
                    })}
                  </option>
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  {t('staffRequests.modal.replyLabel', { defaultValue: 'Admin Reply' })}
                </label>
                <Textarea
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  placeholder={t('staffRequests.modal.replyPlaceholder', {
                    defaultValue: 'Enter your response or resolution notes for the staff member...',
                  })}
                  rows={4}
                  maxLength={4000}
                  required
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => setSelected(null)}
                >
                  {t('staffRequests.modal.cancel', { defaultValue: 'Cancel' })}
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving
                    ? t('staffRequests.modal.saving', { defaultValue: 'Saving...' })
                    : t('staffRequests.modal.save', { defaultValue: 'Save Reply' })}
                </Button>
              </DialogFooter>
            </form>
          </div>
        </Dialog>
      )}
    </div>
  );
}
