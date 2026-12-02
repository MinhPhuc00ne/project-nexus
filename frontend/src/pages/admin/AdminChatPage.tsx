import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ClipboardList, MessageCircle, Plus, RefreshCw, ShieldAlert } from 'lucide-react';
import { Checkbox } from '../../components/ui/checkbox';
import { Dialog, DialogHeader, DialogTitle } from '../../components/ui/dialog';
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
import { formatShortCode } from '../../lib/formatters';
import {
  auditAdminChatConversation,
  cancelSellerAutoReply,
  createSystemAutoReply,
  getAdminAutoReplyHistory,
  listAdminAutoReplies,
  listAdminChatConversations,
} from '@/features/admin/services/adminChat';
import type {
  AdminAutoReply,
  AdminAutoReplyHistory,
  AdminAutoReplyPage,
  AdminAutoReplyScope,
  AdminAutoReplyStatus,
  AdminAutoReplyTrigger,
  AdminChatAuditPage,
  AdminChatConversation,
  AdminChatConversationPage,
} from '@/features/admin/types/admin-chat.types';

const TRIGGER_KEYS: AdminAutoReplyTrigger[] = ['WELCOME', 'OFFLINE', 'KEYWORD', 'DEFAULT'];

const formatDateTime = (value: string | null | undefined, language: string) =>
  value
    ? new Intl.DateTimeFormat(getIntlLocale(language), {
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(value))
    : '—';
const errorText = (cause: unknown, fallback: string) => toUserErrorMessage(cause, fallback);

function Pager({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  const { t } = useTranslation('admin');
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
      <span>{t('chat.pager.pageOf', { page, total: Math.max(totalPages, 1) })}</span>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          {t('chat.pager.prev')}
        </Button>
        <Button
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          {t('chat.pager.next')}
        </Button>
      </div>
    </div>
  );
}

function Overlay({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const { t } = useTranslation('admin');
  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      size="lg"
      closeLabel={t('chat.close')}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>
    </Dialog>
  );
}

function AutoReplyPanel() {
  const { t, i18n } = useTranslation('admin');
  const toast = useToast();
  const [scope, setScope] = useState<'' | AdminAutoReplyScope>('');
  const [status, setStatus] = useState<'' | AdminAutoReplyStatus>('');
  const [shopId, setShopId] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<AdminAutoReplyPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [triggerType, setTriggerType] = useState<AdminAutoReplyTrigger>('WELCOME');
  const [name, setName] = useState('');
  const [keyword, setKeyword] = useState('');
  const [content, setContent] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<AdminAutoReply | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [history, setHistory] = useState<AdminAutoReplyHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void listAdminAutoReplies(
      {
        page,
        limit: 10,
        scope: scope || undefined,
        status: status || undefined,
        shopId: shopId.trim() || undefined,
      },
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult(data);
          if (page > Math.max(1, data.pagination.totalPages))
            setPage(Math.max(1, data.pagination.totalPages));
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setResult(null);
          setError(errorText(cause, t('chat.errors.loadReplies')));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, scope, status, shopId, revision, t]);

  async function submitCreate(event: FormEvent) {
    event.preventDefault();
    if (!content.trim() || (triggerType === 'KEYWORD' && !keyword.trim())) return;
    setSaving(true);
    setActionError('');
    try {
      await createSystemAutoReply({
        name: name.trim() || undefined,
        triggerType,
        keyword: triggerType === 'KEYWORD' ? keyword.trim() : undefined,
        content: content.trim(),
        isActive,
      });
      setName('');
      setKeyword('');
      setContent('');
      setTriggerType('WELCOME');
      setIsActive(true);
      setPage(1);
      setRevision((value) => value + 1);
      toast.success(t('chat.toasts.created'));
    } catch (cause) {
      setActionError(errorText(cause, t('chat.errors.createReply')));
    } finally {
      setSaving(false);
    }
  }

  async function submitCancel(event: FormEvent) {
    event.preventDefault();
    if (!cancelTarget || cancelReason.trim().length < 1 || saving) return;
    setSaving(true);
    setActionError('');
    try {
      await cancelSellerAutoReply(cancelTarget.id, cancelReason.trim());
      setCancelTarget(null);
      setCancelReason('');
      setRevision((value) => value + 1);
      toast.success(t('chat.toasts.locked'));
    } catch (cause) {
      setActionError(errorText(cause, t('chat.errors.lockReply')));
    } finally {
      setSaving(false);
    }
  }

  async function showHistory(reply: AdminAutoReply) {
    setHistoryLoading(true);
    setActionError('');
    try {
      const response = await getAdminAutoReplyHistory(reply.id);
      setHistory(response.data);
    } catch (cause) {
      setActionError(errorText(cause, t('chat.errors.loadHistory')));
    } finally {
      setHistoryLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <Panel
        title={t('chat.create.title')}
        subtitle={t('chat.create.subtitle')}
        icon={<Plus size={18} aria-hidden="true" />}
      >
        <form className="grid gap-3 md:grid-cols-2" onSubmit={(event) => void submitCreate(event)}>
          <label className="grid gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            {t('chat.create.nameLabel')}
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              placeholder={t('chat.create.namePlaceholder')}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            {t('chat.create.triggerLabel')}
            <Select
              value={triggerType}
              onChange={(event) => setTriggerType(event.target.value as AdminAutoReplyTrigger)}
            >
              {TRIGGER_KEYS.map((key) => (
                <option key={key} value={key}>
                  {t(`chat.triggers.${key}`)}
                </option>
              ))}
            </Select>
          </label>
          {triggerType === 'KEYWORD' && (
            <label className="grid gap-1.5 text-xs font-medium text-[var(--text-secondary)] md:col-span-2">
              {t('chat.create.keywordLabel')}
              <Input
                required
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                maxLength={100}
              />
            </label>
          )}
          <label className="grid gap-1.5 text-xs font-medium text-[var(--text-secondary)] md:col-span-2">
            {t('chat.create.contentLabel')}
            <Textarea
              required
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={1000}
              rows={3}
              placeholder={t('chat.create.contentPlaceholder')}
            />
          </label>
          <div>
            <Checkbox
              label={t('chat.create.activateNow')}
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
          </div>
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saving || !content.trim() || (triggerType === 'KEYWORD' && !keyword.trim())}
            >
              <Plus size={14} aria-hidden="true" /> {t('chat.create.submit')}
            </Button>
          </div>
          {actionError && !cancelTarget && !history && (
            <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 md:col-span-2">
              {actionError}
            </p>
          )}
        </form>
      </Panel>

      <Panel
        title={t('chat.list.title')}
        subtitle={t('chat.list.subtitle')}
        icon={<MessageCircle size={18} aria-hidden="true" />}
        action={
          <Button
            variant="secondary"
            disabled={loading}
            onClick={() => setRevision((value) => value + 1)}
          >
            <RefreshCw size={14} aria-hidden="true" /> {t('chat.refresh')}
          </Button>
        }
      >
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          <Select
            aria-label={t('chat.list.scopeAria')}
            value={scope}
            onChange={(event) => {
              setScope(event.target.value as '' | AdminAutoReplyScope);
              setPage(1);
            }}
            className="text-xs"
          >
            <option value="">{t('chat.list.allScopes')}</option>
            <option value="SYSTEM">{t('chat.list.systemScope')}</option>
            <option value="SHOP">{t('chat.list.shopScope')}</option>
          </Select>
          <Select
            aria-label={t('chat.list.statusAria')}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as '' | AdminAutoReplyStatus);
              setPage(1);
            }}
            className="text-xs"
          >
            <option value="">{t('chat.list.allStatuses')}</option>
            <option value="ACTIVE">{t('chat.list.activeStatus')}</option>
            <option value="CANCELLED_BY_ADMIN">{t('chat.list.lockedStatus')}</option>
          </Select>
          <Input
            aria-label={t('chat.list.shopIdAria')}
            value={shopId}
            onChange={(event) => {
              setShopId(event.target.value);
              setPage(1);
            }}
            placeholder={t('chat.list.shopIdPlaceholder')}
            className="text-xs"
          />
        </div>
        {loading ? (
          <p role="status" className="py-10 text-center text-sm text-[var(--text-muted)]">
            {t('chat.list.loading')}
          </p>
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {error}
            <div className="mt-3">
              <Button variant="secondary" onClick={() => setRevision((value) => value + 1)}>
                {t('chat.retry')}
              </Button>
            </div>
          </div>
        ) : !result?.items.length ? (
          <EmptyState text={t('chat.list.empty')} />
        ) : (
          <>
            <div className="space-y-3">
              {result.items.map((reply) => (
                <article
                  key={reply.id}
                  className="rounded-xl border border-[var(--border-default)] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-[var(--text-primary)]">
                          {reply.name || t('chat.list.defaultName')}
                        </h3>
                        <Badge tone={reply.scope === 'SYSTEM' ? 'blue' : 'amber'}>
                          {reply.scope === 'SYSTEM'
                            ? t('chat.list.systemScope')
                            : t('chat.list.shopScope')}
                        </Badge>
                        <Badge tone={reply.status === 'ACTIVE' ? 'green' : 'red'}>
                          {reply.status === 'ACTIVE'
                            ? t('chat.list.activeStatus')
                            : t('chat.list.lockedStatus')}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs tabular-nums text-[var(--text-muted)]">
                        {t(`chat.triggers.${reply.triggerType}`)}
                        {reply.keyword ? ` · ${reply.keyword}` : ''} ·{' '}
                        {t('chat.list.createdAt', {
                          time: formatDateTime(reply.createdAt, i18n.language),
                        })}
                      </p>
                      {reply.shop && (
                        <p className="mt-1 break-all text-xs tabular-nums text-[var(--text-muted)]">
                          {t('chat.list.shopPrefix')} {reply.shop.fullName} · {reply.shop.email} ·{' '}
                          {formatShortCode(reply.shop.id, 'SHP')}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {reply.status === 'CANCELLED_BY_ADMIN' && (
                        <Button
                          variant="secondary"
                          disabled={historyLoading}
                          onClick={() => void showHistory(reply)}
                        >
                          <ClipboardList size={14} aria-hidden="true" /> {t('chat.list.historyBtn')}
                        </Button>
                      )}
                      {reply.scope === 'SHOP' && reply.status === 'ACTIVE' && (
                        <Button
                          variant="danger"
                          onClick={() => {
                            setCancelTarget(reply);
                            setActionError('');
                          }}
                        >
                          <ShieldAlert size={14} aria-hidden="true" /> {t('chat.list.lockBtn')}
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap rounded-lg bg-[var(--bg-elevated)] p-3 text-sm leading-6 text-[var(--text-secondary)]">
                    {reply.content}
                  </p>
                </article>
              ))}
            </div>
            <Pager
              page={result.pagination.page}
              totalPages={result.pagination.totalPages}
              onChange={setPage}
            />
          </>
        )}
      </Panel>
      {cancelTarget && (
        <Overlay
          title={t('chat.lockModal.title')}
          onClose={() => {
            setCancelTarget(null);
            setActionError('');
          }}
        >
          <p className="mb-3 text-sm tabular-nums text-[var(--text-secondary)]">
            {cancelTarget.name || t('chat.list.defaultName')} ·{' '}
            {cancelTarget.shop?.fullName || formatShortCode(cancelTarget.shopId, 'SHP')}
          </p>
          <form onSubmit={(event) => void submitCancel(event)}>
            <label className="grid gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              {t('chat.lockModal.reasonLabel')}
              <Textarea
                autoFocus
                required
                maxLength={500}
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
                rows={3}
              />
            </label>
            {actionError && (
              <p role="alert" className="mt-2 text-xs text-rose-700 dark:text-rose-300">
                {actionError}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setCancelTarget(null)}>
                {t('chat.cancel')}
              </Button>
              <Button type="submit" variant="danger" disabled={saving || !cancelReason.trim()}>
                {saving ? t('chat.saving') : t('chat.lockModal.confirm')}
              </Button>
            </div>
          </form>
        </Overlay>
      )}
      {history && (
        <Overlay title={t('chat.historyModal.title')} onClose={() => setHistory(null)}>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[var(--text-muted)]">{t('chat.historyModal.status')}</dt>
              <dd className="mt-1 font-medium text-[var(--text-primary)]">
                {history.status === 'ACTIVE'
                  ? t('chat.list.activeStatus')
                  : t('chat.historyModal.lockedByAdmin')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">
                {t('chat.historyModal.lockedAt')}
              </dt>
              <dd className="mt-1 font-medium tabular-nums text-[var(--text-primary)]">
                {formatDateTime(history.cancelledAt, i18n.language)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">{t('chat.historyModal.actor')}</dt>
              <dd className="mt-1 font-medium text-[var(--text-primary)]">
                {history.cancelledBy?.fullName || '—'}{' '}
                {history.cancelledBy?.email ? `(${history.cancelledBy.email})` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">{t('chat.historyModal.shop')}</dt>
              <dd className="mt-1 font-medium text-[var(--text-primary)]">
                {history.shop?.fullName || t('chat.list.systemScope')}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--text-muted)]">{t('chat.historyModal.reason')}</dt>
              <dd className="mt-1 whitespace-pre-wrap text-[var(--text-secondary)]">
                {history.cancelReason || t('chat.historyModal.noReason')}
              </dd>
            </div>
          </dl>
        </Overlay>
      )}
    </div>
  );
}

function ConversationAuditPanel() {
  const { t, i18n } = useTranslation('admin');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<AdminChatConversationPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<AdminChatConversation | null>(null);
  const [audit, setAudit] = useState<AdminChatAuditPage | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void listAdminChatConversations({ page, limit: 10, type: type || undefined }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setResult(null);
          setError(errorText(cause, t('chat.errors.loadConversations')));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, type, revision, t]);

  async function openAudit(conversation: AdminChatConversation) {
    setSelected(conversation);
    setAudit(null);
    setAuditError('');
    setAuditLoading(true);
    try {
      const response = await auditAdminChatConversation(conversation.id, { limit: 50 });
      setAudit(response.data);
    } catch (cause) {
      setAuditError(errorText(cause, t('chat.errors.loadAudit')));
    } finally {
      setAuditLoading(false);
    }
  }

  const participantNames = (conversation: AdminChatConversation) =>
    [conversation.participant1?.fullName, conversation.participant2?.fullName]
      .filter(Boolean)
      .join(' · ') ||
    conversation.title ||
    t('chat.audit.fallbackTitle');
  return (
    <Panel
      title={t('chat.audit.title')}
      subtitle={t('chat.audit.subtitle')}
      icon={<ClipboardList size={18} aria-hidden="true" />}
      action={
        <Button
          variant="secondary"
          disabled={loading}
          onClick={() => setRevision((value) => value + 1)}
        >
          <RefreshCw size={14} aria-hidden="true" /> {t('chat.refresh')}
        </Button>
      }
    >
      <div className="mb-4 flex justify-end">
        <Select
          aria-label={t('chat.audit.filterAria')}
          value={type}
          onChange={(event) => {
            setType(event.target.value);
            setPage(1);
          }}
          containerClassName="w-full sm:max-w-xs"
          className="text-xs"
        >
          <option value="">{t('chat.audit.allTypes')}</option>
          <option value="STAFF_BUYER">{t('chat.audit.types.STAFF_BUYER')}</option>
          <option value="STAFF_SELLER">{t('chat.audit.types.STAFF_SELLER')}</option>
          <option value="SUPPORT_TICKET">{t('chat.audit.types.SUPPORT_TICKET')}</option>
          <option value="BUYER_SELLER">{t('chat.audit.types.BUYER_SELLER')}</option>
        </Select>
      </div>
      {loading ? (
        <p role="status" className="py-10 text-center text-sm text-[var(--text-muted)]">
          {t('chat.audit.loading')}
        </p>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {error}
          <div className="mt-3">
            <Button variant="secondary" onClick={() => setRevision((value) => value + 1)}>
              {t('chat.retry')}
            </Button>
          </div>
        </div>
      ) : !result?.items.length ? (
        <EmptyState text={t('chat.audit.empty')} />
      ) : (
        <>
          <Table className="min-w-[680px] text-left text-xs">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-auto px-3 py-2 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]">
                  {t('chat.audit.columns.participants')}
                </TableHead>
                <TableHead className="h-auto px-3 py-2 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]">
                  {t('chat.audit.columns.type')}
                </TableHead>
                <TableHead className="h-auto px-3 py-2 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]">
                  {t('chat.audit.columns.updated')}
                </TableHead>
                <TableHead className="h-auto px-3 py-2 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]">
                  {t('chat.audit.columns.lastMessage')}
                </TableHead>
                <TableHead className="h-auto px-3 py-2" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((conversation) => (
                <TableRow key={conversation.id}>
                  <TableCell className="px-3 py-3">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {participantNames(conversation)}
                    </p>
                    <p className="mt-1 break-all text-[10px] tabular-nums text-[var(--text-muted)]">
                      {formatShortCode(conversation.id, 'CHT')}
                    </p>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <Badge tone="gray">{conversation.type}</Badge>
                  </TableCell>
                  <TableCell className="px-3 py-3 tabular-nums text-[var(--text-muted)]">
                    {formatDateTime(conversation.updatedAt, i18n.language)}
                  </TableCell>
                  <TableCell className="max-w-64 truncate px-3 py-3 text-[var(--text-secondary)]">
                    {conversation.lastMessage || t('chat.audit.noMessage')}
                  </TableCell>
                  <TableCell className="px-3 py-3 text-right">
                    <Button variant="secondary" onClick={() => void openAudit(conversation)}>
                      {t('chat.audit.viewAudit')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager
            page={result.pagination.page}
            totalPages={result.pagination.totalPages}
            onChange={setPage}
          />
        </>
      )}
      {selected && (
        <Overlay title={t('chat.audit.modalTitle')} onClose={() => setSelected(null)}>
          <div className="mb-4 rounded-xl bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
            <p className="font-semibold text-[var(--text-primary)]">{participantNames(selected)}</p>
            <p className="mt-1 break-all tabular-nums">
              {t('chat.audit.conversationId', { id: formatShortCode(selected.id, 'CHT') })}
            </p>
          </div>
          {auditLoading ? (
            <p role="status" className="py-8 text-center text-sm text-[var(--text-muted)]">
              {t('chat.audit.loadingLog')}
            </p>
          ) : auditError ? (
            <div
              role="alert"
              className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
            >
              {auditError}
              <div className="mt-3">
                <Button variant="secondary" onClick={() => void openAudit(selected)}>
                  {t('chat.retry')}
                </Button>
              </div>
            </div>
          ) : !audit?.messages.length ? (
            <EmptyState text={t('chat.audit.emptyMessages')} />
          ) : (
            <div className="max-h-[55dvh] space-y-3 overflow-y-auto">
              {[...audit.messages].reverse().map((message) => (
                <article
                  key={message.id}
                  className="rounded-xl border border-[var(--border-default)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {message.sender?.fullName || t('chat.audit.fallbackSender')}
                      </span>
                      <span className="ml-2 text-xs text-[var(--text-muted)]">
                        {message.sender?.role || '—'}
                        {message.sender?.email ? ` · ${message.sender.email}` : ''}
                      </span>
                    </div>
                    <time className="text-[10px] tabular-nums text-[var(--text-muted)]">
                      {formatDateTime(message.createdAt, i18n.language)}
                    </time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--text-secondary)]">
                    {message.body}
                  </p>
                  {message.attachments?.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {message.attachments.map((url) => (
                        <li key={url}>
                          <a
                            className="break-all text-xs text-[var(--color-primary)] underline"
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {url}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}
        </Overlay>
      )}
    </Panel>
  );
}

export default function AdminChatPage() {
  const { t } = useTranslation('admin');
  const [tab, setTab] = useState<'replies' | 'audit'>('replies');
  return (
    <main className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {t('chat.title')}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{t('chat.subtitle')}</p>
      </header>
      <div role="tablist" aria-label={t('chat.tablistAria')} className="flex flex-wrap gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'replies'}
          onClick={() => setTab('replies')}
          className={`min-h-11 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors sm:min-h-10 ${
            tab === 'replies'
              ? 'bg-[var(--color-primary)] text-white'
              : 'border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          {t('chat.tabs.replies')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'audit'}
          onClick={() => setTab('audit')}
          className={`min-h-11 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors sm:min-h-10 ${
            tab === 'audit'
              ? 'bg-[var(--color-primary)] text-white'
              : 'border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          {t('chat.tabs.audit')}
        </button>
      </div>
      {tab === 'replies' ? <AutoReplyPanel /> : <ConversationAuditPanel />}
    </main>
  );
}
