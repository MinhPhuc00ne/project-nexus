import { Navigate, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';

export default function NonAdminLayout() {
  const { t } = useTranslation('common');
  const { token, isLoading, isAdmin } = useAuth();

  if (!token) return <Outlet />;

  if (isLoading) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-6">
        <p role="status" className="text-sm font-medium text-[var(--text-secondary)]">
          {t('states.checkingAccess')}
        </p>
      </main>
    );
  }

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}
