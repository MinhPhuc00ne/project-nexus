import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, FormField, Input } from '../../components/ui';
import { toUserErrorMessage } from '../../lib/apiErrors';
import {
  activateStaff,
  getStaffInvitationInfo,
  type StaffInvitationInfo,
} from '@/features/staff/services/staff';

// Invitation link opens this page; kept outside the authenticated layout.
export default function StaffActivationPage() {
  const { t } = useTranslation('staff');
  const [params] = useSearchParams();
  const token = params.get('token')?.trim() ?? '';
  const [info, setInfo] = useState<StaffInvitationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [assignedEmail, setAssignedEmail] = useState('');
  const inFlight = useRef(false);

  useEffect(() => {
    let active = true;
    setInfo(null);
    setAssignedEmail('');
    setPassword('');
    setConfirmation('');
    setError('');
    setLoading(true);
    if (!token) {
      setError(t('activation.missingTokenErr'));
      setLoading(false);
      return;
    }
    void getStaffInvitationInfo(token)
      .then((result) => {
        if (!active) return;
        setInfo(result);
        setFullName(result.fullName);
        setPhoneNumber(result.phoneNumber ?? '');
      })
      .catch((cause) => {
        if (active) setError(toUserErrorMessage(cause, t('activation.loadInviteErr')));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, retry, t]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current || !info) return;
    if (!fullName.trim() || !phoneNumber.trim()) {
      setError(t('activation.missingFieldsErr'));
      return;
    }
    if (password !== confirmation) {
      setError(t('activation.passwordMismatchErr'));
      return;
    }
    inFlight.current = true;
    setPending(true);
    setError('');
    try {
      const result = await activateStaff({
        token,
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        newPassword: password,
        confirmPassword: confirmation,
      });
      setAssignedEmail(result.assignedEmail);
      setPassword('');
      setConfirmation('');
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('activation.activateErr')));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
      <section className="w-full max-w-lg space-y-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <h1 className="text-xl font-bold text-[var(--color-primary)]">{t('activation.title')}</h1>
        {loading ? (
          <p role="status" className="text-sm text-[var(--text-secondary)]">
            {t('activation.checkingInvite')}
          </p>
        ) : assignedEmail ? (
          <div role="status" className="space-y-3 text-sm text-[var(--text-primary)]">
            <p>
              {t('activation.successPrefix')}
              <b>{assignedEmail}</b>
              {t('activation.successSuffix')}
            </p>
            <Link to="/login" className="font-semibold text-[var(--color-primary)] underline">
              {t('activation.goToLogin')}
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                {error}
              </p>
            )}
            {!info && token && (
              <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>
                {t('activation.retry')}
              </Button>
            )}
            {info && (
              <form onSubmit={submit} className="space-y-4">
                <p className="break-all text-sm text-[var(--text-primary)]">
                  {t('activation.assignedEmailLabel')}{' '}
                  <b>{info.assignedEmail || t('activation.assignedOnActivation')}</b>
                </p>
                <p className="break-all text-sm text-[var(--text-secondary)]">
                  {t('activation.personalEmailLabel', { email: info.personalEmail })}
                </p>
                <fieldset disabled={pending} className="space-y-4">
                  <FormField label={t('activation.fullNameLabel')} required>
                    <Input
                      required
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      autoComplete="name"
                    />
                  </FormField>
                  <FormField label={t('activation.phoneLabel')} required>
                    <Input
                      required
                      type="tel"
                      value={phoneNumber}
                      onChange={(event) => setPhoneNumber(event.target.value)}
                      autoComplete="tel"
                    />
                  </FormField>
                  <FormField label={t('activation.newPasswordLabel')} required>
                    <Input
                      required
                      type="password"
                      minLength={6}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="new-password"
                    />
                  </FormField>
                  <FormField label={t('activation.confirmPasswordLabel')} required>
                    <Input
                      required
                      type="password"
                      minLength={6}
                      value={confirmation}
                      onChange={(event) => setConfirmation(event.target.value)}
                      autoComplete="new-password"
                    />
                  </FormField>
                  <Button type="submit" loading={pending} className="w-full font-semibold">
                    {pending ? t('activation.activating') : t('activation.activateBtn')}
                  </Button>
                </fieldset>
              </form>
            )}
          </>
        )}
      </section>
    </main>
  );
}
