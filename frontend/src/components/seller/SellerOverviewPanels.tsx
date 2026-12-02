import { cn } from '../../lib/utils';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Download as DownloadOutlined } from 'lucide-react';
import {
  ArrowRight as ArrowRightOutlined,
  ExternalLink as ExportOutlined,
  Box as CodeSandboxOutlined,
  CircleDollarSign as DollarOutlined,
  Lock as LockOutlined,
  Plus as PlusOutlined,
  ShieldCheck as SafetyCertificateOutlined,
  Star as StarOutlined,
  Store as ShopOutlined,
  TrendingUp as RiseOutlined,
  Truck as TruckOutlined,
  WalletCards as WalletOutlined,
} from 'lucide-react';
import { useSellerSession } from './SellerSession';
import { useSellerWorkspace } from './SellerWorkspace';
import { Badge, EmptyState, Panel, SellerLink, StatCard, exportCsv } from './SellerUI';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import { formatShortCode } from '@/lib/formatters';
import { money } from './sellerData';
import {
  isLiveAuction,
  useSellerConsignments,
  useSellerOverview,
  useSellerRecentOrders,
} from './useSellerOverview';

export function StoreIdentity() {
  const { t } = useTranslation('seller');
  const user = useSellerSession();
  const { storeName, storeLoading, storeError, shop } = useSellerWorkspace();
  const shopAvatar = shop?.avatarUrl;
  return (
    <section
      className="flex items-center gap-[17px] rounded-[12px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-5.5 py-[23px] min-[1600px]:p-[27px] max-[1250px]:flex-wrap max-[1250px]:[&>[data-seller~=actions]]:ml-[77px] max-[760px]:gap-[13px] max-[760px]:p-4.5 max-[760px]:[&>[data-seller~=actions]]:ml-0 max-[760px]:[&>[data-seller~=actions]]:w-full max-[760px]:[&>[data-seller~=actions]]:border-t max-[760px]:[&>[data-seller~=actions]]:border-[var(--border-default)] max-[760px]:[&>[data-seller~=actions]]:pt-2.5 max-[540px]:[&>[data-seller~=actions]]:justify-between max-[540px]:[&>[data-seller~=actions]]:gap-2 max-[540px]:[&_[data-seller~=button]]:flex-1 max-[540px]:[&_[data-seller~=button]]:p-[9px] max-[540px]:[&_[data-seller~=button]]:text-[10px]!"
      data-seller="store-identity"
    >
      <div
        className="relative grid h-15 w-15 shrink-0 place-items-center rounded-[13px] border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--color-primary)] [&_img]:h-full [&_img]:w-full [&_img]:rounded-[13px] [&_img]:object-cover [&>[data-seller~=dot]]:absolute [&>[data-seller~=dot]]:right-0 [&>[data-seller~=dot]]:bottom-0 [&>[data-seller~=dot]]:h-3 [&>[data-seller~=dot]]:w-3 [&>[data-seller~=dot]]:border-[3px] [&>[data-seller~=dot]]:border-[var(--bg-surface)] max-[760px]:h-[49px] max-[760px]:w-[49px] max-[760px]:rounded-[10px]"
        data-seller="store-emblem"
      >
        {shopAvatar ? (
          <SafeImage
            src={shopAvatar}
            fallbackSrc={DEFAULT_IMAGE_FALLBACK}
            alt={t('dashboard.identity.logoAlt')}
          />
        ) : (
          <ShopOutlined className="text-[29px]" aria-hidden="true" />
        )}
        <span
          className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
          data-seller="dot"
        />
      </div>
      <div className="min-w-0 flex-1 max-[540px]:min-w-[180px]" data-seller="store-info">
        <div
          className="flex flex-wrap items-center gap-2.5 [&_h2]:m-0 [&_h2]:text-[17px] [&_h2]:font-[650] [&_h2]:tracking-[-0.5px] [&_h2]:text-[var(--text-primary)] max-[1050px]:[&_h2]:text-[15px] max-[760px]:[&_h2]:text-[14px] max-[760px]:[&>[data-seller~=badge]]:text-[8px] max-[540px]:gap-[7px]"
          data-seller="store-title"
        >
          <h2>
            {storeLoading
              ? t('dashboard.identity.loading')
              : storeName || t('dashboard.identity.fallbackName', { name: user.fullName })}
          </h2>
          <Badge>
            <SafetyCertificateOutlined className="text-[12px]" aria-hidden="true" />{' '}
            {t('dashboard.identity.badge')}
          </Badge>
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-[17px] text-[10px] tabular-nums text-[var(--text-muted)] [&>span]:flex [&>span]:items-center [&>span]:gap-1 [&_b]:font-[550] [&_b]:text-[var(--text-secondary)] [&>span:first-child>svg]:text-amber-500! max-[760px]:gap-2 max-[760px]:text-[9px] max-[540px]:flex-col max-[540px]:items-start max-[540px]:gap-[5px]"
          data-seller="store-meta"
        >
          <span>
            <StarOutlined className="text-[14px]" aria-hidden="true" />{' '}
            {t('dashboard.identity.reputation')} <b>{user.reputationScore}</b>
          </span>
          <span>
            {t('dashboard.identity.trustLevel')}{' '}
            <b>{t(`reviews.trustLevels.${user.trustLevel}`, { defaultValue: user.trustLevel })}</b>
          </span>
          <span className="text-emerald-600! dark:text-emerald-400!" data-seller="text-green">
            <SafetyCertificateOutlined className="text-[13px]" aria-hidden="true" />
            {user.isVerified
              ? t('dashboard.identity.verified')
              : t('dashboard.identity.unverified')}
          </span>
        </div>
        {storeError && (
          <small className="text-[10px] text-[var(--text-muted)]" data-seller="text-muted">
            {storeError}
          </small>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-[9px]" data-seller="actions">
        <SellerLink to="/seller/auctions/new" secondary>
          <CodeSandboxOutlined className="text-[16px]" aria-hidden="true" />
          {t('dashboard.identity.submitAuction')}
        </SellerLink>
        <SellerLink to="/seller/products/new">
          <PlusOutlined className="text-[17px]" aria-hidden="true" />
          {t('dashboard.identity.addProduct')}
        </SellerLink>
      </div>
    </section>
  );
}

export function SellerStats() {
  const { t } = useTranslation('seller');
  const user = useSellerSession();
  const { overview, liveAuctions, liveAuctionBids, isLoading } = useSellerOverview();
  // A dash while the figures are being read, and when they could not be: a
  // zero would claim the shop has sold nothing, which is a different thing.
  const unknown = isLoading || !overview;
  const metrics = overview?.metrics;
  return (
    <div
      className="grid [grid-template-columns:repeat(4,_minmax(0,_1fr))] gap-4 min-[1600px]:gap-5 max-[1250px]:gap-3 max-[1050px]:[grid-template-columns:repeat(2,_minmax(0,_1fr))] max-[540px]:gap-2.5"
      data-seller="stats-grid"
    >
      <StatCard
        label={t('dashboard.stats.netRevenue')}
        value={unknown ? '—' : money(metrics!.netRevenue)}
        icon={<DollarOutlined className="text-[20px]" aria-hidden="true" />}
        detail={
          metrics && metrics.pendingEscrowRevenue > 0 ? (
            <span className="text-emerald-600! dark:text-emerald-400!" data-seller="text-green">
              <RiseOutlined className="text-[13px]" aria-hidden="true" />{' '}
              {t('dashboard.stats.inEscrowDetail', { amount: money(metrics.pendingEscrowRevenue) })}
            </span>
          ) : (
            t('dashboard.stats.noRevenueData')
          )
        }
        note={
          metrics
            ? t('dashboard.stats.afterFeeNote', { rate: metrics.platformFeeRatePercentage })
            : t('dashboard.stats.trackSalesNote')
        }
      />
      <StatCard
        label={t('dashboard.stats.availableBalance')}
        value={money(user.wallet?.balance ?? 0)}
        icon={<WalletOutlined className="text-[20px]" aria-hidden="true" />}
        detail={t('dashboard.stats.balanceDetail')}
        note={
          <Link to="/seller/finance">
            {t('dashboard.stats.manageFinance')}{' '}
            <ExportOutlined className="text-[13px]" aria-hidden="true" />
          </Link>
        }
      />
      <StatCard
        label={t('dashboard.stats.pendingOrders')}
        value={unknown ? '—' : String(metrics!.pendingOrdersCount).padStart(2, '0')}
        icon={<TruckOutlined className="text-[20px]" aria-hidden="true" />}
        detail={
          metrics && metrics.pendingOrdersCount > 0
            ? t('dashboard.stats.pendingOrdersDetail', { count: metrics.pendingOrdersCount })
            : t('dashboard.stats.noOrdersData')
        }
        note={
          <Link to="/seller/orders">
            {t('dashboard.stats.manageOrders')}{' '}
            <ExportOutlined className="text-[13px]" aria-hidden="true" />
          </Link>
        }
      />
      <StatCard
        label={t('dashboard.stats.liveAuctions')}
        value={liveAuctions === null ? '—' : String(liveAuctions).padStart(2, '0')}
        icon={<CodeSandboxOutlined className="text-[20px]" aria-hidden="true" />}
        detail={
          liveAuctions && liveAuctions > 0 ? (
            <span className="text-emerald-600! dark:text-emerald-400!" data-seller="text-green">
              <span
                className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                data-seller="dot"
              />{' '}
              {t('dashboard.stats.liveAuctionsDetail', { count: liveAuctionBids ?? 0 })}
            </span>
          ) : (
            t('dashboard.stats.noAuctionsData')
          )
        }
        note={
          <Link to="/seller/auctions">
            {t('dashboard.stats.exploreAuctions')}{' '}
            <ExportOutlined className="text-[13px]" aria-hidden="true" />
          </Link>
        }
      />
    </div>
  );
}

/** How many months of history each choice shows. */
const REVENUE_RANGES = { '6m': 6, '12m': 12 } as const;

type RevenueRange = keyof typeof REVENUE_RANGES;

/**
 * Formats a `YYYY-MM` month for the axis under a bar.
 *
 * @param month - The month as the API reports it.
 * @param locale - Which language to name the month in.
 * @returns A short month label, or the raw value if it is not a month.
 */
function monthLabel(month: string, locale: string): string {
  const parsed = new Date(`${month}-01T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return month;
  return new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(parsed);
}

/**
 * Rounds a maximum up to something worth writing on an axis.
 *
 * @param value - The largest bar's value.
 * @returns A round number at or above it, and never zero.
 */
function axisCeiling(value: number): number {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude) * magnitude;
}

export function RevenuePanels({ compact = false }: { compact?: boolean }) {
  const { t, i18n } = useTranslation('seller');
  const [range, setRange] = useState<RevenueRange>('6m');
  const { notify } = useSellerWorkspace();
  const { overview, isLoading } = useSellerOverview();

  // The chart used to draw one of three hardcoded arrays of percentages behind
  // a `preview` flag nothing could turn on, with a lookup table of Tailwind
  // height classes written for exactly those numbers. The API has reported a
  // real monthly breakdown all along.
  const months = (overview?.monthlyBreakdown ?? []).slice(-REVENUE_RANGES[range]);
  const ceiling = axisCeiling(Math.max(0, ...months.map((row) => row.gross)));
  const hasData = months.some((row) => row.gross > 0);
  const metrics = overview?.metrics;
  const gross = metrics?.totalGrossRevenue ?? 0;
  const completedShare = gross > 0 ? (metrics!.completedRevenue / gross) * 100 : 0;
  const escrowShare = gross > 0 ? 100 - completedShare : 0;

  return (
    <div
      className="grid [grid-template-columns:minmax(0,_1.9fr)_minmax(240px,_1fr)] gap-5 max-[1250px]:[grid-template-columns:minmax(0,_1.6fr)_minmax(230px,_1fr)] max-[1050px]:[grid-template-columns:minmax(0,_1.5fr)_minmax(200px,_1fr)] max-[760px]:[grid-template-columns:minmax(0,_1.8fr)_minmax(200px,_1fr)] max-[540px]:[grid-template-columns:1fr]"
      data-seller="chart-grid"
    >
      <Panel
        title={t('dashboard.revenue.title')}
        subtitle={t('dashboard.revenue.subtitle')}
        action={
          <span
            className="text-[9px] whitespace-nowrap text-[var(--text-muted)]"
            data-seller="unit"
          >
            {t('dashboard.revenue.unit')}
          </span>
        }
      >
        <div
          className="mb-5.5 inline-flex flex-wrap items-center gap-1 rounded-[7px] bg-[var(--bg-elevated)] p-[3px] [&_button]:flex [&_button]:min-h-11 [&_button]:items-center [&_button]:gap-[7px] [&_button]:rounded-[6px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:px-[11px] [&_button]:py-[5px] [&_button]:text-[10px] [&_button]:whitespace-nowrap [&_button]:text-[var(--text-muted)] sm:[&_button]:min-h-8 [&_button.is-active]:bg-[var(--bg-surface)] [&_button.is-active]:font-[650] [&_button.is-active]:text-[var(--text-primary)] [&_button.is-active]:shadow-xs [&_button>span]:rounded-[4px] [&_button>span]:bg-[var(--bg-muted)] [&_button>span]:px-[5px] [&_button>span]:py-0 [&_button>span]:text-[9px] [&_button.is-active>span]:bg-[var(--color-primary)] [&_button.is-active>span]:text-white max-[540px]:[&_button]:px-2.5 max-[540px]:[&_button]:py-[7px] max-[540px]:[&_button]:text-[9px]"
          data-seller="tabs chart-tabs"
        >
          {(Object.keys(REVENUE_RANGES) as RevenueRange[]).map((item) => (
            <button
              key={item}
              className={cn(range === item ? 'is-active' : '')}
              onClick={() => setRange(item)}
            >
              {t(`dashboard.revenue.ranges.${item}`)}
            </button>
          ))}
        </div>
        <div
          className={cn(
            `relative h-[218px] [margin:4px_0_35px_22px] min-[1600px]:h-[250px] max-[760px]:h-[190px] max-[540px]:h-[200px] ${!hasData ? 'is-empty' : ''}`,
          )}
          data-seller="chart"
        >
          <div
            className="absolute inset-0 flex flex-col justify-between [&>span]:relative [&>span]:block [&>span]:border-t [&>span]:border-dashed [&>span]:border-[var(--border-default)] [&_i]:absolute [&_i]:left-[-25px] [&_i]:top-[-8px] [&_i]:text-[8px] [&_i]:not-italic [&_i]:tabular-nums [&_i]:text-[var(--text-muted)]"
            data-seller="chart-gridlines"
          >
            {[1, 0.75, 0.5, 0.25, 0].map((fraction) => (
              <span key={fraction}>
                {/* The axis follows the data instead of always running to 400. */}
                <i>{Math.round((ceiling * fraction) / 1_000_000)}</i>
              </span>
            ))}
          </div>
          {hasData ? (
            <div
              className="absolute [inset:0_8px_0_14px] flex items-end justify-between gap-[13px]"
              data-seller="chart-bars"
            >
              {months.map((row) => (
                <div
                  key={row.month}
                  className="relative flex h-full w-[10%] items-end justify-center gap-[5px] [&>div]:w-[13px] [&>div]:max-w-[40%] [&>div]:rounded-[3px_3px_0_0] [&>div]:bg-[var(--color-primary)] [&>div]:transition-[height] [&>div]:duration-400 [&_small]:absolute [&_small]:bottom-[-24px] [&_small]:text-[9px] [&_small]:text-[var(--text-muted)]"
                  data-seller="chart-bar-group"
                  title={`${monthLabel(row.month, i18n.language)} · ${money(row.gross)} · ${t('dashboard.revenue.ordersCount', { count: row.ordersCount })}`}
                >
                  {/* Inline, because a real height cannot be a Tailwind class. */}
                  <div style={{ height: `${Math.min(100, (row.gross / ceiling) * 100)}%` }} />
                  <small>{monthLabel(row.month, i18n.language)}</small>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-[9px] text-[var(--text-muted)] [&_strong]:text-[11px] [&_strong]:font-medium [&_strong]:text-[var(--text-secondary)] [&_span]:text-[10px]"
              data-seller="chart-placeholder"
            >
              <RiseOutlined className="text-[28px]" aria-hidden="true" />
              <strong>
                {isLoading ? t('dashboard.revenue.loading') : t('dashboard.revenue.emptyTitle')}
              </strong>
              <span>{t('dashboard.revenue.emptyDesc')}</span>
            </div>
          )}
        </div>
        <div
          className="flex flex-wrap justify-center gap-5 border-t border-[var(--border-default)] [padding:15px_0_2px] text-[9px] tabular-nums text-[var(--text-muted)] [&>span]:flex [&>span]:items-center [&>span]:gap-1.5 [&_i]:inline-block [&_i]:h-[7px] [&_i]:w-[7px] [&_i]:shrink-0 [&_i]:rounded-full [&_i]:bg-[var(--color-primary)] [&>span:nth-child(2)_i]:bg-blue-300 dark:[&>span:nth-child(2)_i]:bg-blue-400/60 [&_b]:font-semibold [&_b]:text-[var(--text-primary)] max-[1050px]:gap-2.5"
          data-seller="chart-legend"
        >
          <span>
            <i />
            {t('dashboard.revenue.grossLabel')} <b>{metrics ? money(gross) : '—'}</b>
          </span>
          <span>
            <i />
            {t('dashboard.revenue.netLabel')} <b>{metrics ? money(metrics.netRevenue) : '—'}</b>
          </span>
        </div>
        {!compact && (
          <button
            className="inline-flex min-h-11 items-center gap-1.5 border-0 bg-transparent p-0 text-[10px] font-[550] text-[var(--color-primary)] hover:underline sm:min-h-8"
            data-seller="text-button"
            onClick={() =>
              hasData
                ? exportCsv(t('dashboard.revenue.csvFilename'), [
                    [
                      t('dashboard.revenue.csvMonthHeader'),
                      t('dashboard.revenue.csvGrossHeader'),
                      t('dashboard.revenue.csvOrdersHeader'),
                    ],
                    ...months.map((row) => [row.month, row.gross, row.ordersCount]),
                  ])
                : notify(t('dashboard.revenue.exportErr'), 'error')
            }
          >
            <DownloadOutlined className="text-[14px]" aria-hidden="true" />
            {t('dashboard.revenue.exportBtn')}
          </button>
        )}
      </Panel>
      <Panel
        title={t('dashboard.revenue.shareTitle')}
        subtitle={t('dashboard.revenue.shareSubtitle')}
        action={<DollarOutlined className="text-[17px]" aria-hidden="true" />}
      >
        <div
          className="[margin:25px_auto_24px] grid h-[174px] w-[174px] [transform:rotate(-90deg)] place-items-center rounded-full [&>div]:flex [&>div]:h-[133px] [&>div]:w-[133px] [&>div]:[transform:rotate(90deg)] [&>div]:flex-col [&>div]:items-center [&>div]:justify-center [&>div]:rounded-full [&>div]:bg-[var(--bg-surface)] [&_small]:text-[8px] [&_small]:tracking-[0.7px] [&_small]:text-[var(--text-muted)] [&_strong]:mt-[5px] [&_strong]:text-[20px] [&_strong]:font-bold [&_strong]:tabular-nums [&_strong]:text-[var(--text-primary)] max-[1050px]:h-[155px] max-[1050px]:w-[155px] max-[1050px]:[&>div]:h-[120px] max-[1050px]:[&>div]:w-[120px] max-[760px]:mx-auto max-[760px]:my-7.5 max-[540px]:mx-auto max-[540px]:my-4.5"
          // The slice is the share of revenue already released from protected balance.
          style={{
            background:
              gross > 0
                ? `conic-gradient(var(--color-primary) 0 ${completedShare}%, var(--bg-muted) ${completedShare}% 100%)`
                : 'conic-gradient(var(--bg-muted) 0 100%)',
          }}
          data-seller="donut"
        >
          <div>
            <small>{t('dashboard.revenue.totalRevenueLabel')}</small>
            <strong>{metrics ? money(gross) : '—'}</strong>
          </div>
        </div>
        <div
          className="[&_i]:inline-block [&_i]:h-[7px] [&_i]:w-[7px] [&_i]:shrink-0 [&_i]:rounded-full [&_i]:bg-[var(--color-primary)] [&>div:nth-child(2)_i]:bg-blue-300 dark:[&>div:nth-child(2)_i]:bg-blue-400/60 [&>div]:mb-2 [&>div]:flex [&>div]:items-center [&>div]:justify-between [&>div]:gap-2.5 [&>div]:rounded-[7px] [&>div]:border [&>div]:border-[var(--border-default)] [&>div]:bg-[var(--bg-elevated)] [&>div]:p-2.5 [&>div]:text-[10px] [&>div]:tabular-nums [&_b]:text-[var(--text-primary)] [&_span]:flex [&_span]:items-center [&_span]:gap-[7px] [&_span]:text-[var(--text-secondary)]"
          data-seller="donut-legend"
        >
          <div>
            <span>
              <i />
              {t('dashboard.revenue.releasedLabel')}
            </span>
            <b>{metrics && gross > 0 ? `${completedShare.toFixed(1)}%` : '—'}</b>
          </div>
          <div>
            <span>
              <i />
              {t('dashboard.revenue.inEscrowLabel')}
            </span>
            <b>{metrics && gross > 0 ? `${escrowShare.toFixed(1)}%` : '—'}</b>
          </div>
        </div>
        <p
          className="[margin:13px_0_0] text-center text-[9px] tabular-nums text-[var(--text-muted)]"
          data-seller="chart-footnote"
        >
          {metrics && gross > 0
            ? t('dashboard.revenue.shareFootnote', {
                fee: money(metrics.estimatedPlatformFee),
                rate: metrics.platformFeeRatePercentage,
              })
            : t('dashboard.revenue.shareFootnoteEmpty')}
        </p>
      </Panel>
    </div>
  );
}

export function OrdersPreview() {
  const { t } = useTranslation('seller');
  const { orders, isLoading } = useSellerRecentOrders(3);
  return (
    <Panel
      title={t('dashboard.ordersPreview.title')}
      subtitle={t('dashboard.ordersPreview.subtitle')}
      action={
        <Link
          className="inline-flex min-h-11 items-center gap-1.5 border-0 bg-transparent p-0 text-[10px] font-[550] text-[var(--color-primary)] hover:underline sm:min-h-8"
          data-seller="text-button"
          to="/seller/orders"
        >
          {t('dashboard.ordersPreview.viewAll')}{' '}
          <ArrowRightOutlined className="text-[14px]" aria-hidden="true" />
        </Link>
      }
    >
      {orders.length > 0 ? (
        <div className="flex flex-col gap-2.5" data-seller="mini-list">
          {orders.map((order) => (
            <Link
              className="flex items-center gap-3 rounded-[9px] border border-[var(--border-default)] px-[11px] py-[13px] text-inherit transition-colors hover:border-[var(--color-primary)]/40 hover:bg-[var(--bg-elevated)] [&>img]:h-12 [&>img]:w-[45px] [&>img]:shrink-0 [&>img]:rounded-[7px] [&>img]:bg-[var(--bg-elevated)] [&>img]:object-contain [&>div]:min-w-0 [&_strong]:block [&_strong]:max-w-[220px] [&_strong]:overflow-hidden [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap [&_strong]:text-[10px] [&_strong]:font-semibold [&_strong]:text-[var(--text-primary)] [&_small]:mt-1 [&_small]:block [&_small]:text-[9px] [&_small]:tabular-nums [&_small]:text-[var(--text-muted)] max-[1250px]:[&_strong]:max-w-[150px] max-[1050px]:[&_strong]:max-w-[none] max-[540px]:flex-wrap max-[540px]:gap-[9px] max-[540px]:px-2 max-[540px]:py-[11px] max-[540px]:[&>img]:h-[43px] max-[540px]:[&>img]:w-9.5 max-[540px]:[&>div:nth-child(2)]:min-w-[130px] max-[540px]:[&>div:nth-child(2)]:flex-1 max-[540px]:[&_strong]:max-w-[200px] max-[540px]:[&_strong]:text-[10px] max-[540px]:[&_[data-seller~=preview-price]]:ml-[47px]"
              data-seller="mini-row"
              to={`/seller/orders/${order.id}`}
              key={order.id}
            >
              <SafeImage
                src={order.items[0]?.thumbnail ?? ''}
                fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                alt={order.items[0]?.title ?? t('dashboard.ordersPreview.untitled')}
              />
              <div>
                <strong>{order.items[0]?.title ?? t('dashboard.ordersPreview.untitled')}</strong>
                <small>
                  {formatShortCode(order.id, 'ORD')} · {order.buyer.fullName}
                </small>
              </div>
              <div
                className="ml-auto flex shrink-0 flex-col items-end gap-1.5 text-right [&>b]:text-[10px] [&>b]:tabular-nums [&>b]:text-[var(--text-primary)] max-[760px]:max-w-[140px] max-[540px]:ml-[47px] max-[540px]:max-w-[none] max-[540px]:flex-row max-[540px]:items-center max-[540px]:gap-2.5 max-[540px]:text-left max-[540px]:[&>b]:text-[10px] max-[540px]:[&_[data-seller~=badge]]:text-[8px]"
                data-seller="mini-value"
              >
                <b>{money(order.totalAmount)}</b>
                <Badge tone={order.status === 'PREPARING' ? 'amber' : 'blue'}>
                  {t(`orders.statuses.${order.status}`)}
                </Badge>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title={
            isLoading
              ? t('dashboard.ordersPreview.loading')
              : t('dashboard.ordersPreview.emptyTitle')
          }
          description={t('dashboard.ordersPreview.emptyDesc')}
        />
      )}
    </Panel>
  );
}

export function AuctionsPreview({ full = false }: { full?: boolean }) {
  const { t } = useTranslation('seller');
  const { consignments, isLoading } = useSellerConsignments();
  const lots = consignments.slice(0, full ? 3 : 2);
  return (
    <Panel
      title={t('dashboard.auctionsPreview.title')}
      subtitle={t('dashboard.auctionsPreview.subtitle')}
      action={
        <Link
          className="inline-flex min-h-11 items-center gap-1.5 border-0 bg-transparent p-0 text-[10px] font-[550] text-[var(--color-primary)] hover:underline sm:min-h-8"
          data-seller="text-button"
          to="/seller/auctions"
        >
          {t('dashboard.auctionsPreview.allSessions')}{' '}
          <ArrowRightOutlined className="text-[14px]" aria-hidden="true" />
        </Link>
      }
    >
      {lots.length > 0 ? (
        <div
          className={cn(
            full
              ? 'grid [grid-template-columns:repeat(3,_minmax(0,_1fr))] gap-4.5 max-[1050px]:gap-3 max-[540px]:[grid-template-columns:1fr]'
              : 'flex flex-col gap-2.5',
          )}
          data-seller="auction-preview-grid mini-list"
        >
          {lots.map((auction) => (
            <Link
              className={cn(
                full
                  ? 'overflow-hidden rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-inherit [&:hover_[data-seller~=preview-image]_img]:scale-105 [&>div:not(:first-child)]:p-[13px] [&_strong]:block [&_strong]:text-[11px] [&_strong]:font-semibold [&_strong]:text-[var(--text-primary)] [&_small]:mx-0 [&_small]:my-1 [&_small]:block [&_small]:text-[9px] [&_small]:text-[var(--text-muted)] [&_[data-seller~=preview-price]]:[margin:0_12px_12px] [&_[data-seller~=preview-price]]:rounded-[8px] [&_[data-seller~=preview-price]]:bg-[var(--bg-elevated)] [&_[data-seller~=preview-price]]:p-[11px]! [&_[data-seller~=preview-price]_b]:text-[15px] [&_[data-seller~=preview-price]_b]:tabular-nums [&_[data-seller~=preview-price]_b]:text-[var(--text-primary)] max-[760px]:[&_strong]:text-[10px] max-[540px]:[&_strong]:text-[13px] max-[540px]:[&_[data-seller~=preview-price]_b]:text-[17px]'
                  : 'flex items-center gap-3 rounded-[9px] border border-[var(--border-default)] px-[11px] py-[13px] text-inherit transition-colors hover:border-[var(--color-primary)]/40 hover:bg-[var(--bg-elevated)] [&>img]:h-12 [&>img]:w-[45px] [&>img]:shrink-0 [&>img]:rounded-[7px] [&>img]:bg-[var(--bg-elevated)] [&>img]:object-contain [&>div]:min-w-0 [&_strong]:block [&_strong]:max-w-[220px] [&_strong]:overflow-hidden [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap [&_strong]:text-[10px] [&_strong]:font-semibold [&_strong]:text-[var(--text-primary)] [&_small]:mt-1 [&_small]:block [&_small]:text-[9px] [&_small]:text-[var(--text-muted)] max-[1250px]:[&_strong]:max-w-[150px] max-[1050px]:[&_strong]:max-w-[none] max-[540px]:flex-wrap max-[540px]:gap-[9px] max-[540px]:px-2 max-[540px]:py-[11px] max-[540px]:[&>img]:h-[43px] max-[540px]:[&>img]:w-9.5 max-[540px]:[&>div:nth-child(2)]:min-w-[130px] max-[540px]:[&>div:nth-child(2)]:flex-1 max-[540px]:[&_strong]:max-w-[200px] max-[540px]:[&_strong]:text-[10px] max-[540px]:[&_[data-seller~=preview-price]]:ml-[47px]',
              )}
              data-seller="auction-preview mini-row"
              to="/seller/auctions"
              key={auction.id}
            >
              {full ? (
                <div
                  className="relative grid h-[165px] place-items-center overflow-hidden bg-[var(--bg-elevated)] [&>img]:h-[90%] [&>img]:w-[80%] [&>img]:object-contain [&>img]:transition-transform [&>img]:duration-300 [&>[data-seller~=badge]]:absolute [&>[data-seller~=badge]]:left-2.5 [&>[data-seller~=badge]]:top-2.5 max-[1050px]:h-[135px] max-[540px]:h-[195px]"
                  data-seller="preview-image"
                >
                  <SafeImage
                    src={auction.images[0] ?? ''}
                    fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                    alt={auction.title}
                  />
                  <Badge tone={isLiveAuction(auction) ? 'green' : 'gray'}>
                    {isLiveAuction(auction) && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                        aria-hidden="true"
                      />
                    )}
                    {isLiveAuction(auction)
                      ? t('dashboard.auctionsPreview.liveBadge')
                      : t(`dashboard.auctionsPreview.lotStatus.${auction.status}`, {
                          defaultValue: auction.status,
                        })}
                  </Badge>
                </div>
              ) : (
                <SafeImage
                  src={auction.images[0] ?? ''}
                  fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                  alt={auction.title}
                />
              )}
              <div>
                <strong>{auction.title}</strong>
                <small>{auction.auction.title}</small>
              </div>
              <div
                className="ml-auto [&_small]:block [&_small]:text-[9px] [&_small]:text-[var(--text-muted)] [&_b]:block [&_b]:text-[11px] [&_b]:tabular-nums [&_b]:text-[var(--text-primary)] [&>span]:mt-[9px] [&>span]:flex [&>span]:items-center [&>span]:justify-between [&>span]:text-[9px] [&>span]:text-[var(--color-primary)]"
                data-seller="preview-price"
              >
                <small>{t('dashboard.auctionsPreview.startingPrice')}</small>
                <b>{money(auction.proposedStartingPrice)}</b>
                {full && (
                  <span>
                    {t('dashboard.auctionsPreview.exploreSession')}{' '}
                    <ExportOutlined className="text-[14px]" aria-hidden="true" />
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title={
            isLoading
              ? t('dashboard.auctionsPreview.loading')
              : t('dashboard.auctionsPreview.emptyTitle')
          }
          description={t('dashboard.auctionsPreview.emptyDesc')}
          action={
            <SellerLink to="/seller/auctions/new" secondary>
              <PlusOutlined className="text-[15px]" aria-hidden="true" />
              {t('dashboard.auctionsPreview.createDraft')}
            </SellerLink>
          }
        />
      )}
    </Panel>
  );
}

export function WalletPanel() {
  const { t } = useTranslation('seller');
  const user = useSellerSession();
  return (
    <Panel
      title={t('dashboard.walletPanel.title')}
      subtitle={t('dashboard.walletPanel.subtitle')}
      action={<SafetyCertificateOutlined className="text-[19px]" aria-hidden="true" />}
    >
      <div
        className="mb-[15px] flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 [&_small]:text-[9px] [&_small]:tracking-[0.7px] [&_small]:text-[var(--text-muted)] [&_strong]:mx-0 [&_strong]:my-1.5 [&_strong]:block [&_strong]:text-[26px] [&_strong]:font-bold [&_strong]:tracking-[-1px] [&_strong]:tabular-nums [&_strong]:text-[var(--text-primary)] [&_p]:m-0 [&_p]:text-[9px] [&_p]:text-[var(--text-muted)] [&>svg]:text-[var(--color-primary)]!"
        data-seller="wallet-highlight"
      >
        <div>
          <small>{t('dashboard.walletPanel.availableLabel')}</small>
          <strong>{money(user.wallet?.balance ?? 0)}</strong>
          <p>{t('dashboard.walletPanel.syncedNote')}</p>
        </div>
        <WalletOutlined className="text-[34px]" aria-hidden="true" />
      </div>
      <div
        className="flex items-center justify-between border-b border-[var(--border-default)] px-0 py-[11px] text-[10px] tabular-nums text-[var(--text-muted)] [&_span]:flex [&_span]:items-center [&_span]:gap-2 [&_b]:text-[var(--text-primary)]"
        data-seller="wallet-details"
      >
        <span>
          <LockOutlined className="text-[16px]" aria-hidden="true" />
          {t('dashboard.walletPanel.lockedLabel')}
        </span>
        <b>{money(user.wallet?.lockedBalance ?? 0)}</b>
      </div>
      <div
        className="flex items-center justify-between border-b border-[var(--border-default)] px-0 py-[11px] text-[10px] text-[var(--text-muted)] [&_span]:flex [&_span]:items-center [&_span]:gap-2 [&_b]:text-[var(--text-primary)]"
        data-seller="wallet-details"
      >
        <span>{t('dashboard.walletPanel.currencyLabel')}</span>
        <b>{user.wallet?.currency ?? 'VND'}</b>
      </div>
      <SellerLink to="/seller/finance" secondary>
        {t('dashboard.walletPanel.detailsLink')}{' '}
        <ArrowRightOutlined className="text-[15px]" aria-hidden="true" />
      </SellerLink>
    </Panel>
  );
}
