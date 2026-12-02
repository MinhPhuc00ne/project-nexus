import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import PageTransition from '../components/common/PageTransition';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight as SwapOutlined } from 'lucide-react';
import {
  Box as CodeSandboxOutlined,
  ChevronDown as DownOutlined,
  CircleHelp as QuestionCircleOutlined,
  LayoutDashboard as DashboardOutlined,
  LogOut as LogoutOutlined,
  Menu as MenuOutlined,
  Inbox as InboxOutlined,
  Settings as SettingOutlined,
  ShieldCheck as SafetyCertificateOutlined,
  Star as StarOutlined,
  Store as ShopOutlined,
  Truck as TruckOutlined,
  WalletCards as WalletOutlined,
  User as UserOutlined,
} from 'lucide-react';
import { useSellerSession } from '../components/seller/SellerSession';
import { useAuth } from '../contexts/AuthContext';
import { toUserErrorMessage } from '../lib/apiErrors';
import { clearAuthSession } from '@/features/auth/services/auth';
import { useSellerStore } from '../components/seller/useSellerStore';
import SellerNotifications from '../components/seller/SellerNotifications';
import { SellerWorkspaceContext } from '../components/seller/SellerWorkspace';
import type { SellerDraft } from '../components/seller/sellerData';
import { useToast } from '../components/ToastNotification';
import LogoutConfirmDialog from '../components/auth/LogoutConfirmDialog';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import ThemeToggle from '../components/common/ThemeToggle';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../components/common/SafeImage';
import { formatShortCode } from '@/lib/formatters';
import { dashboardChrome } from '../components/dashboard/dashboardChrome';

