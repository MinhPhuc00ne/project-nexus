import { ChevronLeft, ChevronRight, Mail, ShieldBan, UserPlus } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { inviteStaff, lockUser, unlockUser } from '@/features/admin/services/admin';
import type {
  AdminUser,
  AdminUserRole,
  AdminUserStatus,
} from '@/features/account/types/user.types';
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from '../../ui/dialog';
import { Input } from '../../ui/input';
import { Select } from '../../ui/select';
import { Textarea } from '../../ui/textarea';
import { Badge, Button, EmptyState, Panel, SearchInput } from '../shared/AdminUI';
import { toUserErrorMessage } from '../../../lib/apiErrors';
import type { AdminTabProps } from '../shared/adminTypes';
import { useAdminUsers } from './useAdminUsers';
import UserAccountDetail from './UserAccountDetail';

export function StaffInvite({ actions }: AdminTabProps) {
  const { t } = useTranslation('admin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [assignedEmail, setAssignedEmail] = useState('');
  const inFlight = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    if (!name.trim()) {
      setError(t('users.invite.nameRequiredErr'));
      return;
    }
    inFlight.current = true;
    setPending(true);
    setError('');
    setAssignedEmail('');
    try {
      const result = await inviteStaff({
        fullName: name.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim() || undefined,
      });
      setAssignedEmail(result.assignedEmail);
      actions.notify(result.message);
      setName('');
      setEmail('');
      setPhoneNumber('');
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('users.invite.sendErr')));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  return (
    <Panel
      title={t('users.invite.title')}
      subtitle={t('users.invite.subtitle')}
      icon={<UserPlus size={19} aria-hidden="true" />}
    >
      <p className="mb-4 rounded-lg bg-[var(--color-primary)]/10 p-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
        {t('users.invite.hint')}
      </p>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-[11px] font-medium text-[var(--text-primary)]">
          {t('users.invite.emailLabel')}
          <Input
            required
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t('users.invite.emailPlaceholder')}
            className="mt-1.5 bg-[var(--bg-elevated)] text-xs"
          />
        </label>
        <div className="grid gap-3">
          <label className="text-[11px] font-medium text-[var(--text-primary)]">
            {t('users.invite.fullNameLabel')}
            <Input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t('users.invite.fullNamePlaceholder')}
              className="mt-1.5 bg-[var(--bg-elevated)] text-xs"
            />
          </label>
        </div>
        <label className="block text-[11px] font-medium text-[var(--text-primary)]">
          {t('users.invite.phoneLabel')}
          <Input
            type="tel"
            value={phoneNumber}
            onChange={(event) => setPhoneNumber(event.target.value)}
            className="mt-1.5 bg-[var(--bg-elevated)] text-xs"
          />
        </label>
        {error && (
          <p role="alert" className="text-xs text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending} className="w-full">
          <Mail size={16} aria-hidden="true" />
          {pending ? t('users.invite.sending') : t('users.invite.submit')}
        </Button>
      </form>
      {assignedEmail && (
        <p role="status" className="mt-4 break-all text-xs text-[var(--color-primary)]">
          {t('users.invite.assignedPrefix')}
          <b>{assignedEmail}</b>
          {t('users.invite.assignedSuffix')}
        </p>
      )}
    </Panel>
  );
}

const ADMIN_USER_ROLES: readonly AdminUserRole[] = ['BUYER', 'SELLER', 'SUPPORT_STAFF', 'ADMIN'];

