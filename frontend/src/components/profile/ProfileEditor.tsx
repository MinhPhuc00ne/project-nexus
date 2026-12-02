import { useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock as LockOutlined, Save as SaveOutlined, User as UserOutlined } from 'lucide-react';
import { Role } from '@nexus/contracts';
import { useLocation } from 'react-router-dom';
import { Button, Card, FormField, Input } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { useAuth } from '../../contexts/AuthContext';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { updateMyProfile, type ProfileChanges } from '@/features/account/services/profile';
import type { UserProfile } from '@/features/account/types/user.types';
import AvatarPicker from './AvatarPicker';
import ChangePasswordModal from './ChangePasswordModal';
import { useToast } from '../ToastNotification';

type ProfileForm = Required<ProfileChanges>;

export default function ProfileEditor({ profile }: { profile: UserProfile }) {
  const { t } = useTranslation('common');
  const { refreshProfile, setProfile } = useAuth();
  const location = useLocation();
  const toast = useToast();
  const baseId = useId();
  const initial = (): ProfileForm => ({
    fullName: profile.fullName,
    phoneNumber: profile.phoneNumber || '',
    avatarUrl: profile.avatarUrl || '',
  });
  const [form, setForm] = useState<ProfileForm>(initial);
  const [savedForm, setSavedForm] = useState<ProfileForm>(initial);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [showChangePassword, setShowChangePassword] = useState(false);
  const locked = useRef(false);
  const seller = profile.role === Role.SELLER;
  const canEdit = profile.role === Role.BUYER || seller;
  const onSellerArea = location.pathname.startsWith('/seller');
  const roleLabel = onSellerArea
    ? t('profileEditor.roleSeller')
    : profile.role === Role.ADMIN
      ? t('profileEditor.roleAdmin')
      : t('profileEditor.roleBuyer');

  async function save(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!canEdit || locked.current || pending) return;
    const normalizedForm: ProfileForm = {
      fullName: form.fullName.trim(),
      phoneNumber: form.phoneNumber.trim(),
      avatarUrl: form.avatarUrl.trim(),
    };
    setError('');
    if (normalizedForm.fullName.length < 2 || normalizedForm.fullName.length > 100) {
      setError(t('profileEditor.nameLengthError'));
      return;
    }
    if (normalizedForm.phoneNumber && !/^\+?[0-9]{9,15}$/.test(normalizedForm.phoneNumber)) {
      setError(t('profileEditor.phoneFormatError'));
      return;
    }
    const changes: ProfileChanges = {};
    if (normalizedForm.fullName !== savedForm.fullName) changes.fullName = normalizedForm.fullName;
    if (normalizedForm.phoneNumber !== savedForm.phoneNumber)
      changes.phoneNumber = normalizedForm.phoneNumber;
    if (avatarFile || normalizedForm.avatarUrl !== savedForm.avatarUrl)
      changes.avatarUrl = normalizedForm.avatarUrl;

    if (Object.keys(changes).length === 0) {
      setError(t('profileEditor.noChangesError'));
      return;
    }

    locked.current = true;
    setPending(true);
    try {
      const saved = await updateMyProfile(changes, password, avatarFile);
      const nextForm = { ...normalizedForm, ...saved };
      setForm(nextForm);
      setSavedForm(nextForm);
      setAvatarFile(null);
      setProfile((current) => (current?.id === profile.id ? { ...current, ...saved } : current));
      await refreshProfile();
      toast.success(t('profileEditor.updateSuccess'));
    } catch (cause) {
      const message = toUserErrorMessage(cause, t('profileEditor.updateFailed'));
      setError(message);
      toast.error(message);
    } finally {
      setPassword('');
      setPending(false);
      locked.current = false;
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-6 flex items-center gap-4 border-b border-[var(--border-default)] pb-5">
        {profile.avatarUrl ? (
          <SafeImage
            src={profile.avatarUrl}
            fallbackSrc={DEFAULT_IMAGE_FALLBACK}
            alt={t('profileEditor.avatarAlt')}
            aspectRatio="square"
            containerClassName="size-14 shrink-0 rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10"
            className="object-cover"
          />
        ) : (
          <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 text-2xl text-[var(--color-primary)]">
            <UserOutlined aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-[var(--text-primary)]">
            {profile.fullName}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--color-primary)]">{roleLabel}</span> ·{' '}
            {profile.email}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {t('profileEditor.avatarNote')}
          </p>
        </div>
      </div>

      {!canEdit && (
        <p className="mb-5 rounded-md border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 p-3.5 text-xs text-[var(--text-primary)]">
          {t('profileEditor.readOnlyNotice')}
        </p>
      )}

      <form onSubmit={(event) => void save(event)} className="space-y-5" aria-busy={pending}>
        <fieldset disabled={pending || !canEdit} className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={t('profileEditor.fullNameLabel')}
            htmlFor={`${baseId}-full-name`}
            required
          >
            <Input
              id={`${baseId}-full-name`}
              required
              maxLength={100}
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
              autoComplete="name"
            />
          </FormField>

          <FormField label={t('profileEditor.phoneLabel')} htmlFor={`${baseId}-phone`}>
            <Input
              id={`${baseId}-phone`}
              type="tel"
              maxLength={16}
              value={form.phoneNumber}
              onChange={(event) => setForm({ ...form, phoneNumber: event.target.value })}
              autoComplete="tel"
              className="tabular-nums"
            />
          </FormField>

          <AvatarPicker savedUrl={form.avatarUrl} file={avatarFile} onChange={setAvatarFile} />
        </fieldset>

        <FormField
          label={t('profileEditor.emailLabel')}
          htmlFor={`${baseId}-email`}
          helperText={t('profileEditor.emailNote')}
        >
          <Input
            id={`${baseId}-email`}
            value={profile.email}
            readOnly
            className="bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          />
        </FormField>

        {seller && (
          <div className="rounded-lg border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 p-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <LockOutlined size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
              <span>{t('profileEditor.verifyPasswordPrompt')}</span>
            </p>
            <FormField
              label={t('profileEditor.currentPasswordLabel')}
              htmlFor={`${baseId}-current-password`}
              required
            >
              <Input
                id={`${baseId}-current-password`}
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                disabled={pending}
              />
            </FormField>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-md border border-[var(--color-danger)]/35 bg-red-500/12 p-3 text-xs text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}

        {canEdit && (
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Button type="submit" loading={pending} disabled={pending}>
              {!pending && <SaveOutlined size={14} aria-hidden="true" />}
              <span>
                {pending
                  ? t('profileEditor.savingAndVerifying')
                  : seller
                    ? t('profileEditor.verifyAndSave')
                    : t('profileEditor.saveChanges')}
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => {
                setForm(initial());
                setAvatarFile(null);
                setPassword('');
                setError('');
              }}
            >
              {t('profileEditor.cancelChanges')}
            </Button>
          </div>
        )}
      </form>

      {canEdit && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-default)] pt-5">
          <div>
            <h3 className="text-xs font-bold text-[var(--text-primary)]">
              {t('profileEditor.securityTitle')}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t('profileEditor.securityDesc')}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => setShowChangePassword(true)}
            className="border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/15"
          >
            <LockOutlined size={14} aria-hidden="true" />
            <span>{t('profileEditor.changePassword')}</span>
          </Button>
        </div>
      )}

      {canEdit && showChangePassword && (
        <ChangePasswordModal userId={profile.id} onClose={() => setShowChangePassword(false)} />
      )}
    </Card>
  );
}
