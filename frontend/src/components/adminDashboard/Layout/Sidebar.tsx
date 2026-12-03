import {
  Activity,
  Image,
  ChartNoAxesCombined,
  Gavel,
  Package,
  ShoppingBag,
  Flag,
  Layers,
  LayoutDashboard,
  MessageCircle,
  MessageSquareMore,
  Settings2,
  ShieldCheck,
  Store,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../../common/SafeImage';
import { dashboardChrome } from '../../dashboard/dashboardChrome';
import type { AdminTab } from '../shared/adminTypes';

const groupKeys: Record<string, 'operations' | 'members' | 'content' | 'financeTech'> = {
  'LIVE OPERATIONS': 'operations',
  'MEMBERS AND APPROVALS': 'members',
  'CONTENT AND DISPLAY': 'content',
  'FINANCE AND TECH': 'financeTech',
};

// Menu config: id must match the child route in AppRouter and the AdminTab union.
// label is the English-US fallback label, icon is a lucide-react component.
// Edit this array to reorder or group sidebar items without touching JSX buttons.
export const adminNavigation: {
  label: string;
  items: { id: AdminTab | 'staff-requests'; label: string; icon: typeof Gavel }[];
}[] = [
  {
    label: 'LIVE OPERATIONS',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'products', label: 'Products', icon: Package },
      { id: 'orders', label: 'Orders', icon: ShoppingBag },
      { id: 'auctions', label: 'Auctions', icon: Gavel },
      // Opens category management at /admin/categories.
      { id: 'categories', label: 'Categories', icon: Layers },
    ],
  },
  {
    label: 'MEMBERS AND APPROVALS',
    items: [
      { id: 'users', label: 'Users', icon: Users },
      { id: 'sellers', label: 'Seller Approvals', icon: Store },
      { id: 'stores', label: 'Sellers and Stores', icon: Store },
      { id: 'reports', label: 'Disputes and Reports', icon: Flag },
      { id: 'refunds', label: 'Refund Approvals', icon: ShieldCheck },
      { id: 'staff-requests', label: 'Staff Requests', icon: MessageSquareMore },
    ],
  },
  {
    label: 'CONTENT AND DISPLAY',
    items: [{ id: 'banners', label: 'Banners', icon: Image }],
  },
  {
    label: 'FINANCE AND TECH',
    items: [
      { id: 'finance', label: 'Finance and Fees', icon: Wallet },
      { id: 'system', label: 'System and Logs', icon: Activity },
      { id: 'settings', label: 'Settings and Moderation', icon: Settings2 },
      { id: 'chat', label: 'Chat Moderation', icon: MessageCircle },
    ],
  },
];

// Sidebar receives pending counts from the parent page instead of keeping separate state.
export default function Sidebar({
  open,
  onClose,
  sellerCount,
  refundCount,
  productCount,
  reportCount,
}: {
  open: boolean;
  onClose: () => void;
  sellerCount: number;
  refundCount: number;
  productCount: number;
  reportCount: number;
}) {
  const { t } = useTranslation('admin');
  return (
    <>
      {/* Dark backdrop only shown when mobile menu is open; clicking it closes the menu. */}
      {open && (
        <button
          type="button"
          aria-label={t('sidebar.closeMenu')}
          onClick={onClose}
          className={dashboardChrome.sidebarBackdrop}
        />
      )}
      {/* lg:translate-x-0 always shows sidebar on desktop; mobile uses open to slide in/out. */}
      <aside
        className={`${dashboardChrome.sidebar} ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className={dashboardChrome.sidebarBrand}>
          <NavLink
            to="/admin/overview"
            onClick={onClose}
            aria-label={t('sidebar.overviewAria')}
            className="flex flex-1 items-center"
          >
            {/* Vite serves public from the root URL, so paths omit /public. */}
            <SafeImage
              src="/images/logo.png"
              fallbackSrc={DEFAULT_IMAGE_FALLBACK}
              alt="NEXUS"
              className="h-16 w-44 object-contain"
            />
          </NavLink>
          <button
            type="button"
            aria-label={t('sidebar.closeMenu')}
            onClick={onClose}
            className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] lg:hidden"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <nav
          aria-label={t('sidebar.navAria')}
          className="flex-1 space-y-6 overflow-y-auto px-3 py-6"
        >
          {adminNavigation.map((group) => (
            <div key={group.label}>
              <p className={dashboardChrome.sidebarLabel}>
                {groupKeys[group.label] ? t(`groups.${groupKeys[group.label]}`) : group.label}
              </p>
              <div className="space-y-1">
                {group.items.map(({ id, label, icon: Icon }) => {
                  function getPendingCount() {
                    if (id === 'sellers') {
                      return sellerCount;
                    }
                    if (id === 'refunds') {
                      return refundCount;
                    }
                    if (id === 'products') {
                      return productCount;
                    }
                    return reportCount;
                  }

                  return (
                    // NavLink sets isActive from the URL to highlight the active item.
                    // onClose closes the mobile menu after selection without controlling the URL.
                    <NavLink
                      key={id}
                      to={`/admin/${id}`}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `${dashboardChrome.navItem} ${isActive ? dashboardChrome.navActive : dashboardChrome.navIdle}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon size={17} aria-hidden="true" />
                          <span className="flex-1">{t(`nav.${id}`, { defaultValue: label })}</span>
                          {['sellers', 'refunds', 'reports'].includes(id) && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                              }`}
                            >
                              {getPendingCount()}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-[var(--border-default)] p-4">
          <div className="flex items-center gap-2 rounded-lg bg-[var(--color-primary)]/10 px-3 py-2.5 text-[10px] font-medium text-[var(--color-primary)]">
            <ChartNoAxesCombined size={15} aria-hidden="true" />
            <span>{t('sidebar.engineLabel')}</span>
            <span className="ml-auto size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          </div>
        </div>
      </aside>
    </>
  );
}
