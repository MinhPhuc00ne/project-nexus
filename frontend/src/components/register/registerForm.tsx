import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { register, RegistrationError, verifyEmail } from '@/features/auth/services/auth';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { ROUTES } from '@/routes/paths';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  RectangleEllipsis,
  UserRound,
} from 'lucide-react';
import type { LegalDocType } from '../legal/LegalDocumentView';
import RegisterLegalModal from './RegisterLegalModal';

type RegistrationField =
  'fullName' | 'email' | 'password' | 'confirmPassword' | 'code' | 'agreement';
type FieldErrors = Partial<Record<RegistrationField, string[]>>;

const FIELD_DOM_IDS: Record<RegistrationField, string> = {
  fullName: 'register-name',
  email: 'register-contact',
  password: 'register-password',
  confirmPassword: 'register-confirm-password',
  code: 'register-otp',
  agreement: 'register-agreement',
};

const FIELD_ORDER: RegistrationField[] = [
  'fullName',
  'email',
  'password',
  'confirmPassword',
  'code',
  'agreement',
];

function validatePasswordConfirmation(
  password: string,
  confirmPassword: string,
  t: TFunction<'auth'>,
): string[] | undefined {
  if (!confirmPassword) return [t('registerForm.errors.confirmRequired')];
  if (confirmPassword !== password) return [t('registerForm.errors.confirmMismatch')];
  return undefined;
}

function validateRegistration(
  fullName: string,
  email: string,
  password: string,
  confirmPassword: string,
  agreement: boolean,
  t: TFunction<'auth'>,
) {
  const errors: FieldErrors = {};
  if (!fullName.trim()) errors.fullName = [t('registerForm.errors.fullNameRequired')];
  if (!email.trim()) {
    errors.email = [t('registerForm.errors.emailRequired')];
  } else if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(email.trim())) {
    errors.email = [t('registerForm.errors.emailInvalid')];
  }
  if (!password) {
    errors.password = [t('registerForm.errors.passwordRequired')];
  } else {
    const passwordErrors = [];
    if (password.length < 8) passwordErrors.push(t('registerForm.errors.passwordMinLength'));
    if (!/[A-Z]/.test(password) || !/[^a-zA-Z0-9\s]/.test(password)) {
      passwordErrors.push(t('registerForm.errors.passwordComplexity'));
    }
    if (passwordErrors.length) errors.password = passwordErrors;
  }
  const confirmationErrors = validatePasswordConfirmation(password, confirmPassword, t);
  if (confirmationErrors) errors.confirmPassword = confirmationErrors;
  if (!agreement) errors.agreement = [t('registerForm.errors.agreementRequired')];
  return errors;
}

// Backend currently returns plain text messages without field names per error.
function getRegistrationField(message: string, verifying: boolean): RegistrationField | undefined {
  const text = message
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (/email|gmail/.test(text)) return 'email';
  if (/password|mat khau/.test(text)) return 'password';
  if (/fullname|full name|ho va ten/.test(text)) return 'fullName';
  if (verifying && /\botp\b|\bcode\b|ma xac thuc/.test(text)) return 'code';
  return undefined;
}

