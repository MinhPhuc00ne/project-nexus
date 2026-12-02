import React, { useEffect, useId, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Role } from '@nexus/contracts';
import {
  LayoutDashboard,
  User,
  Package,
  MapPin,
  Wallet,
  Heart,
  Gavel,
  ShieldAlert,
  Store,
  ChevronRight,
  Award,
  ArrowRight,
  Bell,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { toUserErrorMessage } from '../lib/apiErrors';
import { useToast } from '../components/ToastNotification';
import { UpgradeSellerModal } from '../components/headers/UpgradeSellerModal';
import SafeImage from '../components/common/SafeImage';
import { Badge, Button } from '../components/ui';
import { formatCurrency } from '../i18n/formatters';
import { ROUTES } from '../routes/paths';

interface NavItem {
  to: string;
  key:
    | 'nav.dashboard'
    | 'nav.profile'
    | 'nav.orders'
    | 'nav.addresses'
    | 'nav.wallet'
    | 'nav.wishlist'
    | 'nav.bids'
    | 'nav.reputation'
    | 'nav.notifications'
    | 'nav.disputes';
  icon: React.ReactNode;
  end?: boolean;
}

const navItems: NavItem[] = [
  {
    to: '/buyer',
    key: 'nav.dashboard',
    icon: <LayoutDashboard size={17} aria-hidden="true" />,
    end: true,
  },
  { to: '/buyer/profile', key: 'nav.profile', icon: <User size={17} aria-hidden="true" /> },
  { to: '/buyer/orders', key: 'nav.orders', icon: <Package size={17} aria-hidden="true" /> },
  { to: '/buyer/addresses', key: 'nav.addresses', icon: <MapPin size={17} aria-hidden="true" /> },
  { to: '/buyer/wallet', key: 'nav.wallet', icon: <Wallet size={17} aria-hidden="true" /> },
  { to: '/buyer/wishlist', key: 'nav.wishlist', icon: <Heart size={17} aria-hidden="true" /> },
  { to: '/buyer/bids', key: 'nav.bids', icon: <Gavel size={17} aria-hidden="true" /> },
  { to: '/buyer/reputation', key: 'nav.reputation', icon: <Award size={17} aria-hidden="true" /> },
  {
    to: '/buyer/notifications',
    key: 'nav.notifications',
    icon: <Bell size={17} aria-hidden="true" />,
  },
  {
    to: '/buyer/disputes',
    key: 'nav.disputes',
    icon: <ShieldAlert size={17} aria-hidden="true" />,
  },
];

export default function BuyerLayout() {
  const { t } = useTranslation(['buyer', 'common']);
  const { user: profile, switchActiveMode } = useAuth();
  const toast = useToast();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const portalDrawerId = useId();
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [prevPathname, setPrevPathname] = useState(location.pathname);

  if (prevPathname !== location.pathname) {
    setPrevPathname(location.pathname);
    if (mobileDrawerOpen) {
      setMobileDrawerOpen(false);
    }
  }

  const hasSellerRole = profile?.role === Role.SELLER;

  // Sync active mode to BUYER while browsing the Buyer area (/buyer/*)
  useEffect(() => {
    if (profile && profile.role === Role.SELLER && profile.currentMode === 'SELLER') {
      void switchActiveMode('BUYER').catch(() => undefined);
    }
  }, [profile, switchActiveMode]);

  useEffect(() => {
    if (!mobileDrawerOpen) {
      return;
    }

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileDrawerOpen(false);
        triggerButtonRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileDrawerOpen]);

  const handleCloseDrawer = () => {
    setMobileDrawerOpen(false);
    triggerButtonRef.current?.focus();
  };

  const handleGoToSellerCenter = async () => {
    setMobileDrawerOpen(false);
    try {
      await switchActiveMode('SELLER');
      navigate(ROUTES.SELLER);
    } catch (err: unknown) {
      toast.error(toUserErrorMessage(err, t('common:header.modeSwitchFailed')));
    }
  };

  const activeNavItem = navItems.find((item) => item.to === location.pathname);
  const currentSectionLabel = activeNavItem
    ? t(`buyer:${activeNavItem.key}`)
    : location.pathname === ROUTES.BUYER
      ? t('common:nav.buyerPortal')
      : t('common:actions.viewDetails');

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="space-y-4">
      {/* User Profile Card */}
      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-3.5">
          {profile?.avatarUrl ? (
            <SafeImage
              src={profile.avatarUrl}
              alt={profile.fullName || t('buyer:layout.defaultName')}
              aspectRatio="square"
              containerClassName="size-12 shrink-0 rounded-lg border border-[var(--border-default)]"
            />
          ) : (
            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-lg font-bold text-white">
              {profile?.fullName ? profile.fullName.charAt(0).toUpperCase() : 'U'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">
              {profile?.fullName || t('buyer:layout.defaultName')}
            </h3>
            <p className="truncate text-xs text-[var(--text-muted)]">
              {profile?.email || t('buyer:layout.noEmail')}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge variant="primary" size="sm">
                {t('buyer:layout.roleBadge')}
              </Badge>
              {hasSellerRole && (
                <Badge variant="secondary" size="sm">
                  {t('buyer:layout.hasShop')}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Balance & Reputation Boxes */}
        <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-default)] pt-3 text-xs">
          <div className="rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2.5">
            <div className="mb-0.5 flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
              <Wallet
                size={12}
                className="shrink-0 text-[var(--color-primary)]"
                aria-hidden="true"
              />
              <span>{t('buyer:layout.walletBalance')}</span>
            </div>
            <span className="block truncate text-xs font-bold text-[var(--color-primary)] tabular-nums">
              {formatCurrency(Number(profile?.wallet?.balance ?? 0))}
            </span>
          </div>
          <div className="rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2.5">
            <div className="mb-0.5 flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
              <Award
                size={12}
                className="shrink-0 text-[var(--color-primary)]"
                aria-hidden="true"
              />
              <span>{t('buyer:layout.reputationScore')}</span>
            </div>
            <span className="block truncate text-xs font-bold text-[var(--text-primary)] tabular-nums">
              {profile?.reputationScore ?? 100} ({profile?.trustLevel ?? 'STANDARD'})
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav
        aria-label={t('common:nav.buyerNavAria')}
        className="space-y-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-2 shadow-xs"
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                isActive
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--color-primary)]'
              }`
            }
          >
            {item.icon}
            <span className="flex-1">{t(`buyer:${item.key}`)}</span>
          </NavLink>
        ))}
      </nav>

      {/* Switch to Seller or Upgrade to Seller Card */}
      {hasSellerRole ? (
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs">
          <div className="mb-1 flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
            <Store size={15} className="shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{t('buyer:layout.sellerCenterTitle')}</span>
          </div>
          <p className="mb-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {t('buyer:layout.sellerCenterDesc')}
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => void handleGoToSellerCenter()}
            className="w-full"
          >
            <span>{t('buyer:layout.switchToSeller')}</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs">
          <div className="mb-1 flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
            <Store size={15} className="shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{t('buyer:layout.openShopTitle')}</span>
          </div>
          <p className="mb-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {t('buyer:layout.openShopDesc')}
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              onNavigate?.();
              setShowUpgradeModal(true);
            }}
            className="w-full"
          >
            {t('buyer:layout.registerSeller')}
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[var(--bg-canvas)] py-5 text-[var(--text-primary)] sm:py-7">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label={t('common:header.breadcrumbAria')}
          className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)] sm:mb-5 sm:gap-2"
        >
          <NavLink
            to={ROUTES.HOME}
            className="inline-flex min-h-11 items-center font-medium transition-colors hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0"
          >
            {t('common:nav.home')}
          </NavLink>
          <ChevronRight size={13} aria-hidden="true" />
          <span className="font-semibold text-[var(--text-primary)]">
            {t('common:nav.buyerPortal')}
          </span>
          {location.pathname !== ROUTES.BUYER && (
            <>
              <ChevronRight size={13} aria-hidden="true" />
              <span className="font-medium text-[var(--text-secondary)]">
                {activeNavItem ? t(`buyer:${activeNavItem.key}`) : t('common:actions.viewDetails')}
              </span>
            </>
          )}
        </nav>

        {/* Mobile/Tablet Portal Drawer Trigger (< lg) */}
        <div className="mb-4 lg:hidden">
          <Button
            ref={triggerButtonRef}
            type="button"
            variant="outline"
            onClick={() => setMobileDrawerOpen(true)}
            aria-expanded={mobileDrawerOpen}
            aria-controls={portalDrawerId}
            aria-label={t('common:nav.openPortalMenu')}
            className="min-h-11 w-full justify-between"
          >
            <span className="flex items-center gap-2 font-semibold">
              <Menu size={18} aria-hidden="true" />
              <span>{currentSectionLabel}</span>
            </span>
            <ChevronRight size={16} className="text-[var(--text-muted)]" aria-hidden="true" />
          </Button>
        </div>

        {/* Mobile/Tablet Portal Slide-Over Drawer */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-[1050] flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
              onClick={handleCloseDrawer}
              aria-hidden="true"
            />
            <div
              id={portalDrawerId}
              role="dialog"
              aria-modal="true"
              aria-label={t('common:nav.portalNavigation')}
              className="relative z-10 flex h-full w-[min(320px,85vw)] flex-col overflow-y-auto border-r border-[var(--border-default)] bg-[var(--bg-canvas)] p-4 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  {t('common:nav.portalNavigation')}
                </span>
                <Button
                  ref={closeButtonRef}
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleCloseDrawer}
                  aria-label={t('common:nav.closePortalMenu')}
                >
                  <X size={18} aria-hidden="true" />
                </Button>
              </div>
              {renderSidebarContent(() => setMobileDrawerOpen(false))}
            </div>
          </div>
        )}

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Desktop Left Column: Buyer Navigation Sidebar */}
          <aside className="hidden lg:col-span-4 lg:block xl:col-span-3">
            {renderSidebarContent()}
          </aside>

          {/* Right Column: Dynamic Content Outlet */}
          <section className="min-h-[500px] lg:col-span-8 xl:col-span-9">
            <Outlet />
          </section>
        </div>
      </div>

      {/* Upgrade Seller Modal */}
      <UpgradeSellerModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        profile={profile}
      />
    </div>
  );
}