const linkDefs = [
  { to: '/seller', key: 'nav.center', icon: ShopOutlined },
  { to: '/seller/overview', key: 'nav.overview', icon: DashboardOutlined },
  { to: '/seller/orders', key: 'nav.orders', icon: TruckOutlined },
  { to: '/seller/auctions', key: 'nav.auctions', icon: CodeSandboxOutlined },
  { to: '/seller/products', key: 'nav.products', icon: InboxOutlined },
  { to: '/seller/finance', key: 'nav.finance', icon: WalletOutlined },
  { to: '/seller/reviews', key: 'nav.reviews', icon: StarOutlined },
  { to: '/seller/disputes', key: 'nav.disputes', icon: SafetyCertificateOutlined },
  { to: '/seller/settings', key: 'nav.settings', icon: SettingOutlined },
  { to: '/seller/profile', key: 'nav.profile', icon: UserOutlined },
] as const;
function readDrafts(key: string): SellerDraft[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value)
      ? value.filter(
          (item): item is SellerDraft =>
            !!item &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            ['product', 'auction'].includes(item.kind) &&
            typeof item.price === 'number',
        )
      : [];
  } catch {
    return [];
  }
}
export default function SellerLayout() {
  const user = useSellerSession();
  return <SellerWorkspace key={user.id} />;
}
function SellerWorkspace() {
  const { t } = useTranslation(['seller', 'common']);
  const user = useSellerSession();
  const { switchActiveMode, token, refreshProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(false);
  const [sidebar, setSidebar] = useState(false);
  const [account, setAccount] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);
  const [search, setSearch] = useState('');
  const store = useSellerStore(user.id);
  const draftKey = `nexus:seller-drafts:${user.id}`;
  const [drafts, setDrafts] = useState(() => readDrafts(draftKey));
  const accountRef = useRef<HTMLDivElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const toggleLock = useRef(false);
  useEffect(() => {
    setSidebar(false);
    setAccount(false);
    setNotifications(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccount(false);
      if (!noticeRef.current?.contains(event.target as Node)) setNotifications(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebar(false);
        setAccount(false);
        setNotifications(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  const saveDraft = (draft: SellerDraft) => {
    const next = [draft, ...drafts.filter((item) => item.id !== draft.id)];
    try {
      localStorage.setItem(draftKey, JSON.stringify(next));
      setDrafts(next);
      toast.success(t('drafts.saved'));
      return true;
    } catch {
      toast.error(t('drafts.saveFailed'));
      return false;
    }
  };
  const deleteDraft = (id: string) => {
    const next = drafts.filter((item) => item.id !== id);
    try {
      localStorage.setItem(draftKey, JSON.stringify(next));
      setDrafts(next);
      toast.success(t('drafts.deleted'));
    } catch {
      toast.error(t('drafts.deleteFailed'));
    }
  };
  const switchToBuyer = async () => {
    if (toggleLock.current) return;
    toggleLock.current = true;
    setPending(true);
    try {
      await switchActiveMode('BUYER');
      toast.success(t('layout.switchedToBuyer'));
      navigate('/buyer');
    } catch (cause) {
      toast.error(toUserErrorMessage(cause, t('layout.switchModeFailed')));
    } finally {
      toggleLock.current = false;
      setPending(false);
    }
  };
  const initials = user.fullName
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
  return (
    <SellerWorkspaceContext.Provider
      value={{
        storeName: store.name,
        storeLoading: store.loading,
        storeError: store.error,
        shop: store.shop,
        refreshShop: store.refresh,
        search,
        setSearch,
        notify: (message, variant = 'success') => {
          toast[variant](message);
        },
        drafts,
        saveDraft,
        deleteDraft,
      }}
    >
      <div
        className="nexus-shell nexus-dashboard min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] text-sm leading-[1.55] [&_*]:box-border [&_button]:[-webkit-tap-highlight-color:transparent] [&_button]:cursor-pointer [&_button]:[font:inherit] [&_button]:transition-[background-color,color,box-shadow,border-color] [&_button]:duration-150 [&_a]:[-webkit-tap-highlight-color:transparent] [&_a]:no-underline [&_input]:[-webkit-tap-highlight-color:transparent] [&_input]:[font:inherit] [&_select]:[-webkit-tap-highlight-color:transparent] [&_select]:cursor-pointer [&_select]:[font:inherit] [&_textarea]:[-webkit-tap-highlight-color:transparent] [&_textarea]:[font:inherit] [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-[0.48] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[var(--color-primary)] [&_p]:mt-0 motion-reduce:[&_*]:[scroll-behavior:auto]! motion-reduce:[&_*]:[transition:none]! motion-reduce:[&_*]:[animation:none]!"
        data-seller="shell"
      >
        {sidebar && (
          <button
            className={dashboardChrome.sidebarBackdrop}
            data-seller="sidebar-backdrop"
            aria-label={t('layout.closeMenu')}
            onClick={() => setSidebar(false)}
          />
        )}
        <aside
          id="seller-navigation"
          className={`${dashboardChrome.sidebar} ${sidebar ? 'translate-x-0 is-open' : '-translate-x-full'}`}
          data-seller="sidebar"
        >
          <Link
            to="/seller"
            className={`${dashboardChrome.sidebarBrand} [&>img]:size-9 [&>img]:object-contain [&_strong]:text-[19px] [&_strong]:font-bold [&_strong]:tracking-tight [&_strong]:text-[var(--text-primary)] [&_small]:block [&_small]:text-[9px] [&_small]:tracking-wider [&_small]:text-[var(--text-muted)]`}
            data-seller="brand"
          >
            <SafeImage src="/images/NEXUS.png" fallbackSrc={DEFAULT_IMAGE_FALLBACK} alt="NEXUS" />
            <span>
              <strong>NEXUS</strong>
              <small>SELLER CENTER</small>
            </span>
            <span
              className="ml-auto rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-medium tabular-nums text-[var(--color-primary)] dark:bg-blue-950/50"
              data-seller="version"
            >
              v2.4
            </span>
          </Link>
          <div className={`${dashboardChrome.sidebarLabel} mt-6 px-6`} data-seller="sidebar-label">
            {t('layout.sidebarLabel')}
          </div>
          <nav
            className="flex-1 space-y-1 overflow-y-auto px-3 pb-6"
            aria-label={t('layout.navAria')}
          >
            {linkDefs.map(({ to, key, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/seller'}
                className={({ isActive }) =>
                  `${dashboardChrome.navItem} ${isActive || (to === '/seller/products' && location.pathname === '/seller/inventory') ? dashboardChrome.navActive + ' is-active' : dashboardChrome.navIdle}`
                }
                data-seller="nav-link"
              >
                <Icon size={17} aria-hidden="true" />
                <span>{t(key)}</span>
              </NavLink>
            ))}
          </nav>
          <div
            className="mt-auto border-t border-[var(--border-default)] p-4"
            data-seller="sidebar-bottom"
          >
            <div
              className="rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2.5 text-[10px] text-[var(--color-primary)] dark:border-blue-900/50 dark:bg-blue-950/35 [&>div]:flex [&>div]:items-center [&>div]:gap-1.5 [&>div]:font-semibold [&_p]:my-2 [&_p]:text-[10px] [&_p]:leading-relaxed [&_p]:text-[var(--text-secondary)] [&>a]:flex [&>a]:min-h-8 [&>a]:items-center [&>a]:justify-between [&>a]:font-medium [&>a]:text-[var(--color-primary)]"
              data-seller="studio-card"
            >
              <div>
                <span
                  className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                  data-seller="dot"
                />{' '}
                {t('layout.studioTitle')} <CodeSandboxOutlined size={15} aria-hidden="true" />
              </div>
              <p>{t('layout.studioDesc')}</p>
              <Link to="/seller/auctions">
                {t('layout.exploreAuctions')} <DownOutlined size={13} aria-hidden="true" />
              </Link>
            </div>
            <button
              className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-lg border-0 bg-transparent px-3 py-2 text-left text-xs! font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--color-primary)] sm:min-h-9 [&>svg:last-child]:ml-auto"
              data-seller="support-link"
              onClick={() => navigate('/seller/disputes')}
            >
              <QuestionCircleOutlined size={17} aria-hidden="true" />
              {t('layout.supportCenter')}
              <SwapOutlined size={14} aria-hidden="true" />
            </button>
          </div>
        </aside>
        <div className="min-w-0 lg:ml-64" data-seller="workspace">
          <header className={`sticky top-0 ${dashboardChrome.header}`} data-seller="topbar">
            <button
              className={dashboardChrome.menuButton}
              data-seller="icon-button mobile-menu"
              aria-label={t('layout.openMenu')}
              aria-expanded={sidebar}
              aria-controls="seller-navigation"
              onClick={() => setSidebar(!sidebar)}
            >
              <MenuOutlined size={20} aria-hidden="true" />
            </button>
            <div className={`ml-auto ${dashboardChrome.headerActions}`} data-seller="topbar-right">
              <span
                className={`hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 xl:flex [&.is-paused]:bg-[var(--bg-elevated)] [&.is-paused]:text-[var(--text-muted)] [&.is-paused_[data-seller~=dot]]:bg-[var(--text-muted)] ${!user.isSellerActive ? 'is-paused' : ''}`}
                data-seller="shop-status"
              >
                <span
                  className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                  data-seller="dot"
                />
                {(() => {
                  if (user.isShopSuspended) return t('layout.shopSuspended');
                  if (user.isSellerActive) return t('layout.shopActive');
                  return t('layout.buyerMode');
                })()}
              </span>
              <ThemeToggle compact />
              <LanguageSwitcher compact />
              <div className="relative" data-seller="popover-anchor" ref={noticeRef}>
                <SellerNotifications
                  key={`${user.id}:${token}`}
                  userId={user.id}
                  isOpen={notifications}
                  onToggle={() => {
                    setNotifications(!notifications);
                    setAccount(false);
                  }}
                />
              </div>
              <div className="relative" data-seller="popover-anchor" ref={accountRef}>
                <button
                  className={dashboardChrome.accountButton}
                  data-seller="account-button"
                  aria-expanded={account}
                  onClick={() => {
                    setAccount(!account);
                    setNotifications(false);
                  }}
                >
                  <span
                    className={`${dashboardChrome.avatar} order-2 [&_img]:size-full [&_img]:object-cover`}
                    data-seller="avatar"
                  >
                    {user.avatarUrl ? (
                      <SafeImage
                        src={user.avatarUrl}
                        fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                        alt={user.fullName}
                      />
                    ) : (
                      initials
                    )}
                  </span>
                  <span
                    className="order-1 hidden max-w-36 text-right sm:block [&_strong]:block [&_strong]:truncate [&_strong]:text-xs [&_strong]:font-semibold [&_strong]:text-[var(--text-primary)] [&_small]:mt-0.5 [&_small]:block [&_small]:text-[9px] [&_small]:font-bold [&_small]:tracking-wider [&_small]:tabular-nums [&_small]:text-[var(--color-primary)]"
                    data-seller="account-copy"
                  >
                    <strong>{user.fullName}</strong>
                    <small>
                      {t('layout.sellerIdPrefix', { id: formatShortCode(user.id, 'USR') })}
                    </small>
                  </span>
                  <DownOutlined
                    size={13}
                    className="order-3 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                </button>
                {account && (
                  <div
                    className={`${dashboardChrome.accountMenu} z-50 [&_p]:mb-2 [&_p]:mt-1 [&_p]:break-words [&_p]:border-b [&_p]:border-[var(--border-default)] [&_p]:px-3 [&_p]:pb-3 [&_p]:text-xs [&_p]:text-[var(--text-secondary)] [&>strong]:block [&>strong]:px-3 [&>strong]:pt-3 [&>strong]:text-sm [&>strong]:font-semibold [&>strong]:text-[var(--text-primary)] [&_button]:flex [&_button]:min-h-11 [&_button]:w-full [&_button]:items-center [&_button]:gap-2.5 [&_button]:rounded-lg [&_button]:border-0 [&_button]:bg-transparent [&_button]:px-3 [&_button]:py-2.5 [&_button]:text-left [&_button]:text-xs! [&_button]:text-[var(--text-primary)] [&_button:hover]:bg-[var(--bg-elevated)] [&_button:hover]:text-[var(--color-primary)] sm:[&_button]:min-h-9 [&_[data-seller~=logout]]:text-red-600 dark:[&_[data-seller~=logout]]:text-red-400 [&_[data-seller~=logout]:hover]:bg-red-50 dark:[&_[data-seller~=logout]:hover]:bg-red-950/40`}
                    data-seller="popover account-menu"
                  >
                    <strong>{user.fullName}</strong>
                    <p>{user.email}</p>
                    <button onClick={() => navigate('/seller/settings')}>
                      <SettingOutlined size={16} aria-hidden="true" />
                      {t('layout.accountSettings')}
                    </button>
                    <button disabled={pending} onClick={() => void switchToBuyer()}>
                      <SwapOutlined size={16} aria-hidden="true" />
                      {pending ? t('layout.switching') : t('layout.switchToBuyer')}
                    </button>
                    <button
                      className=""
                      data-seller="logout"
                      onClick={() => {
                        setAccount(false);
                        setLogoutConfirmationOpen(true);
                      }}
                    >
                      <LogoutOutlined size={16} aria-hidden="true" />
                      {t('common:nav.logout')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>
          <main
            className="max-w-[1550px] m-auto [padding:30px_32px_20px] min-h-[calc(100vh_-_136px)] min-[1600px]:pt-[35px] max-[1250px]:py-[25px] max-[1250px]:px-[23px] max-[760px]:py-[23px] max-[760px]:px-4.5 max-[540px]:py-5 max-[540px]:px-3.5"
            data-seller="main"
          >
            {user.isShopSuspended && (
              <div
                role="alert"
                className="mb-5 space-y-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <p className="font-semibold">{t('layout.suspendedBanner')}</p>
                {user.suspensionReason && (
                  <p>{t('layout.suspendedReason', { reason: user.suspensionReason })}</p>
                )}
                <button
                  type="button"
                  className="min-h-11 underline sm:min-h-8"
                  onClick={() => void refreshProfile()}
                >
                  {t('layout.recheckStatus')}
                </button>
              </div>
            )}
            <PageTransition>
              <Outlet />
            </PageTransition>
          </main>
          <footer
            className="flex justify-between gap-3 px-8 py-6 text-[10px] text-[var(--text-muted)] [&>span:last-child]:flex [&>span:last-child]:items-center [&>span:last-child]:gap-1.5 max-[760px]:px-4.5 max-[760px]:py-5 max-[760px]:[&>span:last-child]:hidden"
            data-seller="footer"
          >
            <span>© {new Date().getFullYear()} NEXUS · Seller Center</span>
            <span>
              <SafetyCertificateOutlined className="text-[13px]" aria-hidden="true" />{' '}
              {t('layout.footerTagline')}
            </span>
          </footer>
        </div>
        <LogoutConfirmDialog
          open={logoutConfirmationOpen}
          accountName={user.fullName || user.email}
          onCancel={() => setLogoutConfirmationOpen(false)}
          onConfirm={() => {
            setLogoutConfirmationOpen(false);
            clearAuthSession();
            toast.success(t('common:logoutDialog.successToast'));
            navigate('/login', { replace: true });
          }}
        />
      </div>
    </SellerWorkspaceContext.Provider>
  );
}
