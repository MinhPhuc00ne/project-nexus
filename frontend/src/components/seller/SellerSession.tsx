import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Role } from '@nexus/contracts';
import { useAuth } from '../../contexts/AuthContext';
import { toUserErrorMessage } from '../../lib/apiErrors';
import type { UserProfile } from '@/features/account/services/users';

const SellerContext = createContext<UserProfile | null>(null);

export function useSellerSession() {
  const user = useContext(SellerContext);
  if (!user) throw new Error('SellerSession is required');
  return user;
}

export default function SellerSession({ children }: { children: ReactNode }) {
  const { t } = useTranslation('seller');
  const location = useLocation();
  const { token, user, isLoading, refreshProfile, switchActiveMode } = useAuth();
  const [retrying, setRetrying] = useState(false);
  const [modeError, setModeError] = useState<string | null>(null);
  const needsSellerMode = Boolean(
    user &&
    user.role === Role.SELLER &&
    !user.isShopSuspended &&
    (!user.isSellerActive || user.currentMode !== 'SELLER'),
  );

  // Automatically enable Seller mode while the seller is inside the Seller Dashboard (/seller/*)
  useEffect(() => {
    let cancelled = false;
    if (!needsSellerMode || modeError) return;
    void switchActiveMode('SELLER').catch((error: unknown) => {
      if (!cancelled) {
        setModeError(toUserErrorMessage(error, t('session.switchModeFailed')));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [modeError, needsSellerMode, switchActiveMode, t]);

  if (!token) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (isLoading || retrying || (needsSellerMode && !modeError))
    return (
      <p role="status" className="p-8 text-center text-sm text-[var(--text-secondary)]">
        {t('session.verifying')}
      </p>
    );
  if (user && user.role !== Role.SELLER) return <Navigate to="/" replace />;
  if (modeError) {
    return (
      <div role="alert" className="p-8 text-center text-[var(--text-primary)]">
        <p>{t('session.syncModeFailed', { error: modeError })}</p>
        <button
          type="button"
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-primary-hover)] sm:min-h-9"
          onClick={() => setModeError(null)}
        >
          {t('session.retry')}
        </button>
      </div>
    );
  }
  if (!user || typeof user.id !== 'string') {
    const retry = async (): Promise<void> => {
      setRetrying(true);
      try {
        await refreshProfile();
      } finally {
        setRetrying(false);
      }
    };
    return (
      <div role="alert" className="p-8 text-center text-[var(--text-primary)]">
        <p>{t('session.loadProfileFailed')}</p>
        <button
          type="button"
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-primary-hover)] sm:min-h-9"
          onClick={() => void retry()}
        >
          {t('session.retry')}
        </button>
      </div>
    );
  }

  const sellerUser: UserProfile = {
    ...user,
    isSellerActive: Boolean(user.isSellerActive && !user.isShopSuspended),
    currentMode: 'SELLER',
  };

  return <SellerContext.Provider value={sellerUser}>{children}</SellerContext.Provider>;
}
