import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Eye as EyeOutlined,
  EyeOff as EyeInvisibleOutlined,
  Lock as LockOutlined,
  Mail as MailOutlined,
} from 'lucide-react';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
} from '@/components/ui';
import { useAuth } from '../../contexts/AuthContext';
import useChangePassword from './useChangePassword';
import { markPasswordChanged } from '@/features/auth/services/authNotice';

export default function ChangePasswordModal({
  userId,
  onClose,
}: {
  userId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation('common');
  const { logout } = useAuth();
  const navigate = useNavigate();
  const baseId = useId();
  const [visible, setVisible] = useState(false);
  const state = useChangePassword(
    userId,
    () => {
      markPasswordChanged();
      logout();
      navigate('/login', { replace: true, state: { passwordChanged: true } });
    },
    onClose,
  );
  const busy = Boolean(state.pending);

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !busy) state.close();
      }}
      size="md"
      closeOnOverlay={!busy}
      closeOnEsc={!busy}
      showCloseButton={!busy}
    >
      <DialogHeader>
        <DialogTitle className="text-base">
          {t('profileEditor.changePasswordModal.title')}
        </DialogTitle>
        <DialogDescription className="text-xs leading-5">
          {t('profileEditor.changePasswordModal.desc')}
        </DialogDescription>
      </DialogHeader>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) {
            void state.confirm();
          }
        }}
        className="flex flex-col overflow-hidden"
        aria-busy={busy}
      >
        <div className="space-y-4 overflow-y-auto px-6 py-4">
          <div className="space-y-2.5 rounded-lg border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 p-4">
            <Button
              type="button"
              size="sm"
              loading={state.pending === 'request'}
              disabled={busy || state.resendWait > 0}
              onClick={() => {
                if (!busy && state.resendWait <= 0) {
                  void state.requestOtp();
                }
              }}
            >
              {state.pending !== 'request' && <MailOutlined size={14} aria-hidden="true" />}
              <span className="tabular-nums">
                {state.pending === 'request'
                  ? t('profileEditor.changePasswordModal.sendingCode')
                  : state.resendWait > 0
                    ? t('profileEditor.changePasswordModal.resendAfter', {
                        seconds: state.resendWait,
                      })
                    : state.sent
                      ? t('profileEditor.changePasswordModal.resendOtp')
                      : t('profileEditor.changePasswordModal.sendOtpEmail')}
              </span>
            </Button>

            {state.message && (
              <p role="status" className="break-words text-xs leading-5 text-[var(--text-primary)]">
                {state.message}
              </p>
            )}
            {state.sent && (
              <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {state.remaining > 0
                  ? t('profileEditor.changePasswordModal.remainingTime', {
                      minutes: Math.floor(state.remaining / 60),
                      seconds: state.remaining % 60,
                    })
                  : t('profileEditor.changePasswordModal.expiredOtp')}
              </p>
            )}
          </div>

          {state.sent && (
            <fieldset disabled={busy} className="space-y-3.5">
              <FormField
                label={t('profileEditor.changePasswordModal.otpLabel')}
                htmlFor={`${baseId}-otp`}
                required
              >
                <Input
                  id={`${baseId}-otp`}
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  value={state.otp}
                  onChange={(event) =>
                    state.setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  className="font-mono tabular-nums"
                  placeholder={t('profileEditor.changePasswordModal.otpPlaceholder')}
                />
              </FormField>

              <FormField
                label={t('profileEditor.changePasswordModal.newPasswordLabel')}
                htmlFor={`${baseId}-new-password`}
                helperText={t('profileEditor.changePasswordModal.passwordHint')}
                required
              >
                <Input
                  id={`${baseId}-new-password`}
                  type={visible ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={state.newPassword}
                  onChange={(event) => state.setNewPassword(event.target.value)}
                  rightAddon={
                    <button
                      type="button"
                      aria-label={
                        visible
                          ? t('profileEditor.changePasswordModal.hidePassword')
                          : t('profileEditor.changePasswordModal.showPassword')
                      }
                      aria-pressed={visible}
                      onClick={() => setVisible((value) => !value)}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-[var(--text-muted)] transition hover:text-[var(--text-primary)] sm:min-h-8 sm:min-w-8"
                    >
                      {visible ? (
                        <EyeInvisibleOutlined size={16} aria-hidden="true" />
                      ) : (
                        <EyeOutlined size={16} aria-hidden="true" />
                      )}
                    </button>
                  }
                />
              </FormField>

              <FormField
                label={t('profileEditor.changePasswordModal.confirmPasswordLabel')}
                htmlFor={`${baseId}-confirm-password`}
                required
              >
                <Input
                  id={`${baseId}-confirm-password`}
                  type={visible ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={state.confirmation}
                  onChange={(event) => state.setConfirmation(event.target.value)}
                />
              </FormField>
            </fieldset>
          )}

          {state.error && (
            <p
              role="alert"
              className="rounded-md border border-[var(--color-danger)]/35 bg-red-500/12 p-3 text-xs text-red-700 dark:text-red-300"
            >
              {state.error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={state.close}>
            {t('profileEditor.changePasswordModal.cancel')}
          </Button>
          {state.sent && (
            <Button
              type="submit"
              loading={state.pending === 'confirm'}
              disabled={busy || state.remaining === 0}
            >
              {state.pending !== 'confirm' && <LockOutlined size={14} aria-hidden="true" />}
              <span>
                {state.pending === 'confirm'
                  ? t('profileEditor.changePasswordModal.changing')
                  : t('profileEditor.changePasswordModal.title')}
              </span>
            </Button>
          )}
        </DialogFooter>
      </form>
    </Dialog>
  );
}
