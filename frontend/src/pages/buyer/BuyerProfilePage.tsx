import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, Skeleton } from '@/components/ui';
import ProfileEditor from '../../components/profile/ProfileEditor';
import { useAuth } from '../../contexts/AuthContext';
import BuyerBidsPage from './BuyerBidsPage';

export default function BuyerProfilePage() {
  const { t } = useTranslation('buyer');
  const { user, token, isLoading, refreshProfile } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const showAuctionOffers = searchParams.get('tab') === 'auction-offers';

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (isLoading) {
    return (
      <div role="status" aria-busy="true" aria-label={t('profile.loading')} className="space-y-4">
        <span className="sr-only">{t('profile.loading')}</span>
        <Card className="p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <Skeleton variant="text" className="h-5 w-44" />
              <Skeleton variant="text" className="h-3.5 w-64" />
            </div>
            <Skeleton variant="rectangular" className="h-7 w-28 rounded-md" />
          </div>
        </Card>
        <Card className="space-y-4 p-6">
          <div className="flex items-center gap-4">
            <Skeleton variant="rectangular" className="size-14 rounded-lg" />
            <div className="space-y-2">
              <Skeleton variant="text" className="h-4 w-40" />
              <Skeleton variant="text" className="h-3 w-52" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton variant="rectangular" className="h-10 rounded-md" />
            <Skeleton variant="rectangular" className="h-10 rounded-md" />
          </div>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <Card className="p-10 text-center">
        <p role="alert" className="text-sm text-[var(--text-secondary)]">
          {t('profile.loadError')}
        </p>
        <Button type="button" onClick={() => void refreshProfile()} className="mt-4">
          {t('profile.retry')}
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-[var(--text-primary)]">{t('profile.title')}</h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t('profile.subtitle')}</p>
        </div>
        <Badge variant="primary" size="md">
          {t('profile.modeBadge')}
        </Badge>
      </Card>

      <nav
        aria-label={t('profile.tabsAria')}
        className="flex gap-2 overflow-x-auto border-b border-[var(--border-default)]"
      >
        <Link
          to="/buyer/profile"
          aria-current={!showAuctionOffers ? 'page' : undefined}
          className={`inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
            !showAuctionOffers
              ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--color-primary)]'
          }`}
        >
          {t('profile.tabPersonalInfo')}
        </Link>
        <Link
          to="/buyer/profile?tab=auction-offers"
          aria-current={showAuctionOffers ? 'page' : undefined}
          className={`inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
            showAuctionOffers
              ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--color-primary)]'
          }`}
        >
          {t('profile.tabAuctionOffers')}
        </Link>
      </nav>

      {showAuctionOffers ? (
        <BuyerBidsPage key={user.id} purchasesOnly />
      ) : (
        <ProfileEditor key={user.id} profile={user} />
      )}
    </div>
  );
}
