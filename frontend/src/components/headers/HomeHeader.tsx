import React, { useState, useRef, useEffect, useId } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Role } from '@nexus/contracts';
import {
  Store,
  Globe,
  Languages,
  MessageSquare,
  Bell,
  HelpCircle,
  ChevronDown,
  User,
  Check,
  Search,
  ShoppingCart,
  ShoppingBag,
  X,
  Menu,
} from 'lucide-react';
import { getCartItems } from '@/features/cart/services/cart';
import { useAuth } from '../../contexts/AuthContext';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { SUPPORTED_LANGUAGES, normalizeLanguage } from '../../i18n/config';
import { getNotificationUnreadCount } from '@/features/notifications/services/notifications';
import {
  notificationUnreadCountQueryKey,
  subscribeNotificationsToQueryCache,
} from '../../lib/socketManager';
import { queryClient } from '../../lib/queryClient';
import type { CartItem as StoredCartItem } from '@/features/cart/types/cart.types';
import type { NotificationItem } from '@/features/notifications/types/notification.types';
import { useToast } from '../ToastNotification';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '../common/SafeImage';
import ThemeToggle from '../common/ThemeToggle';
import { Badge, Button } from '../ui';
import { ROUTES } from '../../routes/paths';
import NotificationDropdown from './NotificationDropdown';
import CartDropdownPanel from './CartDropdownPanel';
import UserDropdownMenu from './UserDropdownMenu';
import UpgradeSellerModal from './UpgradeSellerModal';

export type { NotificationItem };

export interface CartItem {
  id: string | number;
  name: string;
  price: string;
  qty?: number;
  img?: string;
}

