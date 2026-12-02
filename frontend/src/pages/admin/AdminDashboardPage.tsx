import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../i18n/config';
import { BadgeDollarSign, Gavel, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { Badge, Button, Panel } from '../../components/adminDashboard/shared/AdminUI';
import { formatMoney } from '../../components/adminDashboard/shared/adminData';
import { useAdminContext } from '../../components/adminDashboard/shared/useAdminContext';
import useOverviewData from '../../components/adminDashboard/Overview/useOverviewData';
import OverviewCharts from '../../components/adminDashboard/Overview/OverviewCharts';

const ADMIN_ROLE_KEYS = ['BUYER', 'SELLER', 'SUPPORT_STAFF', 'ADMIN'] as const;

export default function AdminDashboardPage() {
  const { t, i18n } = useTranslation('admin');
  const locale = getIntlLocale(i18n.language);
  const { actions } = useAdminContext();
  const { data, loading, errors, refresh } = useOverviewData();
  const monthlyRevenue = data.analytics?.revenuePeriods.find(
    (period) => period.unit === 'this month',
  );
  return (
    <div className="space-y-5">
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-sm xl:flex-row xl:items-center">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Badge>{t('overview.badge')}</Badge>
            {data.ghn && (
              <span className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                <span
                  className={`size-1.5 rounded-full ${data.ghn.ping.status === 'CONNECTED' ? 'bg-emerald-500' : 'bg-amber-500'}`}
                  aria-hidden="true"
                />
                {data.ghn.ping.status === 'CONNECTED'
                  ? t('overview.ghnConnected')
                  : t('overview.ghnDisconnected')}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {t('overview.title')}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={loading} onClick={refresh}>
            <RefreshCw size={14} aria-hidden="true" />
            {loading ? t('overview.loading') : t('overview.refresh')}
          </Button>
        </div>
      </section>
      {!!errors.length && (
        <p
          role="alert"
          className="rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
        >
          {t('overview.partialLoadError')}
        </p>
      )}
      <section
        aria-label={t('overview.metricsAria')}
        aria-busy={loading}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 [&>section]:p-4 [&>section_h2]:text-sm"
      >
        <Panel
          title={t('overview.revenueTitle')}
          subtitle={t('overview.revenueSubtitle')}
          icon={<BadgeDollarSign size={19} aria-hidden="true" />}
        >
          <p className="break-words text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
            {formatMoney(monthlyRevenue?.total ?? 0)}
          </p>
          <p className="mt-2 text-[10px] text-[var(--text-muted)]">{t('overview.revenueDesc')}</p>
          <div className="mt-5 flex justify-between gap-2 rounded-lg bg-[var(--color-primary)]/8 p-3 text-[11px]">
            <span className="text-[var(--text-secondary)]">{t('overview.feeRateLabel')}</span>
            <b className="tabular-nums text-[var(--color-primary)]">
              {data.settings ? `${data.settings.platformFeePercentage}%` : '—'}
            </b>
          </div>
        </Panel>
        <Panel
          title={t('overview.auctionsTitle')}
          subtitle={t('overview.auctionsSubtitle')}
          icon={<Gavel size={19} aria-hidden="true" />}
        >
          <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {t('overview.liveCount', { count: data.live ?? 0 })}
          </p>
          <p className="mt-2 text-[10px] text-[var(--text-muted)]">{t('overview.auctionsDesc')}</p>
          <div className="mt-5 flex justify-between gap-2 rounded-lg bg-[var(--color-primary)]/8 p-3 text-[11px]">
            <span className="text-[var(--text-secondary)]">{t('overview.antiSnipingLabel')}</span>
            <b className="tabular-nums text-[var(--color-primary)]">
              {data.settings
                ? t('overview.minutesUnit', { count: data.settings.antiSnipingExtendMinutes })
                : '—'}
            </b>
          </div>
        </Panel>
        <Panel
          title={t('overview.queuesTitle')}
          subtitle={t('overview.queuesSubtitle')}
          icon={<ShieldCheck size={19} aria-hidden="true" />}
        >
          <p className="text-2xl font-bold tabular-nums text-[var(--color-primary)]">
            {t('overview.requestsCount', { count: data.queues?.totalPendingActions ?? 0 })}
          </p>
          <p className="mt-2 text-[10px] text-[var(--text-muted)]">{t('overview.queuesDesc')}</p>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[
              {
                label: t('overview.queueSeller'),
                count: data.queues?.pendingQueues.sellerUpgradeRequests ?? 0,
                tab: 'sellers' as const,
              },
              {
                label: t('overview.queueDispute'),
                count: data.queues?.pendingQueues.openDisputes ?? 0,
                tab: 'refunds' as const,
              },
              {
                label: t('overview.queue3d'),
                count: data.queues?.pendingQueues.auctionConsignments ?? 0,
                tab: 'auctions' as const,
              },
            ].map((item) => (
              <button
                type="button"
                key={item.tab}
                onClick={() => actions.navigate(item.tab)}
                className="min-h-11 rounded-lg bg-[var(--color-primary)]/10 p-3 text-center transition-colors hover:bg-[var(--color-primary)]/18"
              >
                <b className="text-sm tabular-nums text-[var(--color-primary)]">{item.count}</b>
                <p className="mt-1 text-[10px] text-[var(--text-secondary)]">{item.label}</p>
              </button>
            ))}
          </div>
        </Panel>
        <Panel
          title={t('overview.usersTitle')}
          subtitle={t('overview.usersSubtitle')}
          icon={<Users size={19} aria-hidden="true" />}
        >
          <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {(data.users?.total ?? 0).toLocaleString(locale)}{' '}
            <span className="text-base font-medium text-[var(--text-secondary)]">
              {t('overview.usersUnit')}
            </span>
          </p>
          <p className="mt-2 text-[10px] text-[var(--text-muted)]">{t('overview.usersDesc')}</p>
          <div className="mt-5 grid grid-cols-4 gap-1 rounded-lg bg-[var(--color-primary)]/8 p-3 text-center text-[10px]">
            {ADMIN_ROLE_KEYS.map((role) => (
              <div key={role}>
                <b className="tabular-nums text-[var(--color-primary)]">
                  {data.users?.roles[role] ?? 0}
                </b>
                <p className="mt-1 text-[var(--text-secondary)]">{t(`roles.${role}`)}</p>
              </div>
            ))}
          </div>
        </Panel>
      </section>
      <OverviewCharts data={data.analytics} loading={loading} />
    </div>
  );
}