export default function RegisterForm() {
  const navigate = useNavigate();
  const { t } = useTranslation('auth');
  const [contact, setContact] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [code, setCode] = useState('');
  const [feedback, setFeedback] = useState('');
  const [pending, setPending] = useState(false);
  const [sentEmail, setSentEmail] = useState('');
  const [verified, setVerified] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [showErrorSummary, setShowErrorSummary] = useState(false);
  const [agreement, setAgreement] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalDocType | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [resendSeconds, setResendSeconds] = useState(0);
  const requestInFlight = useRef(false);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!resendAt) return;
    const update = (): void => {
      setResendSeconds(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  function clearFieldError(field: RegistrationField): void {
    setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function validateDetailsField(
    field: 'fullName' | 'email' | 'password' | 'confirmPassword',
  ): void {
    const errors = validateRegistration(fullName, contact, password, confirmPassword, agreement, t);
    setFieldErrors((previous) => ({ ...previous, [field]: errors[field] }));
  }

  function focusFirstInvalid(errors: FieldErrors): void {
    const firstField = FIELD_ORDER.find((field) => errors[field]?.length);
    if (!firstField) return;
    window.requestAnimationFrame(() => {
      errorSummaryRef.current?.scrollIntoView?.({ block: 'nearest' });
      const el = document.getElementById(FIELD_DOM_IDS[firstField]);
      el?.scrollIntoView?.({ block: 'nearest' });
      el?.focus();
    });
  }

  function showRequestError(error: unknown, verifying: boolean): void {
    const errors: FieldErrors = {};
    const generalMessages: string[] = [];
    if (error instanceof RegistrationError && (error.status === 400 || error.status === 409)) {
      for (const message of error.messages) {
        const field = getRegistrationField(message, verifying);
        if (field) errors[field] = [...(errors[field] ?? []), message];
        else generalMessages.push(message);
      }
    } else {
      generalMessages.push(toUserErrorMessage(error, t('registerForm.errors.requestFailed')));
    }
    setFieldErrors(errors);
    setShowErrorSummary(Object.keys(errors).length > 0);
    setFailed(true);
    setFeedback(generalMessages.join(' · '));
    focusFirstInvalid(errors);
  }

  function editDetails(): void {
    setSentEmail('');
    setCode('');
    setFeedback('');
    setFailed(false);
    setFieldErrors({});
    setShowErrorSummary(false);
    window.requestAnimationFrame(() => document.getElementById('register-contact')?.focus());
  }

  async function handleSendOtp(): Promise<void> {
    // Block duplicate submissions, post-verification sends, or resends before 60 seconds.
    if (requestInFlight.current || verified || Date.now() < resendAt) return;
    const email = contact.trim();
    const validationErrors = validateRegistration(
      fullName,
      email,
      password,
      confirmPassword,
      agreement,
      t,
    );
    setFieldErrors(validationErrors);
    setFeedback('');
    if (Object.keys(validationErrors).length) {
      setShowErrorSummary(true);
      focusFirstInvalid(validationErrors);
      return;
    }
    setShowErrorSummary(false);
    requestInFlight.current = true;
    setPending(true);
    setFailed(false);
    setFeedback('');
    // Resending invalidates the previous OTP: clear entered code and await the new code even on timeout.
    setSentEmail('');
    setCode('');
    setResendAt(Date.now() + 60000);
    setResendSeconds(60);
    try {
      // Call Axios service: backend creates an unverified account and sends OTP.
      const result = await register(email, password, fullName.trim());
      // Only proceed to the OTP entry step after the API succeeds.
      setSentEmail(email);
      setCode('');
      setFeedback(result.message);
      window.requestAnimationFrame(() => document.getElementById('register-otp')?.focus());
    } catch (error: unknown) {
      showRequestError(error, false);
    } finally {
      requestInFlight.current = false;
      setPending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (requestInFlight.current || verified) return;
    if (!sentEmail || sentEmail !== contact.trim()) {
      const nextErrors: FieldErrors = { email: [t('registerForm.errors.sendOtpFirst')] };
      setFieldErrors(nextErrors);
      setShowErrorSummary(true);
      setFeedback('');
      focusFirstInvalid(nextErrors);
      return;
    }
    const validationErrors: FieldErrors = {};
    if (!/^[0-9]{6}$/.test(code)) {
      validationErrors.code = [
        code ? t('registerForm.errors.otpSixDigits') : t('registerForm.errors.otpRequired'),
      ];
    }
    if (!agreement) validationErrors.agreement = [t('registerForm.errors.agreementRequired')];
    setFieldErrors(validationErrors);
    setFeedback('');
    if (Object.keys(validationErrors).length) {
      setShowErrorSummary(true);
      focusFirstInvalid(validationErrors);
      return;
    }
    setShowErrorSummary(false);
    requestInFlight.current = true;
    setPending(true);
    setFailed(false);
    setFeedback('');
    try {
      const result = await verifyEmail(sentEmail, code);
      setVerified(true);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      setFeedback(result.message);
      try {
        sessionStorage.setItem('nexus:verified-email', sentEmail);
      } catch {
        /* Storage may be disabled. */
      }
      navigate('/login?verified=1', { replace: true });
    } catch (error: unknown) {
      showRequestError(error, true);
    } finally {
      requestInFlight.current = false;
      setPending(false);
    }
  }

  const summaryMessages = FIELD_ORDER.flatMap((field) => fieldErrors[field] ?? []);

  return (
    <Card className="mx-auto w-full max-w-[526px] rounded-2xl px-6 py-8 shadow-lg sm:px-[30px] dark:shadow-none">
      <section aria-labelledby="register-form-title">
        <h2
          id="register-form-title"
          className="text-xl leading-7 font-bold text-[var(--text-primary)]"
        >
          {t('registerForm.title')}
        </h2>
        <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
          {t('registerForm.subtitle')}
        </p>

        <form
          noValidate
          className="mt-4 flex flex-col gap-3.5"
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
          aria-busy={pending}
        >
          {showErrorSummary && summaryMessages.length > 0 && (
            <div
              ref={errorSummaryRef}
              tabIndex={-1}
              role="alert"
              className="rounded-lg border border-[var(--color-danger)]/35 bg-red-500/10 p-3 text-xs text-[var(--color-danger)]"
            >
              <p className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                {t('registerForm.errorSummaryTitle')}
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                {summaryMessages.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          <FormField
            label={t('registerForm.fullNameLabel')}
            htmlFor="register-name"
            required
            error={fieldErrors.fullName?.join(' ')}
          >
            <Input
              id="register-name"
              name="name"
              value={fullName}
              disabled={pending || Boolean(sentEmail)}
              onChange={(event) => {
                setFullName(event.target.value);
                clearFieldError('fullName');
              }}
              onBlur={() => validateDetailsField('fullName')}
              autoComplete="name"
              leftIcon={<UserRound size={15} />}
              placeholder={t('registerForm.fullNamePlaceholder')}
              maxLength={100}
            />
          </FormField>

          <FormField
            label={t('registerForm.emailLabel')}
            htmlFor="register-contact"
            required
            error={fieldErrors.email?.join(' ')}
          >
            {(controlProps) => (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                <Input
                  {...controlProps}
                  name="contact"
                  type="email"
                  disabled={pending || Boolean(sentEmail)}
                  autoComplete="username"
                  leftIcon={<Mail size={15} />}
                  placeholder={t('registerForm.emailPlaceholder')}
                  value={contact}
                  containerClassName="flex-1"
                  onChange={(event) => {
                    setContact(event.target.value);
                    clearFieldError('email');
                    setFeedback('');
                  }}
                  onBlur={() => validateDetailsField('email')}
                />
                <Button
                  type="button"
                  variant="secondary"
                  loading={pending && !sentEmail}
                  onClick={() => {
                    void handleSendOtp();
                  }}
                  disabled={pending || verified || resendSeconds > 0}
                  className="shrink-0 tabular-nums"
                >
                  {pending && !sentEmail
                    ? t('registerForm.processing')
                    : resendSeconds > 0
                      ? t('registerForm.resendIn', { seconds: resendSeconds })
                      : sentEmail
                        ? t('registerForm.resendOtp')
                        : t('registerForm.sendOtp')}
                </Button>
              </div>
            )}
          </FormField>

          {sentEmail && !verified && (
            <div className="rounded-lg border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 px-3 py-2 text-xs leading-5 text-[var(--color-primary)]">
              <p className="mb-2">{t('registerForm.otpSentBanner', { email: sentEmail })}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={editDetails}
              >
                {t('registerForm.editDetails')}
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              label={t('registerForm.passwordLabel')}
              htmlFor="register-password"
              required
              helperText={t('registerForm.passwordHint')}
              error={fieldErrors.password?.join(' ')}
            >
              <Input
                id="register-password"
                name="password"
                value={password}
                disabled={pending || Boolean(sentEmail)}
                onChange={(event) => {
                  const nextPassword = event.target.value;
                  setPassword(nextPassword);
                  setFieldErrors((previous) => ({
                    ...previous,
                    password: undefined,
                    confirmPassword: confirmPassword
                      ? validatePasswordConfirmation(nextPassword, confirmPassword, t)
                      : previous.confirmPassword,
                  }));
                }}
                onBlur={() => validateDetailsField('password')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                leftIcon={<LockKeyhole size={15} />}
                placeholder={t('registerForm.passwordPlaceholder')}
                minLength={8}
                rightAddon={
                  <button
                    type="button"
                    aria-label={
                      showPassword ? t('registerForm.hidePassword') : t('registerForm.showPassword')
                    }
                    aria-pressed={showPassword}
                    aria-controls="register-password"
                    disabled={pending || verified}
                    onClick={() => setShowPassword((previous) => !previous)}
                    className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50 sm:min-h-8 sm:min-w-8"
                  >
                    {showPassword ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                }
              />
            </FormField>

            <FormField
              label={t('registerForm.confirmPasswordLabel')}
              htmlFor="register-confirm-password"
              required
              error={fieldErrors.confirmPassword?.join(' ')}
            >
              <Input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                disabled={pending || Boolean(sentEmail)}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  clearFieldError('confirmPassword');
                }}
                onBlur={() => validateDetailsField('confirmPassword')}
                autoComplete="new-password"
                leftIcon={<LockKeyhole size={15} />}
                placeholder={t('registerForm.confirmPasswordPlaceholder')}
                rightAddon={
                  <button
                    type="button"
                    aria-label={
                      showConfirmPassword
                        ? t('registerForm.hideConfirmPassword')
                        : t('registerForm.showConfirmPassword')
                    }
                    aria-pressed={showConfirmPassword}
                    aria-controls="register-confirm-password"
                    disabled={pending || verified}
                    onClick={() => setShowConfirmPassword((previous) => !previous)}
                    className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50 sm:min-h-8 sm:min-w-8"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                }
              />
            </FormField>

            <div className="sm:col-span-2">
              <FormField
                label={t('registerForm.otpLabel')}
                htmlFor="register-otp"
                required
                error={fieldErrors.code?.join(' ')}
              >
                <Input
                  id="register-otp"
                  name="otp"
                  value={code}
                  disabled={pending || !sentEmail || verified}
                  onChange={(event) => {
                    setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
                    clearFieldError('code');
                    setFeedback('');
                    setFailed(false);
                  }}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  leftIcon={<RectangleEllipsis size={15} />}
                  placeholder={t('registerForm.otpPlaceholder')}
                  pattern="[0-9]{6}"
                  maxLength={6}
                  title={t('registerForm.otpTitle')}
                  className="font-mono tracking-wider tabular-nums"
                />
              </FormField>
            </div>
          </div>

          <div className="mt-1 flex items-start gap-2.5 text-xs leading-6 text-[var(--text-secondary)]">
            <Checkbox
              id="register-agreement"
              name="agreement"
              checked={agreement}
              disabled={pending || verified}
              onChange={(event) => {
                setAgreement(event.target.checked);
                clearFieldError('agreement');
              }}
              error={Boolean(fieldErrors.agreement?.length)}
              aria-labelledby="register-agreement-text"
              aria-describedby={
                fieldErrors.agreement?.length ? 'register-agreement-error' : undefined
              }
            />
            <span id="register-agreement-text" className="pt-1.5 sm:pt-1">
              <label htmlFor="register-agreement" className="cursor-pointer">
                {t('registerForm.agreementPrefix')}{' '}
              </label>
              <button
                type="button"
                onClick={() => setLegalModalTab('terms')}
                className="inline-flex min-h-11 cursor-pointer items-center font-medium text-[var(--color-primary)] hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0"
              >
                {t('registerForm.termsLink')}
              </button>{' '}
              <label htmlFor="register-agreement" className="cursor-pointer">
                {t('registerForm.agreementAnd')}{' '}
              </label>
              <button
                type="button"
                onClick={() => setLegalModalTab('privacy')}
                className="inline-flex min-h-11 cursor-pointer items-center font-medium text-[var(--color-primary)] hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0"
              >
                {t('registerForm.privacyLink')}
              </button>{' '}
              <label htmlFor="register-agreement" className="cursor-pointer">
                {t('registerForm.agreementSuffix')}
              </label>
            </span>
          </div>
          {fieldErrors.agreement?.length ? (
            <div
              id="register-agreement-error"
              className="space-y-1 text-xs font-medium text-[var(--color-danger)]"
              role="alert"
            >
              {fieldErrors.agreement.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </div>
          ) : null}

          <RegisterLegalModal
            activeTab={legalModalTab}
            onTabChange={setLegalModalTab}
            onClose={() => setLegalModalTab(null)}
            onAgree={() => {
              setAgreement(true);
              clearFieldError('agreement');
              setLegalModalTab(null);
            }}
          />

          {feedback && (
            <p
              className={`rounded-lg px-3 py-2 text-xs leading-5 ${
                failed
                  ? 'border border-[var(--color-danger)]/30 bg-red-500/10 text-[var(--color-danger)]'
                  : 'border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
              }`}
              role={failed ? 'alert' : 'status'}
              aria-live="polite"
            >
              {feedback}
            </p>
          )}

          <Button
            className="mt-2 h-11 w-full rounded-lg text-[13px] font-semibold"
            type="submit"
            loading={pending && Boolean(sentEmail)}
            disabled={pending || !sentEmail || verified}
          >
            {pending && sentEmail
              ? t('registerForm.processing')
              : verified
                ? t('registerForm.verified')
                : t('registerForm.submitVerify')}
            {!(pending && sentEmail) && <ArrowRight size={16} aria-hidden="true" />}
          </Button>
        </form>

        <p className="mt-[18px] border-t border-[var(--border-default)] pt-4 text-center text-xs leading-5 text-[var(--text-muted)]">
          {t('registerForm.alreadyHaveAccount')}{' '}
          <Link
            className="ml-1 inline-flex min-h-11 items-center font-medium text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0"
            to={ROUTES.LOGIN}
          >
            {t('registerForm.loginNow')}
          </Link>
        </p>
      </section>
    </Card>
  );
}