export interface HomeHeaderProps {
  userName?: string;
  userEmail?: string;
  userAvatar?: string | null;
  isLoggedIn?: boolean;
  cartCount?: number;
  logoPath?: string;
  trendingKeywords?: string[];
  notifications?: NotificationItem[];
  cartItems?: CartItem[];
  onSearch?: (query: string, floor: string) => void;
  onKeywordClick?: (keyword: string) => void;
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
  onLogoutClick?: () => void;
}

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  userName,
  userEmail,
  userAvatar,
  isLoggedIn,
  cartCount = 0,
  logoPath = '/images/logo.png',
  trendingKeywords = [],
  notifications = [],
  cartItems = [],
  onSearch,
  onKeywordClick,
  onLoginClick,
  onRegisterClick,
  onLogoutClick,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const {
    user: profile,
    storedUser,
    isAuthenticated: authIsLoggedIn,
    switchActiveMode,
    refreshProfile,
  } = useAuth();
  const [storedCart, setStoredCart] = useState<StoredCartItem[]>(() => getCartItems());
  const { data: unreadData } = useQuery({
    queryKey: notificationUnreadCountQueryKey,
    queryFn: getNotificationUnreadCount,
    enabled: authIsLoggedIn,
  });
  const realUnreadCount = authIsLoggedIn ? (unreadData?.unreadCount ?? 0) : 0;

  useEffect(() => {
    if (!authIsLoggedIn) return;
    return subscribeNotificationsToQueryCache();
  }, [authIsLoggedIn]);

  useEffect(() => {
    const syncCart = () => setStoredCart(getCartItems());
    window.addEventListener('nexus:cart-change', syncCart);
    window.addEventListener('storage', syncCart);
    return () => {
      window.removeEventListener('nexus:cart-change', syncCart);
      window.removeEventListener('storage', syncCart);
    };
  }, []);

  const effectiveCartCount =
    cartCount > 0 ? cartCount : storedCart.reduce((acc, c) => acc + c.qty, 0);
  const effectiveCartItems =
    cartItems.length > 0
      ? cartItems
      : storedCart.map((i) => ({
          id: i.id,
          name: i.name,
          price: i.formattedPrice,
          img: i.img,
          qty: i.qty,
          selections: i.selections,
        }));

  const { t, i18n } = useTranslation('common');
  const currentLang = normalizeLanguage(i18n.resolvedLanguage || i18n.language);

  const effectiveLoggedIn = isLoggedIn ?? authIsLoggedIn;
  const displayUserName =
    userName ||
    profile?.fullName ||
    storedUser?.fullName ||
    storedUser?.email ||
    t('header.accountFallback');
  const displayUserEmail = userEmail ?? profile?.email ?? storedUser?.email;
  const displayUserAvatar =
    userAvatar !== undefined ? userAvatar : (profile?.avatarUrl ?? storedUser?.avatarUrl);

  const [isTogglingSeller, setIsTogglingSeller] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);

  const [prevPathname, setPrevPathname] = useState(location.pathname);
  if (prevPathname !== location.pathname) {
    setPrevPathname(location.pathname);
    if (showMobileDrawer) {
      setShowMobileDrawer(false);
    }
  }

  const mobileDrawerId = useId();
  const floorMenuId = useId();
  const langMenuId = useId();
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!showMobileDrawer) {
      return;
    }

    mobileDrawerCloseRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowMobileDrawer(false);
        mobileMenuTriggerRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showMobileDrawer]);

  const closeMobileDrawer = () => {
    setShowMobileDrawer(false);
    mobileMenuTriggerRef.current?.focus();
  };

  const handleOpenChat = () => {
    setShowMobileDrawer(false);
    window.dispatchEvent(new CustomEvent('nexus:open-chat'));
  };

  const handleToggleSeller = async () => {
    setShowMobileDrawer(false);
    if (!effectiveLoggedIn) {
      if (onLoginClick) onLoginClick();
      else navigate(ROUTES.LOGIN);
      return;
    }
    if (profile?.role !== Role.SELLER && profile?.role !== Role.ADMIN) {
      handleOpenUpgradeModal();
      return;
    }
    setIsTogglingSeller(true);
    try {
      await switchActiveMode('SELLER');
      toast.success(t('header.sellerModeActivated'));
      if (profile.role === Role.SELLER) navigate(ROUTES.SELLER);
    } catch (err: unknown) {
      toast.error(toUserErrorMessage(err, t('header.modeSwitchFailed')));
    } finally {
      setIsTogglingSeller(false);
    }
  };

  const handleOpenUpgradeModal = () => {
    setShowMobileDrawer(false);
    if (!effectiveLoggedIn) {
      if (onLoginClick) onLoginClick();
      else navigate(ROUTES.LOGIN);
      return;
    }
    if (profile?.role === Role.SELLER) {
      void switchActiveMode('SELLER')
        .then(() => {
          navigate(ROUTES.SELLER_SETTINGS);
        })
        .catch((err: unknown) => {
          toast.error(toUserErrorMessage(err, t('header.cannotSwitchSellerMode')));
        });
      return;
    }
    setShowUpgradeModal(true);
  };

  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const [selectedFloorKey, setSelectedFloorKey] = useState<
    'all' | 'liveAuction' | 'buyNow' | 'tech' | 'collectibles'
  >('all');
  const [showFloorMenu, setShowFloorMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCartPanel, setShowCartPanel] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const floorRef = useRef<HTMLDivElement>(null);
  const cartRef = useRef<HTMLDivElement>(null);

  const languages = SUPPORTED_LANGUAGES.map((item) => ({
    code: item.code,
    shortLabel: item.shortLabel,
    label: item.label,
  }));

  const floorKeys = ['all', 'liveAuction', 'buyNow', 'tech', 'collectibles'] as const;
  const selectedFloor = t(`header.floors.${selectedFloorKey}`);
  const mobileFloorLabel =
    selectedFloorKey === 'all' ? t('header.allCategoriesShort') : selectedFloor;

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;

      if (langRef.current && !langRef.current.contains(target)) {
        setShowLangMenu(false);
      }

      if (notifRef.current && !notifRef.current.contains(target)) {
        setShowNotifMenu(false);
      }

      if (userRef.current && !userRef.current.contains(target)) {
        setShowUserMenu(false);
      }

      if (floorRef.current && !floorRef.current.contains(target)) {
        setShowFloorMenu(false);
      }

      if (cartRef.current && !cartRef.current.contains(target)) {
        setShowCartPanel(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }

    if (onSearch) {
      onSearch(searchQuery, selectedFloor);
    }
  };

  const totalNotifUnread =
    realUnreadCount > 0 ? realUnreadCount : notifications.filter((n) => n.unread).length;

  return (
    <header className="home-header sticky top-0 z-[1000] w-full border-b border-[var(--border-default)] bg-[var(--bg-surface)] font-sans text-[var(--text-primary)] shadow-sm">
      {/* Desktop Utility Bar */}
      <div className="hidden h-10 items-center border-b border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] md:flex">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-2 px-4 py-1">
          <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
            <button
              type="button"
              onClick={() => void handleToggleSeller()}
              disabled={isTogglingSeller}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 font-medium transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              title={
                profile?.role === Role.SELLER || profile?.role === Role.ADMIN
                  ? t('header.toggleSellerTitle')
                  : t('header.becomeSellerTitle')
              }
            >
              <Store size={14} className="shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">{t('header.sellerChannel')}</span>
              <span className="lg:hidden">{t('header.sellerShort')}</span>
              {(profile?.role === Role.SELLER || profile?.role === Role.ADMIN) && (
                <Badge variant={profile.isSellerActive ? 'success' : 'secondary'} size="sm">
                  {isTogglingSeller
                    ? '…'
                    : profile.isSellerActive
                      ? t('header.on')
                      : t('header.off')}
                </Badge>
              )}
            </button>

            <span className="text-xs text-[var(--border-strong)]" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={handleOpenUpgradeModal}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 font-medium transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              <ShoppingBag size={14} className="shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">
                {profile?.role === Role.SELLER
                  ? t('header.sellerProfile')
                  : t('header.becomeSeller')}
              </span>
              <span className="lg:hidden">{t('header.sellerShort')}</span>
            </button>

            <span className="text-xs text-[var(--border-strong)]" aria-hidden="true">
              |
            </span>

            <div className="flex items-center gap-1 whitespace-nowrap">
              <span className="hidden text-xs text-[var(--text-muted)] xl:inline">
                {t('header.connect')}
              </span>

              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label={t('header.facebookAria')}
                title={t('header.facebookAria')}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
              >
                <Globe size={14} aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={handleOpenChat}
                aria-label={t('header.chatAria')}
                title={t('header.chatAria')}
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
              >
                <MessageSquare size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                onClick={() => setShowNotifMenu(!showNotifMenu)}
                aria-expanded={showNotifMenu}
                aria-label={t('header.openNotificationsAria')}
                title={t('nav.notifications')}
              >
                <div className="relative inline-flex">
                  <Bell size={14} aria-hidden="true" />

                  {(realUnreadCount > 0 || notifications.some((n) => n.unread)) && (
                    <span className="absolute -right-1.5 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[var(--color-danger)] px-0.5 text-[9px] font-bold text-white tabular-nums">
                      {realUnreadCount > 99 ? '99+' : realUnreadCount > 0 ? realUnreadCount : ''}
                    </span>
                  )}
                </div>

                <span className="hidden lg:inline">{t('nav.notifications')}</span>
              </button>

              <NotificationDropdown
                isOpen={showNotifMenu}
                onClose={() => setShowNotifMenu(false)}
                onCountChange={(cnt) =>
                  queryClient.setQueryData(notificationUnreadCountQueryKey, { unreadCount: cnt })
                }
              />
            </div>

            <span className="text-xs text-[var(--border-strong)]" aria-hidden="true">
              |
            </span>

            <Link
              to={ROUTES.CONTACT}
              className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              title={t('header.helpCenter')}
            >
              <HelpCircle size={14} className="shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">{t('header.helpCenter')}</span>
            </Link>

            <span className="text-xs text-[var(--border-strong)]" aria-hidden="true">
              |
            </span>

            <ThemeToggle compact className="min-h-8 sm:min-h-8" />

            <span className="text-xs text-[var(--border-strong)]" aria-hidden="true">
              |
            </span>

            <div className="relative" ref={langRef}>
              <button
                type="button"
                className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                onClick={() => setShowLangMenu(!showLangMenu)}
                aria-expanded={showLangMenu}
                aria-controls={langMenuId}
                title={t('language.label')}
              >
                <Languages size={14} className="shrink-0" aria-hidden="true" />

                <span className="hidden lg:inline">
                  {languages.find((l) => l.code === currentLang)?.label}
                </span>
                <span className="text-[11px] font-semibold uppercase lg:hidden">{currentLang}</span>

                <ChevronDown
                  size={13}
                  aria-hidden="true"
                  className={`shrink-0 transition-transform ${showLangMenu ? 'rotate-180' : ''}`}
                />
              </button>

              {showLangMenu && (
                <div
                  id={langMenuId}
                  className="animate-home-popover-enter motion-reduce:animate-none absolute right-0 top-[calc(100%+6px)] z-[1100] w-[170px] overflow-hidden rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
                >
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      className={`flex min-h-9 w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] ${
                        currentLang === lang.code
                          ? 'font-semibold text-[var(--color-primary)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                      onClick={() => {
                        void i18n.changeLanguage(lang.code);
                        setShowLangMenu(false);
                      }}
                    >
                      <span className="flex items-center gap-2">
                        <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                          {lang.shortLabel}
                        </span>
                        <span>{lang.label}</span>
                      </span>

                      {currentLang === lang.code && (
                        <Check
                          size={14}
                          className="text-[var(--color-primary)]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="text-xs text-[var(--border-strong)]" aria-hidden="true">
              |
            </span>

            {effectiveLoggedIn ? (
              <div className="relative" ref={userRef}>
                <button
                  type="button"
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  aria-expanded={showUserMenu}
                  aria-label={t('header.accountMenuAria')}
                >
                  {displayUserAvatar ? (
                    <SafeImage
                      src={displayUserAvatar}
                      alt={displayUserName}
                      aspectRatio="square"
                      referrerPolicy="no-referrer"
                      containerClassName="size-[22px] shrink-0 rounded-full border border-[var(--border-default)]"
                    />
                  ) : (
                    <div className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white">
                      <User size={13} aria-hidden="true" />
                    </div>
                  )}

                  <span className="max-w-[85px] truncate font-semibold text-[var(--text-primary)] lg:max-w-[130px]">
                    {displayUserName}
                  </span>

                  <ChevronDown
                    size={13}
                    aria-hidden="true"
                    className={`shrink-0 transition-transform ${showUserMenu ? 'rotate-180' : ''}`}
                  />
                </button>

                <UserDropdownMenu
                  isOpen={showUserMenu}
                  onClose={() => setShowUserMenu(false)}
                  profile={profile}
                  displayUserName={displayUserName}
                  displayUserEmail={displayUserEmail}
                  displayUserAvatar={displayUserAvatar}
                  onLogoutClick={onLogoutClick}
                />
              </div>
            ) : (
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <button
                  type="button"
                  className="inline-flex min-h-8 cursor-pointer items-center rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                  onClick={onLoginClick ?? (() => navigate(ROUTES.LOGIN))}
                >
                  {t('nav.login')}
                </button>

                <span className="text-xs text-[var(--border-strong)]" aria-hidden="true">
                  |
                </span>

                <button
                  type="button"
                  className="inline-flex min-h-8 cursor-pointer items-center rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                  onClick={onRegisterClick ?? (() => navigate(ROUTES.REGISTER))}
                >
                  {t('nav.register')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="bg-[var(--bg-surface)] py-2.5 sm:py-3">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center gap-2 px-3 sm:flex-nowrap sm:gap-4 sm:px-4 md:gap-6">
          <div className="flex items-center gap-2">
            <button
              ref={mobileMenuTriggerRef}
              type="button"
              onClick={() => setShowMobileDrawer(true)}
              aria-label={t('header.openMenu')}
              aria-expanded={showMobileDrawer}
              aria-controls={mobileDrawerId}
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] md:hidden"
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <Link
              to={ROUTES.HOME}
              className="flex min-h-11 shrink-0 items-center rounded-lg transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0"
              title="NEXUS Platform"
            >
              <SafeImage
                src={logoPath}
                fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                alt="NEXUS Logo"
                className="block h-[36px] w-auto object-contain sm:h-[46px] md:h-[52px]"
              />
            </Link>
          </div>

          <div className="order-3 flex w-full min-w-0 flex-col gap-1.5 sm:order-none sm:flex-1">
            <form
              className="flex items-center rounded-full border-2 border-[var(--color-primary)] bg-[var(--bg-surface)] py-0.5 pl-2.5 pr-0.5 shadow-xs transition-colors focus-within:border-[var(--color-primary-hover)] sm:pl-3.5"
              onSubmit={handleSearchSubmit}
            >
              <div className="relative shrink-0" ref={floorRef}>
                <button
                  type="button"
                  aria-expanded={showFloorMenu}
                  aria-controls={floorMenuId}
                  className="flex min-h-11 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border-0 bg-transparent px-2 py-1.5 text-xs font-bold text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9 sm:gap-1.5 sm:px-2.5 sm:text-[13px]"
                  onClick={() => setShowFloorMenu(!showFloorMenu)}
                >
                  <span className="max-w-[76px] truncate sm:hidden">{mobileFloorLabel}</span>
                  <span className="hidden sm:inline">{selectedFloor}</span>

                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`shrink-0 transition-transform ${showFloorMenu ? 'rotate-180' : ''}`}
                  />
                </button>

                {showFloorMenu && (
                  <div
                    id={floorMenuId}
                    className="animate-home-popover-enter motion-reduce:animate-none absolute left-0 top-[calc(100%+10px)] z-[1200] w-[210px] max-w-[calc(100vw-2rem)] rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
                  >
                    {floorKeys.map((floorKey) => (
                      <button
                        key={floorKey}
                        type="button"
                        className={`min-h-11 w-full cursor-pointer rounded-md border-0 px-3 py-2 text-left text-[13px] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] sm:min-h-9 ${
                          selectedFloorKey === floorKey
                            ? 'bg-[var(--color-primary)]/10 font-bold text-[var(--color-primary)]'
                            : 'bg-transparent text-[var(--text-primary)]'
                        }`}
                        onClick={() => {
                          setSelectedFloorKey(floorKey);
                          setShowFloorMenu(false);
                        }}
                      >
                        {t(`header.floors.${floorKey}`)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mx-1 h-6 w-px shrink-0 bg-[var(--border-default)] sm:mx-1.5" />

              <div className="relative flex min-w-0 flex-1 items-center">
                <input
                  type="text"
                  aria-label={t('header.searchAria')}
                  className="min-h-10 w-full border-0 bg-transparent px-1.5 py-2 pr-9 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] sm:text-[13px]"
                  placeholder={t('header.searchFullPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />

                {searchQuery && (
                  <button
                    type="button"
                    aria-label={t('header.clearSearchAria')}
                    className="absolute right-0.5 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
                    onClick={() => setSearchQuery('')}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                aria-label={t('header.searchAria')}
                className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--color-primary)] px-3 text-white transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9 sm:w-14"
              >
                <Search size={18} aria-hidden="true" />
              </button>
            </form>

            {trendingKeywords.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pl-2 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <span className="shrink-0 text-[var(--text-muted)]">{t('header.trending')}</span>

                <div className="flex items-center gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {trendingKeywords.map((kw, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap border-0 bg-transparent px-0 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-0 sm:py-0"
                      onClick={() => {
                        setSearchQuery(kw);
                        if (onKeywordClick) {
                          onKeywordClick(kw);
                        }
                        if (onSearch) {
                          onSearch(kw, selectedFloor);
                        }
                      }}
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="relative ml-auto shrink-0 sm:ml-0" ref={cartRef}>
            <button
              type="button"
              aria-expanded={showCartPanel}
              aria-label={t('header.cartAria', { count: effectiveCartCount })}
              className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[var(--text-primary)] transition-colors hover:border-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:px-3.5 sm:py-2"
              onClick={() => setShowCartPanel(!showCartPanel)}
            >
              <div className="relative flex items-center">
                <ShoppingCart
                  size={20}
                  className="text-[var(--color-primary)]"
                  aria-hidden="true"
                />
                {effectiveCartCount > 0 && (
                  <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-bold text-white tabular-nums">
                    {effectiveCartCount > 99 ? '99+' : effectiveCartCount}
                  </span>
                )}
              </div>

              <span className="hidden whitespace-nowrap text-xs font-bold text-[var(--text-primary)] sm:inline sm:text-sm">
                {t('nav.cart')}
              </span>
            </button>

            <CartDropdownPanel
              isOpen={showCartPanel}
              cartItems={effectiveCartItems}
              onClose={() => setShowCartPanel(false)}
            />
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer (< md) */}
      {showMobileDrawer && (
        <div className="fixed inset-0 z-[1200] flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={closeMobileDrawer}
            aria-hidden="true"
          />
          <div
            id={mobileDrawerId}
            role="dialog"
            aria-modal="true"
            aria-label={t('header.mobileMenuTitle')}
            className="relative z-10 flex h-full w-[min(320px,85vw)] flex-col overflow-y-auto border-r border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-[var(--text-primary)] shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
              <span className="text-sm font-bold text-[var(--text-primary)]">
                {t('header.mobileMenuTitle')}
              </span>
              <Button
                ref={mobileDrawerCloseRef}
                type="button"
                variant="ghost"
                size="icon"
                onClick={closeMobileDrawer}
                aria-label={t('header.closeMenu')}
              >
                <X size={18} aria-hidden="true" />
              </Button>
            </div>

            {effectiveLoggedIn ? (
              <div className="mb-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3">
                <div className="mb-2 flex items-center gap-3">
                  {displayUserAvatar ? (
                    <SafeImage
                      src={displayUserAvatar}
                      alt={displayUserName}
                      aspectRatio="square"
                      referrerPolicy="no-referrer"
                      containerClassName="size-10 shrink-0 rounded-full border border-[var(--border-default)]"
                    />
                  ) : (
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white">
                      <User size={18} aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {displayUserName}
                    </p>
                    {displayUserEmail && (
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        {displayUserEmail}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <Link
                    to={ROUTES.BUYER}
                    onClick={() => setShowMobileDrawer(false)}
                    className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
                  >
                    {t('nav.buyerPortal')}
                  </Link>
                  <Link
                    to={ROUTES.BUYER_ORDERS}
                    onClick={() => setShowMobileDrawer(false)}
                    className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
                  >
                    {t('header.myOrders')}
                  </Link>
                  <Link
                    to={ROUTES.BUYER_NOTIFICATIONS}
                    onClick={() => setShowMobileDrawer(false)}
                    className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
                  >
                    <span>{t('nav.notifications')}</span>
                    {totalNotifUnread > 0 && (
                      <Badge variant="danger" size="sm" className="tabular-nums">
                        {totalNotifUnread > 99 ? '99+' : totalNotifUnread}
                      </Badge>
                    )}
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mb-4 grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowMobileDrawer(false);
                    if (onLoginClick) onLoginClick();
                    else navigate(ROUTES.LOGIN);
                  }}
                >
                  {t('nav.login')}
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setShowMobileDrawer(false);
                    if (onRegisterClick) onRegisterClick();
                    else navigate(ROUTES.REGISTER);
                  }}
                >
                  {t('nav.register')}
                </Button>
              </div>
            )}

            <nav aria-label={t('nav.mainNavAria')} className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => void handleToggleSeller()}
                disabled={isTogglingSeller}
                className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg px-3 text-left text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2.5">
                  <Store size={16} aria-hidden="true" />
                  <span>{t('header.sellerChannel')}</span>
                </span>
                {(profile?.role === Role.SELLER || profile?.role === Role.ADMIN) && (
                  <Badge variant={profile.isSellerActive ? 'success' : 'secondary'} size="sm">
                    {isTogglingSeller
                      ? '…'
                      : profile.isSellerActive
                        ? t('header.on')
                        : t('header.off')}
                  </Badge>
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenUpgradeModal}
                className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <ShoppingBag size={16} aria-hidden="true" />
                <span>
                  {profile?.role === Role.SELLER
                    ? t('header.sellerProfile')
                    : t('header.becomeSeller')}
                </span>
              </button>

              <button
                type="button"
                onClick={handleOpenChat}
                className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <MessageSquare size={16} aria-hidden="true" />
                <span>{t('header.chatAria')}</span>
              </button>

              <Link
                to={ROUTES.CONTACT}
                onClick={() => setShowMobileDrawer(false)}
                className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <HelpCircle size={16} aria-hidden="true" />
                <span>{t('header.helpCenter')}</span>
              </Link>
            </nav>

            <div className="mt-4 space-y-4 border-t border-[var(--border-default)] pt-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  {t('theme.label')}
                </p>
                <ThemeToggle className="w-full justify-between" />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  {t('language.label')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => void i18n.changeLanguage(lang.code)}
                      className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        currentLang === lang.code
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                    >
                      <Languages size={14} aria-hidden="true" />
                      <span>{lang.shortLabel}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <UpgradeSellerModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        profile={profile}
        onSuccess={(msg) => {
          toast.success(msg);
          void refreshProfile();
        }}
      />
    </header>
  );
};

export default HomeHeader;
