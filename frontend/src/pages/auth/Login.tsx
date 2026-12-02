import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoginSchema, type LoginInput } from '@nexus/contracts';
import { login, startGoogleLogin } from '@/features/auth/services/auth';
import { useAuth } from '../../contexts/AuthContext';
import {
  clearPasswordChangedNotice,
  hasPasswordChangedNotice,
} from '@/features/auth/services/authNotice';
import { ROUTES } from '../../routes/paths';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '@/lib/apiErrors';
import ForgotPasswordModal from './ForgotPasswordModal';
import AuthHeroSection from './AuthHeroSection';
import { AlertCircle, ArrowLeft, Lock, Eye, EyeOff, Gift, Shield, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';

const LOGIN_FIELD_ORDER: Array<keyof LoginInput> = ['email', 'password'];

const Login: React.FC = () => {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const { login: establishSession } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const toast = useToast();
  const initialEmail = (() => {
    try {
      return sessionStorage.getItem('nexus:verified-email') || '';
    } catch {
      return '';
    }
  })();
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: initialEmail, password: '' },
  });
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(() =>
    (location.state as { passwordChanged?: boolean } | null)?.passwordChanged ||
    hasPasswordChangedNotice()
      ? t('login.passwordChangedNotice')
      : searchParams.get('verified') === '1'
        ? t('login.emailVerifiedNotice')
        : '',
  );
  const [failed, setFailed] = useState(false);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const requestInFlight = useRef(false);

  const [showForgotModal, setShowForgotModal] = useState(false);
  useEffect(() => {
    clearPasswordChangedNotice();
    try {
      sessionStorage.removeItem('nexus:verified-email');
    } catch {
      /* Storage may be disabled. */
    }
    const routeState = location.state as { passwordChanged?: boolean; from?: string } | null;
    if (searchParams.get('verified') === '1' || routeState?.passwordChanged) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('verified');
      const nextState = { ...routeState };
      delete nextState.passwordChanged;
      navigate(
        {
          pathname: location.pathname,
          search: nextParams.toString() ? `?${nextParams}` : '',
          hash: location.hash,
        },
        { replace: true, state: Object.keys(nextState).length ? nextState : null },
      );
    }
  }, [searchParams, location.pathname, location.hash, location.state, navigate]);
  function resolveFieldError(
    field: keyof LoginInput,
    fieldErrors: FieldErrors<LoginInput>,
  ): string | undefined {
    const fieldError = fieldErrors[field];
    if (!fieldError) return undefined;
    if (field === 'email') {
      return t('login.validation.emailInvalid');
    }
    return fieldError.type === 'too_small' && (getValues('password') ?? '').trim().length > 0
      ? t('login.validation.passwordMin')
      : t('login.validation.passwordRequired');
  }

  function handleInvalid(fieldErrors: FieldErrors<LoginInput>): void {
    setValidationAttempted(true);
    const firstInvalid = LOGIN_FIELD_ORDER.find((field) => Boolean(fieldErrors[field]));
    if (!firstInvalid) return;
    setFocus(firstInvalid);
    const target = document.getElementById(firstInvalid);
    if (target && typeof target.scrollIntoView === 'function') {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
  }

  async function handleLogin(values: LoginInput): Promise<void> {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setPending(true);
    setValidationAttempted(false);
    setFeedback('');
    setFailed(false);
    try {
      const result = await login(values.email.trim(), values.password);

      // Persist session & refresh user profile
      const sessionPromise = establishSession(result.user, result.accessToken, result.refreshToken);

      // Show success toast immediately
      toast.success(t('login.successToast', { name: result.user.fullName || result.user.email }));

      // Resolve direct destination route without intermediate redirect
      const redirectPath = (location.state as { from?: string })?.from;
      let target: string = ROUTES.HOME;
      if (redirectPath && redirectPath !== '/login') {
        target = redirectPath;
      } else if (result.user.role === 'ADMIN') {
        target = '/admin/overview';
      } else if (result.user.role === 'SUPPORT_STAFF') {
        target = ROUTES.STAFF_INBOX;
      } else if (result.user.role === 'SELLER') {
        target = ROUTES.SELLER;
      }

      await sessionPromise;
      navigate(target, { replace: true });
    } catch (error: unknown) {
      setFailed(true);
      const msg = toUserErrorMessage(error, t('login.failedDefault'));
      setFeedback(msg);
      toast.error(msg);
    } finally {
      requestInFlight.current = false;
      setPending(false);
    }
  }

  const emailError = resolveFieldError('email', errors);
  const passwordError = resolveFieldError('password', errors);
  const summaryMessages = LOGIN_FIELD_ORDER.map((field) => resolveFieldError(field, errors)).filter(
    (msg): msg is string => Boolean(msg),
  );

  return (
    <div className="w-full text-[var(--text-primary)]">
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <AuthHeroSection />

          <div className="order-1 flex min-w-0 items-center lg:order-2 lg:col-span-5">
            <div className="relative w-full overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg sm:p-9">
              <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-[var(--color-primary)] via-cyan-500 to-[var(--color-primary-hover)]" />

              <div className="mb-6">
                <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[1.75rem]">
                  {t('login.title')}
                </h2>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t('login.subtitle')}</p>
              </div>

              <form
                noValidate
                onSubmit={(e) => {
                  void handleSubmit(handleLogin, handleInvalid)(e);
                }}
                className="flex flex-col gap-4"
                aria-busy={pending}
              >
                {validationAttempted && summaryMessages.length > 0 && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-[var(--color-danger)]"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-semibold">{t('login.errorSummaryTitle')}</p>
                      <ul className="list-disc space-y-0.5 pl-4">
                        {summaryMessages.map((msg) => (
                          <li key={msg}>{msg}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <FormField
                  label={t('login.emailLabel')}
                  htmlFor="email"
                  required
                  error={emailError}
                >
                  <Input
                    id="email"
                    type="email"
                    autoComplete="username"
                    disabled={pending}
                    leftIcon={<User className="size-4" aria-hidden="true" />}
                    placeholder={t('login.emailPlaceholder')}
                    {...register('email', {
                      onChange: () => {
                        setFeedback('');
                        setFailed(false);
                      },
                    })}
                  />
                </FormField>

                <FormField
                  label={t('login.passwordLabel')}
                  htmlFor="password"
                  required
                  error={passwordError}
                >
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    disabled={pending}
                    className="pr-12"
                    leftIcon={<Lock className="size-4" aria-hidden="true" />}
                    placeholder={t('login.passwordPlaceholder')}
                    rightAddon={
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? t('login.hidePassword') : t('login.showPassword')
                        }
                        aria-pressed={showPassword}
                        aria-controls="password"
                        disabled={pending}
                        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50 sm:min-h-8 sm:min-w-8"
                      >
                        {showPassword ? (
                          <EyeOff className="size-4" aria-hidden="true" />
                        ) : (
                          <Eye className="size-4" aria-hidden="true" />
                        )}
                      </button>
                    }
                    {...register('password', {
                      onChange: () => {
                        setFeedback('');
                        setFailed(false);
                      },
                    })}
                  />
                </FormField>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <Shield className="size-3.5 text-[var(--color-success)]" aria-hidden="true" />
                    <span>{t('login.sslNotice')}</span>
                  </div>
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center text-xs font-semibold text-[var(--color-primary)] hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0"
                    onClick={() => setShowForgotModal(true)}
                  >
                    {t('login.forgotPassword')}
                  </button>
                </div>

                {feedback && (
                  <p
                    className={`rounded-lg border px-3 py-2.5 text-sm ${
                      failed
                        ? 'border-red-500/30 bg-red-500/10 text-[var(--color-danger)]'
                        : 'border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                    }`}
                    role={failed ? 'alert' : 'status'}
                    aria-live="polite"
                  >
                    {feedback}
                  </p>
                )}

                <Button
                  id="login-submit-button"
                  type="submit"
                  size="lg"
                  loading={pending}
                  disabled={pending}
                  className="mt-2 w-full rounded-xl font-bold shadow-md"
                >
                  {pending ? t('login.submitting') : t('login.submit')}
                  {!pending && <ArrowLeft className="size-4 rotate-180" aria-hidden="true" />}
                </Button>
              </form>

              <div className="relative mt-6">
                <div className="absolute inset-0 flex items-center">
                  <hr className="w-full border-t border-[var(--border-default)]" />
                </div>
                <div className="relative flex justify-center text-[11px]">
                  <span className="bg-[var(--bg-surface)] px-3 font-medium tracking-wider text-[var(--text-muted)]">
                    {t('login.orContinueWith')}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex w-full items-center justify-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full max-w-[320px] gap-2.5 rounded-xl text-sm font-semibold sm:text-base"
                  onClick={startGoogleLogin}
                  disabled={pending}
                >
                  <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  {t('login.googleButton')}
                </Button>
              </div>

              <div className="mt-6 text-center text-xs">
                <span className="text-[var(--text-secondary)]">{t('login.noAccount')}</span>
                <Link
                  to={ROUTES.REGISTER}
                  className="ml-1 inline-flex min-h-11 items-center font-bold text-[var(--color-primary)] hover:underline sm:min-h-0"
                >
                  {t('login.registerLink')}
                </Link>
              </div>

              <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-amber-800 dark:text-amber-300">
                <Gift className="size-4 shrink-0 text-amber-500" aria-hidden="true" />
                <span className="text-xs font-semibold">{t('login.voucherBanner')}</span>
              </div>
            </div>
          </div>
        </div>
      </main>
      <ForgotPasswordModal
        isOpen={showForgotModal}
        initialEmail={getValues('email').trim()}
        onClose={() => setShowForgotModal(false)}
        onSuccess={(resetEmail, msg) => {
          setValue('email', resetEmail);
          setValue('password', '');
          setFeedback(msg);
          setFailed(false);
        }}
      />
    </div>
  );
};

export default Login;
