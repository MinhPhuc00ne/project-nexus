import { useState } from 'react';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Role } from '@nexus/contracts';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import RouteContent from '../routes/RouteContent';

/**
 * Dedicated layout container for staff members (Support Staff and Admin).
 * Enforces role access and renders child staff routes via Outlet.
 */
export default function StaffLayout() {
  const { t } = useTranslation(['staff', 'common']);
  const { token, user, isLoading, refreshProfile } = useAuth();
  const [retrying, setRetrying] = useState(false);

  if (!token) return <Navigate to="/login" replace />;

  if (isLoading || retrying) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
        <p role="status" className="text-sm text-[var(--text-secondary)]">
          {t('common:states.checkingAccess')}
        </p>
      </main>
    );
  }

  const isStaffOrAdmin = user?.role === Role.SUPPORT_STAFF || user?.role === Role.ADMIN;

  if (isStaffOrAdmin) {
    return (
      <RouteContent>
        <Outlet />
      </RouteContent>
    );
  }

  const retry = async (): Promise<void> => {
    setRetrying(true);
    try {
      await refreshProfile();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
      <section className="w-full max-w-md rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-[var(--color-primary)]">
          {user ? t('common:access.forbiddenTitle') : t('common:access.cannotVerifyTitle')}
        </h1>
        <p
          role={!user ? 'alert' : undefined}
          className="mt-3 text-sm leading-6 text-[var(--text-secondary)]"
        >
          {user ? t('staff:layout.forbiddenDesc') : t('common:access.cannotVerifyDesc')}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!user && (
            <Button onClick={() => void retry()} size="sm">
              {t('common:actions.retry')}
            </Button>
          )}
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 px-4 py-2 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/15 sm:min-h-9"
          >
            {t('common:access.backHome')}
          </Link>
          <Link
            to="/login"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] sm:min-h-9"
          >
            {t('common:access.switchAccount')}
          </Link>
        </div>
      </section>
    </main>
  );
}
