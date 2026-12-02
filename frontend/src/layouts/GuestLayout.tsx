import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Role } from '@nexus/contracts';
import PageTransition from '../components/common/PageTransition';
import RouteContent from '../routes/RouteContent';
import Footer from '../components/footer';
import HomeHeader from '../components/headers/HomeHeader';
import { getStoredToken, getStoredUser } from '@/features/auth/services/auth';

function GuestLayout() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isBuyerWorkspace = pathname === '/buyer' || pathname.startsWith('/buyer/');

  if (pathname === '/' && getStoredToken() && getStoredUser()?.role === Role.SUPPORT_STAFF) {
    return <Navigate to="/staff/inbox" replace />;
  }

  return (
    <div
      className={`nexus-shell storefront-shell flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] ${isBuyerWorkspace ? 'buyer-shell' : 'min-h-screen'}`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--color-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-primary)]"
      >
        {t('nav.skipToContent')}
      </a>
      <HomeHeader
        onLoginClick={() => navigate('/login')}
        onRegisterClick={() => navigate('/register')}
        onSearch={(query) => {
          const params = new URLSearchParams();
          if (query.trim()) params.set('q', query.trim());
          navigate(`/search${params.size ? `?${params.toString()}` : ''}`);
        }}
      />
      <div
        id="main-content"
        className={isBuyerWorkspace ? 'flex min-h-0 flex-1 flex-col overflow-hidden' : 'flex-1'}
      >
        {isBuyerWorkspace ? (
          <RouteContent>
            <Outlet />
          </RouteContent>
        ) : (
          <PageTransition>
            <Outlet />
          </PageTransition>
        )}
      </div>
      <Footer className={isBuyerWorkspace ? 'buyer-footer' : undefined} />
    </div>
  );
}

export default GuestLayout;
