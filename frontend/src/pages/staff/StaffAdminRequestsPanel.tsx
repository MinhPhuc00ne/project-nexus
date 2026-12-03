import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquarePlus, RefreshCw, Send } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  FormField,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '../../components/ui';
import { getIntlLocale } from '../../i18n/config';
import { toUserErrorMessage } from '@/lib/apiErrors';
import {
  createStaffRequest,
  listMyStaffRequests,
  type StaffRequestItem,
  type StaffRequestPriority,
  type StaffRequestStatus,
} from '@/features/staff/services/staffRequests';

const PAGE_SIZE = 10;

const STATUS_BADGE_CLASS: Record<StaffRequestStatus, string> = {
  PENDING:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
  IN_PROGRESS:
    'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300',
  RESOLVED:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
  REJECTED:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300',
};

const PRIORITY_BADGE_CLASS: Record<StaffRequestPriority, string> = {
  LOW: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300',
  NORMAL:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
  HIGH: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300',
  URGENT:
    'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
};

function formatTimestamp(value: string | null, locale: string): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(locale);
}

export default function StaffAdminRequestsPanel({ notify }: { notify: (message: string) => void }) {
  const { t, i18n } = useTranslation('staff');
  const locale = getIntlLocale(i18n.language);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Escalation');
  const [priority, setPriority] = useState<StaffRequestPriority>('NORMAL');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [statusFilter, setStatusFilter] = useState<StaffRequestStatus | ''>('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<StaffRequestItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const response = await listMyStaffRequests({
        status: statusFilter,
        page,
        limit: PAGE_SIZE,
      });
      setItems(response.items);
      setTotal(response.total);
      setTotalPages(Math.max(1, response.totalPages));
    } catch (error) {
      setListError(toUserErrorMessage(error, t('requests.loadError')));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, t]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');

    const trimmedTitle = title.trim();
    const trimmedCategory = category.trim();
    const trimmedContent = content.trim();

    if (trimmedTitle.length < 3 || trimmedCategory.length < 2 || trimmedContent.length < 5) {
      setFormError(t('requests.validationError'));
      return;
    }

    setSubmitting(true);
    try {
      await createStaffRequest({
        title: trimmedTitle,
        category: trimmedCategory,
        priority,
        content: trimmedContent,
      });
      setTitle('');
      setContent('');
      setPriority('NORMAL');
      setPage(1);
      notify(t('requests.submitSuccess'));
      await loadRequests();
    } catch (error) {
      setFormError(toUserErrorMessage(error, t('requests.submitError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)]">
      <Card className="h-fit p-5">
        <div className="mb-4 flex items-center gap-2">
          <MessageSquarePlus size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t('requests.formTitle')}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label={t('requests.fields.title')} required>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t('requests.placeholders.title')}
              maxLength={200}
              required
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label={t('requests.fields.category')} required>
              <Select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="Escalation">{t('requests.categories.escalation')}</option>
                <option value="Policy">{t('requests.categories.policy')}</option>
                <option value="Technical">{t('requests.categories.technical')}</option>
                <option value="Access">{t('requests.categories.access')}</option>
                <option value="Other">{t('requests.categories.other')}</option>
              </Select>
            </FormField>

            <FormField label={t('requests.fields.priority')} required>
              <Select
                value={priority}
                onChange={(event) => setPriority(event.target.value as StaffRequestPriority)}
              >
                <option value="LOW">{t('requests.priority.LOW')}</option>
                <option value="NORMAL">{t('requests.priority.NORMAL')}</option>
                <option value="HIGH">{t('requests.priority.HIGH')}</option>
                <option value="URGENT">{t('requests.priority.URGENT')}</option>
              </Select>
            </FormField>
          </div>

          <FormField label={t('requests.fields.content')} required>
            <Textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={t('requests.placeholders.content')}
              rows={5}
              maxLength={4000}
              required
            />
          </FormField>

          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="w-full gap-2">
            <Send size={15} aria-hidden="true" />
            {submitting ? t('requests.submitting') : t('requests.submitButton')}
          </Button>
        </form>
      </Card>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {t('requests.listTitle')}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {t('requests.listCount', { count: total })}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Select
              aria-label={t('requests.filterStatus')}
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StaffRequestStatus | '');
                setPage(1);
              }}
              className="w-40"
            >
              <option value="">{t('requests.allStatuses')}</option>
              <option value="PENDING">{t('requests.status.PENDING')}</option>
              <option value="IN_PROGRESS">{t('requests.status.IN_PROGRESS')}</option>
              <option value="RESOLVED">{t('requests.status.RESOLVED')}</option>
              <option value="REJECTED">{t('requests.status.REJECTED')}</option>
            </Select>

            <Button
              type="button"
              variant="secondary"
              onClick={() => void loadRequests()}
              disabled={loading}
              aria-label={t('requests.refresh')}
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            </Button>
          </div>
        </div>

        {listError && (
          <p role="alert" className="mb-4 text-xs font-medium text-rose-600 dark:text-rose-400">
            {listError}
          </p>
        )}

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<MessageSquarePlus size={28} aria-hidden="true" />}
            title={t('requests.emptyTitle')}
            description={t('requests.emptyDescription')}
          />
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">{item.title}</h3>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {item.category} • {formatTimestamp(item.createdAt, locale)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_BADGE_CLASS[item.priority]}`}
                    >
                      {t(`requests.priority.${item.priority}`)}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_CLASS[item.status]}`}
                    >
                      {t(`requests.status.${item.status}`)}
                    </span>
                  </div>
                </div>

                <p className="mt-2.5 whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.content}
                </p>

                {item.adminReply && (
                  <div className="mt-3 rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                      <span>
                        {t('requests.adminReplyLabel', {
                          name: item.repliedBy?.fullName || t('requests.adminFallback'),
                        })}
                      </span>
                      <span className="font-normal opacity-80">
                        {formatTimestamp(item.repliedAt, locale)}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-xs text-emerald-900 dark:text-emerald-100">
                      {item.adminReply}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-[var(--border-default)] pt-3 text-xs text-[var(--text-muted)]">
            <span>{t('requests.pageOf', { page, totalPages })}</span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={page <= 1 || loading}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              >
                {t('requests.prev')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((prev) => prev + 1)}
              >
                {t('requests.next')}
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
