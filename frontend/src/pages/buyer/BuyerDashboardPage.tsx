import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Role } from '@nexus/contracts';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle,
  Clock,
  Gavel,
  Heart,
  MapPin,
  Package,
  ShieldAlert,
  ShoppingBag,
  Star,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import { Card, EmptyState, Skeleton } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { formatCurrency } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import { useAuth } from '../../contexts/AuthContext';
import { getBuyerOrdersApi, type BuyerOrder } from '@/features/orders/services/orders';
import {
  getBuyerWalletApi,
  type BuyerWalletResponse,
} from '@/features/wallet/services/wallet.service';
import BuyerInterestRecommendations from '../../components/buyer/BuyerInterestRecommendations';
import { isOrderActive } from '../../components/orders/orderStatus';

const statusMap = {
  PENDING_PAYMENT: {
    labelKey: 'dashboard.status.pendingPayment',
    icon: <Clock size={12} aria-hidden="true" />,
    cls: 'border-amber-500/30 bg-amber-500/12 text-amber-800 dark:text-amber-300',
  },
  PAID: {
    labelKey: 'dashboard.status.paid',
    icon: <CheckCircle size={12} aria-hidden="true" />,
    cls: 'border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
  },
  PREPARING: {
    labelKey: 'dashboard.status.preparing',
    icon: <Package size={12} aria-hidden="true" />,
    cls: 'border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
  },
  SHIPPING: {
    labelKey: 'dashboard.status.shipping',
    icon: <Truck size={12} aria-hidden="true" />,
    cls: 'border-indigo-500/30 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
  },
  COMPLETED: {
    labelKey: 'dashboard.status.completed',
    icon: <CheckCircle size={12} aria-hidden="true" />,
    cls: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  CANCELLED: {
    labelKey: 'dashboard.status.cancelled',
    icon: <AlertCircle size={12} aria-hidden="true" />,
    cls: 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
  },
} as const;

const quickLinks = [
  {
    to: '/buyer/reputation',
    icon: Award,
    labelKey: 'dashboard.quickLinks.reputation',
    color: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    to: '/buyer/addresses',
    icon: MapPin,
    labelKey: 'dashboard.quickLinks.addresses',
    color: 'text-[var(--color-primary)]',
  },
  {
    to: '/buyer/disputes',
    icon: ShieldAlert,
    labelKey: 'dashboard.quickLinks.disputes',
    color: 'text-[var(--color-primary)]',
  },
  {
    to: '/buyer/bids',
    icon: Gavel,
    labelKey: 'dashboard.quickLinks.bids',
    color: 'text-[var(--color-primary)]',
  },
  {
    to: '/search',
    icon: ShoppingBag,
    labelKey: 'dashboard.quickLinks.shop',
    color: 'text-[var(--color-primary)]',
  },
] as const;

export default function BuyerDashboardPage() {
  const { t, i18n } = useTranslation('buyer');
  const { user, storedUser } = useAuth();
  const profile = user || storedUser;
  const firstName = profile?.fullName?.split(' ').slice(-1)[0] ?? t('dashboard.defaultFirstName');

  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [wallet, setWallet] = useState<BuyerWalletResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setLoading(true);
      try {
        const [ordersData, walletData] = await Promise.allSettled([
          getBuyerOrdersApi(),
          getBuyerWalletApi(),
        ]);
        if (isMounted) {
          if (ordersData.status === 'fulfilled' && Array.isArray(ordersData.value)) {
            setOrders(ordersData.value);
          }
          if (walletData.status === 'fulfilled' && walletData.value) {
            setWallet(walletData.value);
          }
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    void loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const walletBalance = Number(wallet?.balance ?? user?.wallet?.balance ?? 0);
  const safeOrders = Array.isArray(orders) ? orders : [];
  const activeOrdersCount = safeOrders.filter((o) => isOrderActive(o?.status)).length;

  const dashboardStats = [
    {
      key: 'orders',
      label: t('dashboard.stats.ordersLabel'),
      value: String(safeOrders.length),
      sub: t('dashboard.stats.ordersSub', { count: activeOrdersCount }),
      icon: Package,
      link: '/buyer/orders',
    },
    {
      key: 'wallet',
      label: t('dashboard.stats.walletLabel'),
      value: formatCurrency(walletBalance, i18n.language),
      sub: t('dashboard.stats.walletSub'),
      icon: Wallet,
      link: '/buyer/wallet',
    },
    {
      key: 'wishlist',
      label: t('dashboard.stats.wishlistLabel'),
      value: t('dashboard.stats.wishlistValue'),
      sub: t('dashboard.stats.wishlistSub'),
      icon: Heart,
      link: '/buyer/wishlist',
    },
    {
      key: 'bids',
      label: t('dashboard.stats.bidsLabel'),
      value: t('dashboard.stats.bidsValue'),
      sub: t('dashboard.stats.bidsSub'),
      icon: Gavel,
      link: '/buyer/bids',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#1c3973] to-[#132954] p-6 text-white shadow-sm">
        <div className="relative z-10">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-blue-200">
            {t('dashboard.bannerBadge')}
          </p>
          <h1 className="mb-1 text-xl font-bold">{t('dashboard.greeting', { name: firstName })}</h1>
          <p className="text-xs text-blue-100">{t('dashboard.bannerDesc')}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
            <Link
              to="/buyer/reputation"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/20 bg-white/15 px-3 py-1.5 text-white transition hover:bg-white/25 sm:min-h-8"
            >
              <Star size={12} className="fill-amber-300 text-amber-300" aria-hidden="true" />
              <span className="tabular-nums">
                {t('dashboard.reputationLabel')} <strong>{user?.reputationScore ?? 100}</strong>
              </span>
              <span className="ml-1 text-[10px] text-blue-200">{t('dashboard.viewDetails')}</span>
            </Link>
            <Link
              to="/buyer/reputation"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/20 bg-white/15 px-3 py-1.5 text-white transition hover:bg-white/25 sm:min-h-8"
            >
              <TrendingUp size={12} className="text-emerald-300" aria-hidden="true" />
              <span>
                {t('dashboard.tierLabel')} <strong>{user?.trustLevel ?? 'EXCELLENT'}</strong>
              </span>
            </Link>
          </div>
        </div>
      </div>

      {user?.role === Role.BUYER && <BuyerInterestRecommendations buyerId={user.id} />}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx} className="space-y-2.5 p-4" aria-hidden="true">
                <Skeleton variant="rectangular" className="size-9 rounded-md" />
                <Skeleton variant="text" className="h-5 w-24" />
                <Skeleton variant="text" className="h-3.5 w-20" />
                <Skeleton variant="text" className="h-3 w-28" />
              </Card>
            ))
          : dashboardStats.map((stat) => (
              <Link
                key={stat.key}
                to={stat.link}
                className="group rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-sm transition-all hover:border-[var(--color-primary)]/50"
              >
                <div className="mb-2.5 inline-flex size-9 items-center justify-center rounded-md border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                  <stat.icon size={17} aria-hidden="true" />
                </div>
                <p className="text-base font-bold leading-tight text-[var(--text-primary)] tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                  {stat.label}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                  {stat.sub}
                </p>
              </Link>
            ))}
      </div>

      {/* Recent Orders */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Package size={15} className="text-[var(--color-primary)]" aria-hidden="true" />
            <span>{t('dashboard.recentOrdersTitle')}</span>
          </h2>
          <Link
            to="/buyer/orders"
            className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[var(--color-primary)] transition hover:underline sm:min-h-0"
          >
            <span>{t('dashboard.viewAll')}</span>
            <ArrowRight size={12} aria-hidden="true" />
          </Link>
        </div>

        {loading && (
          <div
            role="status"
            aria-busy="true"
            aria-label={t('dashboard.loadingOrders')}
            className="divide-y divide-[var(--border-default)]"
          >
            <span className="sr-only">{t('dashboard.loadingOrders')}</span>
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 px-5 py-3.5">
                <Skeleton variant="rectangular" className="size-11 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton variant="text" className="h-3.5 w-2/3" />
                  <Skeleton variant="text" className="h-3 w-1/3" />
                </div>
                <div className="space-y-1.5 text-right">
                  <Skeleton variant="text" className="h-3.5 w-20" />
                  <Skeleton variant="text" className="h-4 w-16 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && orders.length === 0 && (
          <EmptyState
            icon={<Package size={24} aria-hidden="true" />}
            title={t('dashboard.noOrders')}
            className="rounded-none border-0"
            action={
              <Link
                to="/search"
                className="inline-flex min-h-11 items-center rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
              >
                {t('dashboard.exploreNow')}
              </Link>
            }
          />
        )}

        {!loading && orders.length > 0 && (
          <div className="divide-y divide-[var(--border-default)]">
            {orders.slice(0, 5).map((order) => {
              const firstItem = order.items?.[0];
              const title =
                firstItem?.product?.title ||
                t('dashboard.orderTitleFallback', { number: order.orderNumber });
              const img =
                firstItem?.product?.thumbnail ||
                firstItem?.product?.images?.[0]?.imageUrl ||
                firstItem?.product?.images?.[0]?.url ||
                DEFAULT_IMAGE_FALLBACK;
              const s =
                statusMap[order.status as keyof typeof statusMap] ?? statusMap['PENDING_PAYMENT'];

              return (
                <Link
                  key={order.id}
                  to={`/buyer/orders/${order.id}`}
                  className="group flex items-center gap-4 px-5 py-3.5 transition hover:bg-[var(--bg-elevated)]/60"
                >
                  <SafeImage
                    src={img}
                    fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                    alt={title}
                    aspectRatio="square"
                    loading="lazy"
                    containerClassName="size-11 shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)]"
                    className="object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[var(--text-primary)] transition group-hover:text-[var(--color-primary)]">
                      {title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                      #{order.orderNumber} ·{' '}
                      {new Date(order.createdAt).toLocaleDateString(getIntlLocale(i18n.language))}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-bold text-[var(--color-primary)] tabular-nums">
                      {formatCurrency(Number(order.totalAmount), i18n.language)}
                    </p>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${s.cls}`}
                    >
                      {s.icon} <span>{t(s.labelKey)}</span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>

      {/* Quick Links */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {quickLinks.map((ql) => (
          <Link
            key={ql.to}
            to={ql.to}
            className="group flex min-h-11 flex-col items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-3.5 text-center shadow-sm transition-all hover:border-[var(--color-primary)]/50"
          >
            <div className="flex size-9 items-center justify-center rounded-md border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/10">
              <ql.icon size={17} className={ql.color} aria-hidden="true" />
            </div>
            <span className="text-xs font-semibold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
              {t(ql.labelKey)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
