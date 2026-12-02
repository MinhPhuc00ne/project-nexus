import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { ForgotPasswordSchema, ResetPasswordSchema } from '@nexus/contracts';
import { forgotPassword, resetPassword } from '@/features/auth/services/auth';
import { toUserErrorMessage } from '@/lib/apiErrors';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { AlertCircle, Eye, EyeOff, KeyRound, Mail } from 'lucide-react';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialEmail?: string;
  onClose: () => void;
  onSuccess: (email: string, message: string) => void;
}

type ForgotField = 'email' | 'code' | 'newPassword' | 'confirmPassword';
type ForgotFieldErrors = Partial<Record<ForgotField, string>>;

export default function ForgotPasswordModal({
  isOpen,
  initialEmail = '',
  onClose,
  onSuccess,
}: ForgotPasswordModalProps) {
  const { t } = useTranslation('auth');
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState(initialEmail);
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [forgotPending, setForgotPending] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ForgotFieldErrors>({});

  const errorSummaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setForgotEmail(initialEmail);
      setForgotStep(1);
      setForgotCode('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setForgotError('');
      setForgotSuccess('');
      setFieldErrors({});
    }
  }, [isOpen, initialEmail]);

  const handleClose = () => {
    if (!forgotPending) {
      onClose();
    }
  };

  function focusInvalidField(fieldId: string): void {
    window.requestAnimationFrame(() => {
      errorSummaryRef.current?.scrollIntoView?.({ block: 'nearest' });
      const el = document.getElementById(fieldId);
      el?.scrollIntoView?.({ block: 'nearest' });
      el?.focus();
    });
  }

  async function handleSendForgotOtp(e: FormEvent) {
    e.preventDefault();
    const targetEmail = forgotEmail.trim();
    if (!targetEmail) {
      setFieldErrors({ email: t('forgotPasswordModal.emailRequired') });
      setForgotError('');
      focusInvalidField('forgot-email');
      return;
    }
    if (!ForgotPasswordSchema.safeParse({ email: targetEmail }).success) {
      setFieldErrors({ email: t('forgotPasswordModal.emailInvalid') });
      setForgotError('');
      focusInvalidField('forgot-email');
      return;
    }

    setFieldErrors({});
    setForgotPending(true);
    setForgotError('');
    setForgotSuccess('');
    try {
      await forgotPassword(targetEmail);
      setForgotSuccess(t('forgotPasswordModal.otpSentDefault'));
      setForgotStep(2);
      window.requestAnimationFrame(() => document.getElementById('forgot-otp')?.focus());
    } catch (err: unknown) {
      setForgotError(toUserErrorMessage(err, t('forgotPasswordModal.sendOtpFailed')));
    } finally {
      setForgotPending(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    const nextErrors: ForgotFieldErrors = {};
    if (!forgotCode.trim()) {
      nextErrors.code = t('forgotPasswordModal.otpRequired');
    }
    const trimmedPassword = forgotNewPassword.trim();
    if (trimmedPassword.length < 8) {
      nextErrors.newPassword = t('forgotPasswordModal.passwordMinLength');
    } else if (!ResetPasswordSchema.shape.newPassword.safeParse(trimmedPassword).success) {
      nextErrors.newPassword = t('forgotPasswordModal.passwordComplexity');
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      nextErrors.confirmPassword = t('forgotPasswordModal.passwordMismatch');
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setForgotError('');
      const firstInvalidId = nextErrors.code
        ? 'forgot-otp'
        : nextErrors.newPassword
          ? 'forgot-new-password'
          : 'forgot-confirm-password';
      focusInvalidField(firstInvalidId);
      return;
    }

    setFieldErrors({});
    setForgotPending(true);
    setForgotError('');
    try {
      await resetPassword(forgotEmail.trim(), forgotCode.trim(), forgotNewPassword);
      onSuccess(forgotEmail.trim(), t('forgotPasswordModal.resetSuccessDefault'));
      setForgotStep(1);
      setForgotCode('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setForgotSuccess('');
      onClose();
    } catch (err: unknown) {
      setForgotError(toUserErrorMessage(err, t('forgotPasswordModal.resetFailed')));
    } finally {
      setForgotPending(false);
    }
  }

  const fieldErrorList = Object.values(fieldErrors).filter((v): v is string => Boolean(v));

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
      size="md"
      closeOnEsc={!forgotPending}
      closeOnOverlay={!forgotPending}
      showCloseButton={!forgotPending}
      closeLabel={t('forgotPasswordModal.close')}
    >
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <KeyRound className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
          <span>
            {forgotStep === 1
              ? t('forgotPasswordModal.titleStep1')
              : t('forgotPasswordModal.titleStep2')}
          </span>
        </DialogTitle>
        <DialogDescription>
          {forgotStep === 1 ? (
            t('forgotPasswordModal.step1Desc')
          ) : (
            <Trans
              ns="auth"
              i18nKey="forgotPasswordModal.step2Desc"
              values={{ email: forgotEmail }}
              components={{ bold: <strong className="text-[var(--text-primary)]" /> }}
            />
          )}
        </DialogDescription>
      </DialogHeader>

      {forgotStep === 1 ? (
        <form
          noValidate
          onSubmit={(e) => {
            void handleSendForgotOtp(e);
          }}
          className="flex min-h-0 flex-1 flex-col"
          aria-busy={forgotPending}
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
            {fieldErrorList.length > 0 && (
              <div
                ref={errorSummaryRef}
                tabIndex={-1}
                role="alert"
                className="rounded-lg border border-[var(--color-danger)]/35 bg-red-500/10 p-3 text-xs text-[var(--color-danger)]"
              >
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                  {t('forgotPasswordModal.errorSummaryTitle')}
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {fieldErrorList.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            {forgotError && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--color-danger)]/35 bg-red-500/10 p-3 text-sm text-[var(--color-danger)]"
              >
                {forgotError}
              </div>
            )}

            <FormField
              label={t('forgotPasswordModal.emailLabel')}
              htmlFor="forgot-email"
              required
              error={fieldErrors.email}
            >
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                leftIcon={<Mail className="size-4" />}
                placeholder={t('login.emailPlaceholder')}
                value={forgotEmail}
                onChange={(e) => {
                  setForgotEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  setForgotError('');
                }}
                disabled={forgotPending}
              />
            </FormField>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={forgotPending}>
              {t('forgotPasswordModal.cancel')}
            </Button>
            <Button type="submit" loading={forgotPending}>
              {forgotPending
                ? t('forgotPasswordModal.sendingOtp')
                : t('forgotPasswordModal.sendOtp')}
            </Button>
          </DialogFooter>
        </form>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            void handleResetPassword(e);
          }}
          className="flex min-h-0 flex-1 flex-col"
          aria-busy={forgotPending}
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
            {forgotSuccess && (
              <div
                role="status"
                className="rounded-lg border border-[var(--color-success)]/35 bg-emerald-500/10 p-3 text-sm text-[var(--color-success)]"
              >
                {forgotSuccess}
              </div>
            )}

            {fieldErrorList.length > 0 && (
              <div
                ref={errorSummaryRef}
                tabIndex={-1}
                role="alert"
                className="rounded-lg border border-[var(--color-danger)]/35 bg-red-500/10 p-3 text-xs text-[var(--color-danger)]"
              >
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                  {t('forgotPasswordModal.errorSummaryTitle')}
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {fieldErrorList.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            {forgotError && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--color-danger)]/35 bg-red-500/10 p-3 text-sm text-[var(--color-danger)]"
              >
                {forgotError}
              </div>
            )}

            <FormField
              label={t('forgotPasswordModal.otpLabel')}
              htmlFor="forgot-otp"
              required
              error={fieldErrors.code}
            >
              <Input
                id="forgot-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder={t('forgotPasswordModal.otpPlaceholder')}
                className="text-center font-mono font-bold tracking-widest tabular-nums"
                value={forgotCode}
                onChange={(e) => {
                  setForgotCode(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, code: undefined }));
                  setForgotError('');
                }}
                disabled={forgotPending}
              />
            </FormField>

            <FormField
              label={t('forgotPasswordModal.newPasswordLabel')}
              htmlFor="forgot-new-password"
              required
              helperText={t('forgotPasswordModal.passwordHint')}
              error={fieldErrors.newPassword}
            >
              <Input
                id="forgot-new-password"
                type={showNewPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                placeholder={t('forgotPasswordModal.newPasswordPlaceholder')}
                value={forgotNewPassword}
                onChange={(e) => {
                  setForgotNewPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, newPassword: undefined }));
                  setForgotError('');
                }}
                disabled={forgotPending}
                rightAddon={
                  <button
                    type="button"
                    aria-label={
                      showNewPassword
                        ? t('forgotPasswordModal.hidePassword')
                        : t('forgotPasswordModal.showPassword')
                    }
                    aria-pressed={showNewPassword}
                    aria-controls="forgot-new-password"
                    disabled={forgotPending}
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50 sm:min-h-8 sm:min-w-8"
                  >
                    {showNewPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />
            </FormField>

            <FormField
              label={t('forgotPasswordModal.confirmPasswordLabel')}
              htmlFor="forgot-confirm-password"
              required
              error={fieldErrors.confirmPassword}
            >
              <Input
                id="forgot-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                placeholder={t('forgotPasswordModal.confirmPasswordPlaceholder')}
                value={forgotConfirmPassword}
                onChange={(e) => {
                  setForgotConfirmPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  setForgotError('');
                }}
                disabled={forgotPending}
                rightAddon={
                  <button
                    type="button"
                    aria-label={
                      showConfirmPassword
                        ? t('forgotPasswordModal.hidePassword')
                        : t('forgotPasswordModal.showPassword')
                    }
                    aria-pressed={showConfirmPassword}
                    aria-controls="forgot-confirm-password"
                    disabled={forgotPending}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50 sm:min-h-8 sm:min-w-8"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />
            </FormField>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="link"
              size="sm"
              className="px-0"
              onClick={() => {
                setForgotStep(1);
                setForgotError('');
                setFieldErrors({});
              }}
              disabled={forgotPending}
            >
              {t('forgotPasswordModal.backOrResend')}
            </Button>
            <div className="flex w-full gap-2 sm:w-auto">
              <Button
                type="button"
                variant="outline"
                className="flex-1 sm:flex-initial"
                onClick={handleClose}
                disabled={forgotPending}
              >
                {t('forgotPasswordModal.close')}
              </Button>
              <Button type="submit" loading={forgotPending} className="flex-1 sm:flex-initial">
                {forgotPending
                  ? t('forgotPasswordModal.updating')
                  : t('forgotPasswordModal.confirmReset')}
              </Button>
            </div>
          </DialogFooter>
        </form>
      )}
    </Dialog>
  );
}
