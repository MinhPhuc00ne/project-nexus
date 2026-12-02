import type { ReactElement, ReactNode } from 'react';
import { RefreshCw as ReloadOutlined } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui';
import { SellerButton } from './SellerUI';

export const sellerInputClass =
  'mt-2 min-h-11 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 disabled:bg-[var(--bg-elevated)] disabled:text-[var(--text-muted)] sm:min-h-10';
export const sellerLabelClass = 'block text-xs font-medium text-[var(--text-secondary)]';

export default function SellerResourceState({
  loading,
  error,
  retry,
  children,
}: {
  loading: boolean;
  error: string;
  retry: () => void;
  children: ReactNode;
}): ReactElement {
  const { t } = useTranslation('seller');
  if (loading)
    return (
      <div role="status" className="space-y-3 py-6">
        <Skeleton variant="text" lines={3} />
        <p className="text-center text-sm text-[var(--text-muted)]">{t('ui.loadingData')}</p>
      </div>
    );
  if (error)
    return (
      <div
        role="alert"
        className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
      >
        <p>{error}</p>
        <SellerButton secondary onClick={retry}>
          <ReloadOutlined /> {t('ui.retry')}
        </SellerButton>
      </div>
    );
  return <>{children}</>;
}