// Both the Users page and Overview preview use live data from the backend.
export function UserSecurity({ actions, preview = false }: AdminTabProps & { preview?: boolean }) {
  const { t } = useTranslation('admin');
  const { search, setSearch, query, setQuery, result, loading, error, refresh } =
    useAdminUsers(preview);
  const [target, setTarget] = useState<AdminUser | null>(null);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);

  return (
    <Panel
      title={t('users.security.title')}
      subtitle={t('users.security.subtitle')}
      icon={<ShieldBan size={19} aria-hidden="true" />}
      className={
        preview
          ? ''
          : 'flex h-[clamp(24rem,calc(100dvh-17rem),42rem)] flex-col [&>div:first-child]:shrink-0'
      }
    >
      <div className="mb-4 flex shrink-0 flex-wrap gap-2">
        <div className="min-w-48 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('users.security.searchPlaceholder')}
          />
        </div>
        {!preview && (
          <>
            <Select
              aria-label={t('users.security.roleAria')}
              containerClassName="w-auto min-w-36"
              value={query.role ?? ''}
              onChange={(event) =>
                setQuery((current) => ({
                  ...current,
                  role: (event.target.value || undefined) as AdminUserRole | undefined,
                  page: 1,
                }))
              }
              className="bg-[var(--bg-elevated)] text-xs"
            >
              <option value="">{t('users.security.allRoles')}</option>
              {ADMIN_USER_ROLES.map((value) => (
                <option key={value} value={value}>
                  {t(`roles.${value}`)}
                </option>
              ))}
            </Select>
            <Select
              aria-label={t('users.security.statusAria')}
              containerClassName="w-auto min-w-36"
              value={query.status ?? 'ALL'}
              onChange={(event) =>
                setQuery((current) => ({
                  ...current,
                  status: event.target.value as AdminUserStatus,
                  page: 1,
                }))
              }
              className="bg-[var(--bg-elevated)] text-xs"
            >
              <option value="ALL">{t('users.security.allStatuses')}</option>
              <option value="ACTIVE">{t('users.security.activeStatus')}</option>
              <option value="LOCKED">{t('users.security.lockedStatus')}</option>
            </Select>
          </>
        )}
      </div>
      {loading && (
        <p role="status" className="py-8 text-center text-xs text-[var(--text-muted)]">
          {t('users.security.loading')}
        </p>
      )}
      {error && (
        <div role="alert" className="space-y-3 py-4 text-xs text-red-700 dark:text-red-300">
          <p>{error}</p>
          <Button variant="secondary" onClick={refresh}>
            {t('users.security.retry')}
          </Button>
        </div>
      )}
      {!loading && !error && (
        <div
          role="region"
          aria-label={t('users.security.listAria')}
          tabIndex={preview ? undefined : 0}
          className={
            preview
              ? 'space-y-2'
              : 'min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-2 [scrollbar-gutter:stable]'
          }
        >
          {result?.items.map((user) => (
            <article
              key={user.id}
              className="flex flex-wrap items-center gap-3 rounded-xl bg-[var(--bg-elevated)] p-3"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-xs font-bold text-[var(--color-primary)]">
                {(user.fullName || user.email).charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="break-words text-xs font-semibold text-[var(--text-primary)]">
                    {user.fullName || user.email}
                  </p>
                  <Badge>{t(`roles.${user.role}`)}</Badge>
                  <Badge tone={user.isLocked ? 'red' : 'green'}>
                    {user.isLocked
                      ? t('users.security.lockedBadge')
                      : t('users.security.activeBadge')}
                  </Badge>
                </div>
                <p className="mt-1 break-all text-xs text-[var(--text-secondary)]">{user.email}</p>
                <p className="mt-1 text-[10px] leading-relaxed tabular-nums text-[var(--text-muted)]">
                  {user.phoneNumber || t('users.security.noPhone')} •{' '}
                  {user.isVerified ? t('users.security.verified') : t('users.security.unverified')}
                </p>
              </div>
              <Button variant="secondary" onClick={() => setDetailUserId(user.id)}>
                {t('users.security.viewDetails')}
              </Button>
              {user.role !== 'ADMIN' && (
                <Button
                  variant={user.isLocked ? 'secondary' : 'danger'}
                  onClick={() => setTarget(user)}
                >
                  {user.isLocked ? t('users.security.unlockBtn') : t('users.security.lockBtn')}
                </Button>
              )}
            </article>
          ))}
          {result?.items.length === 0 && <EmptyState text={t('users.security.empty')} />}
        </div>
      )}
      {!loading && !error && result && !preview && (
        <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
          <span>
            {t('users.security.pagination', {
              total: result.total,
              page: result.page,
              totalPages: Math.max(1, result.totalPages),
            })}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={result.page <= 1}
              aria-label={t('users.security.prevPageAria')}
              onClick={() => setQuery((current) => ({ ...current, page: result.page - 1 }))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              disabled={result.page >= result.totalPages}
              aria-label={t('users.security.nextPageAria')}
              onClick={() => setQuery((current) => ({ ...current, page: result.page + 1 }))}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
      {detailUserId && (
        <UserAccountDetail
          key={detailUserId}
          userId={detailUserId}
          onClose={() => setDetailUserId(null)}
        />
      )}
      {target && (
        <UserStatusDialog
          key={target.id}
          user={target}
          onClose={() => setTarget(null)}
          onSuccess={(message) => {
            setTarget(null);
            actions.notify(message);
            refresh();
          }}
        />
      )}
    </Panel>
  );
}

function UserStatusDialog({
  user,
  onClose,
  onSuccess,
}: {
  user: AdminUser;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const { t } = useTranslation('admin');
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const title = user.isLocked
    ? t('users.statusDialog.unlockTitle')
    : t('users.statusDialog.lockTitle');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError('');
    try {
      const result = await (user.isLocked ? unlockUser : lockUser)(
        user.id,
        reason.trim() || undefined,
      );
      onSuccess(result.message);
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('users.statusDialog.updateErr')));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !inFlight.current) onClose();
      }}
      closeOnEsc={!pending}
      closeOnOverlay={!pending}
      showCloseButton={!pending}
      size="md"
    >
      <DialogHeader>
        <DialogTitle className="text-[var(--color-primary)]">{title}?</DialogTitle>
      </DialogHeader>
      <form onSubmit={submit}>
        <div className="space-y-4 px-6 py-4">
          <p className="break-all text-sm text-[var(--text-secondary)]">
            {user.fullName} • {user.email}
          </p>
          <label className="block text-xs font-medium text-[var(--text-primary)]">
            {t('users.statusDialog.reasonLabel')}
            <Textarea
              autoFocus
              maxLength={500}
              disabled={pending}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-2 min-h-24 text-sm"
            />
          </label>
          {error && (
            <p role="alert" className="text-xs text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={pending} onClick={onClose}>
            {t('users.statusDialog.cancel')}
          </Button>
          <Button type="submit" variant={user.isLocked ? 'primary' : 'danger'} disabled={pending}>
            {pending ? t('users.statusDialog.processing') : title}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
