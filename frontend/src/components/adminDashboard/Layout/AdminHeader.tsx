import { ChevronDown, Menu, ShieldCheck, Radio, LogOut, Settings2, UserRound } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { clearAuthSession } from '@/features/auth/services/auth';
import type { UserProfile } from '@/features/account/services/users';
import LanguageSwitcher from '../../common/LanguageSwitcher';
import ThemeToggle from '../../common/ThemeToggle';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../../common/SafeImage';
import AdminNotifications from './AdminNotifications';
import { useToast } from '../../ToastNotification';
import LogoutConfirmDialog from '../../auth/LogoutConfirmDialog';
import { dashboardChrome } from '../../dashboard/dashboardChrome';

// Header receives account already verified by AdminLayout via /users/me; does not re-fetch API.
// onMenu opens the mobile sidebar; notifications are fetched from the API for the current account.
export default function AdminHeader({
  onMenu,
  user,
}: {
  onMenu: () => void;
  user: UserProfile;
  pendingCount?: number;
}) {
  // Local state only toggles the notification popover without mutating domain data.
  const { t } = useTranslation(['admin', 'common']);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const userButtonRef = useRef<HTMLButtonElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const userMenuId = useId();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Clicking outside closes the dropdown; Escape closes it and restores focus to the account button.
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!userMenuRef.current?.contains(event.target)) setShowUserMenu(false);
      if (!notificationRef.current?.contains(event.target)) setShowNotifications(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (showUserMenu) userButtonRef.current?.focus();
      setShowUserMenu(false);
      setShowNotifications(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [showUserMenu]);

  // Close open popovers on route change while AdminLayout keeps the header mounted.
  useEffect(() => {
    setShowUserMenu(false);
    setShowNotifications(false);
  }, [pathname]);

  const displayName = user.fullName || user.email;
  const initials = (user?.fullName || user?.email || '')
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const handleLogout = () => {
    setShowUserMenu(false);
    setIsLogoutConfirmOpen(true);
  };

  return (
    <header className={`relative ${dashboardChrome.header}`}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenu}
          aria-label={t('admin:header.openMenu')}
          className={dashboardChrome.menuButton}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <span className="flex items-center gap-2 rounded-full bg-[var(--color-primary)]/10 px-3 py-2 text-[10px] font-bold text-[var(--color-primary)]">
          <ShieldCheck size={13} aria-hidden="true" />
          {t('admin:header.panelTitle')}
        </span>
        <span className="hidden items-center gap-2 text-[11px] text-[var(--text-muted)] xl:flex">
          <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          {t('admin:header.clusterStatus')}
        </span>
        <span className="hidden items-center gap-2 rounded-full bg-[var(--color-primary)]/10 px-3 py-1.5 text-[10px] font-semibold text-[var(--color-primary)] 2xl:flex">
          <Radio size={13} aria-hidden="true" />
          {t('admin:header.broadcastReady')}
        </span>
      </div>
      <div className={dashboardChrome.headerActions} data-admin="topbar-right">
        <ThemeToggle compact />
        <LanguageSwitcher compact />
        <div ref={notificationRef} className="relative">
          <AdminNotifications
            key={user.id}
            userId={user.id}
            isOpen={showNotifications}
            onToggle={() => {
              setShowNotifications(!showNotifications);
              setShowUserMenu(false);
            }}
          />
        </div>
        {/* Account: click name/avatar to open account menu, navigate, or log out. */}
        <div
          ref={userMenuRef}
          className="relative"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setShowUserMenu(false);
          }}
        >
          <button
            ref={userButtonRef}
            type="button"
            aria-label={t('admin:header.accountOptionsAria')}
            aria-expanded={showUserMenu}
            aria-controls={userMenuId}
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifications(false);
            }}
            className={dashboardChrome.accountButton}
          >
            <span className="hidden max-w-36 text-right sm:block">
              <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
                {displayName}
              </span>
              <span className="mt-0.5 block text-[9px] font-bold tracking-wider text-[var(--color-primary)]">
                {user.role}
              </span>
            </span>
            <span className={dashboardChrome.avatar}>
              {user?.avatarUrl ? (
                <SafeImage
                  src={user.avatarUrl}
                  fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                  alt={displayName}
                  className="size-full object-cover"
                />
              ) : (
                initials || <UserRound size={18} aria-hidden="true" />
              )}
            </span>
            <ChevronDown
              size={13}
              aria-hidden="true"
              className={`text-[var(--text-muted)] transition-transform ${showUserMenu ? 'rotate-180' : ''}`}
            />
          </button>

          {showUserMenu && (
            <div id={userMenuId} className={dashboardChrome.accountMenu}>
              {/* Signed-in account details; remains visible when header name is hidden on mobile. */}
              <div className="mb-2 border-b border-[var(--border-default)] px-3 py-3">
                <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {displayName}
                </p>
                {user?.email && (
                  <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{user.email}</p>
                )}
              </div>
              <Link
                to="/admin/settings"
                className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--color-primary)] sm:min-h-9"
                onClick={() => setShowUserMenu(false)}
              >
                <Settings2 size={16} aria-hidden="true" />
                {t('admin:header.settingsLink')}
              </Link>
              <div className="my-1.5 border-t border-[var(--border-default)]" />
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 sm:min-h-9"
              >
                <LogOut size={16} aria-hidden="true" />
                {t('admin:header.logout')}
              </button>
            </div>
          )}
        </div>
      </div>
      <LogoutConfirmDialog
        open={isLogoutConfirmOpen}
        accountName={displayName}
        onCancel={() => setIsLogoutConfirmOpen(false)}
        onConfirm={() => {
          setIsLogoutConfirmOpen(false);
          clearAuthSession();
          toast.success(t('common:logoutDialog.successToast'));
          navigate('/login', { replace: true });
        }}
      />
    </header>
  );
}
