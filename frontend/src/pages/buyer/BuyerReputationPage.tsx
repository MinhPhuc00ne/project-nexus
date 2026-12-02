import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gavel,
  Gem,
  History,
  Info,
  Medal,
  ShieldCheck,
  Store,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { getIntlLocale } from '../../i18n/config';
import { formatShortCode } from '@/lib/formatters';
import {
  getReputationLogsApi,
  getReputationSummaryApi,
  type ReputationLogItem,
  type ReputationSummary,
  type ReputationTrustLevel,
} from '@/features/account/services/reputation.service';
import { ROUTES } from '../../routes/paths';

const TRUST_LEVEL_CONFIG = {
  EXCELLENT: {
    labelKey: 'reputationPage.trustLevels.excellentLabel',
    badgeCls: 'border-indigo-500/30 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
    icon: Gem,
    descKey: 'reputationPage.trustLevels.excellentDesc',
  },
  GOOD: {
    labelKey: 'reputationPage.trustLevels.goodLabel',
    badgeCls: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    icon: ShieldCheck,
    descKey: 'reputationPage.trustLevels.goodDesc',
  },
  STANDARD: {
    labelKey: 'reputationPage.trustLevels.standardLabel',
    badgeCls:
      'border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
    icon: Medal,
    descKey: 'reputationPage.trustLevels.standardDesc',
  },
  PROBATION: {
    labelKey: 'reputationPage.trustLevels.probationLabel',
    badgeCls: 'border-amber-500/30 bg-amber-500/12 text-amber-800 dark:text-amber-300',
    icon: AlertTriangle,
    descKey: 'reputationPage.trustLevels.probationDesc',
  },
  SUSPENDED: {
    labelKey: 'reputationPage.trustLevels.suspendedLabel',
    badgeCls: 'border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300',
    icon: Ban,
    descKey: 'reputationPage.trustLevels.suspendedDesc',
  },
} as const;

export default function BuyerReputationPage() {
  const { t, i18n } = useTranslation('buyer');
  const [summary, setSummary] = useState<ReputationSummary | null>(null);
  const [logs, setLogs] = useState<ReputationLogItem[]>([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(true);

  const fetchReputationData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, logsRes] = await Promise.allSettled([
        getReputationSummaryApi(),
        getReputationLogsApi(page, limit),
      ]);

      if (sumRes.status === 'fulfilled' && sumRes.value) {
        setSummary(sumRes.value);
      }
      if (logsRes.status === 'fulfilled' && logsRes.value) {
        setLogs(logsRes.value.items || []);
        setTotalLogs(logsRes.value.total || 0);
      }
    } catch {
      // Ignored
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    void fetchReputationData();
  }, [fetchReputationData]);

  const score = summary?.score ?? 100;
  const trustLevelKey = (summary?.trustLevel || 'GOOD') as ReputationTrustLevel;
  const config = TRUST_LEVEL_CONFIG[trustLevelKey] || TRUST_LEVEL_CONFIG.GOOD;
  const TrustIcon = config.icon;
  const totalPages = Math.ceil(totalLogs / limit) || 1;

  let progressBarColor = 'bg-rose-500';
  if (score >= 80) {
    progressBarColor = 'bg-gradient-to-r from-emerald-500 to-indigo-600';
  } else if (score >= 50) {
    progressBarColor = 'bg-[var(--color-primary)]';
  } else if (score >= 20) {
    progressBarColor = 'bg-amber-500';
  }

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
            <Award size={20} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-[var(--text-primary)]">
              {t('reputationPage.title')}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">{t('reputationPage.subtitle')}</p>
          </div>
        </div>

        <Link
          to={ROUTES.BUYER}
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] transition hover:underline sm:min-h-0"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span>{t('reputationPage.backToOverview')}</span>
        </Link>
      </Card>

      {loading && !summary ? (
        <div
          role="status"
          aria-busy="true"
          aria-label={t('reputationPage.loading')}
          className="space-y-6"
        >
          <span className="sr-only">{t('reputationPage.loading')}</span>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <Card className="space-y-4 p-6 md:col-span-7">
              <div className="flex items-center justify-between">
                <Skeleton variant="text" className="h-3.5 w-32" />
                <Skeleton variant="text" className="h-6 w-32 rounded-full" />
              </div>
              <Skeleton variant="text" className="h-12 w-36" />
              <Skeleton variant="rectangular" className="h-3 w-full rounded-full" />
              <Skeleton variant="rectangular" className="h-16 w-full rounded-xl" />
            </Card>
            <Card className="space-y-3 p-6 md:col-span-5">
              <Skeleton variant="text" className="h-3.5 w-36" />
              <Skeleton variant="rectangular" className="h-14 w-full rounded-xl" />
              <Skeleton variant="rectangular" className="h-14 w-full rounded-xl" />
              <Skeleton variant="rectangular" className="h-14 w-full rounded-xl" />
            </Card>
          </div>
          <Card className="space-y-3 p-5">
            <Skeleton variant="text" className="h-4 w-48" />
            <Skeleton variant="rectangular" className="h-40 w-full rounded-xl" />
          </Card>
        </div>
      ) : (
        <>
          {/* Top Grid: Score Gauge & Privileges */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {/* Left: Overall Score (7 cols) */}
            <Card className="flex flex-col justify-between p-6 md:col-span-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    {t('reputationPage.currentIndex')}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${config.badgeCls}`}
                  >
                    <TrustIcon className="size-3.5" aria-hidden="true" />
                    <span>{t(config.labelKey)}</span>
                  </span>
                </div>

                <div className="mt-5 flex items-baseline gap-3">
                  <span className="text-5xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                    {score}
                  </span>
                  <span className="text-sm font-bold text-[var(--text-muted)] tabular-nums">
                    {t('reputationPage.maxScore')}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="h-3 w-full overflow-hidden rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${progressBarColor}`}
                      style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                    <span>{t('reputationPage.scale0')}</span>
                    <span>{t('reputationPage.scale20')}</span>
                    <span>{t('reputationPage.scale80')}</span>
                    <span>{t('reputationPage.scale100')}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/70 p-3.5 text-xs text-[var(--text-secondary)]">
                <Info
                  size={16}
                  className="mt-0.5 shrink-0 text-[var(--color-primary)]"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">{t(config.descKey)}</p>
              </div>
            </Card>

            {/* Right: Privileges & Safety (5 cols) */}
            <Card className="flex flex-col justify-between p-6 md:col-span-5">
              <div>
                <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  {t('reputationPage.privilegesTitle')}
                </h3>

                <div className="space-y-3">
                  {/* Privilege 1: VIP Auction */}
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
                        <Gavel size={16} aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-bold text-[var(--text-primary)]">
                          {t('reputationPage.vipAuctionTitle')}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {t('reputationPage.vipAuctionReq')}
                        </p>
                      </div>
                    </div>
                    {score >= 80 ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <span>{t('reputationPage.eligible')}</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-bold text-[var(--text-muted)]">
                        {t('reputationPage.notEligible')}
                      </span>
                    )}
                  </div>

                  {/* Privilege 2: Become Seller */}
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400">
                        <Store size={16} aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-bold text-[var(--text-primary)]">
                          {t('reputationPage.openShopTitle')}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {t('reputationPage.openShopReq')}
                        </p>
                      </div>
                    </div>
                    {score >= 20 && !summary?.isSuspended ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <span>{t('reputationPage.eligible')}</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-bold text-rose-700 dark:text-rose-300">
                        <AlertTriangle size={14} aria-hidden="true" />
                        <span>{t('reputationPage.restricted')}</span>
                      </span>
                    )}
                  </div>

                  {/* Privilege 3: Verified Status */}
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck size={16} aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-bold text-[var(--text-primary)]">
                          {t('reputationPage.safeStatusTitle')}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {t('reputationPage.safeStatusDesc')}
                        </p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <span>{t('reputationPage.goodStanding')}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-[var(--border-default)] pt-3">
                <Link
                  to="/buyer/orders"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:bg-[var(--bg-muted)] sm:min-h-9"
                >
                  <span>{t('reputationPage.viewOrdersForPoints')}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </div>

          {/* Bottom Card: Reputation Audit History */}
          <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] pb-4">
              <div className="flex items-center gap-2">
                <History size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  {t('reputationPage.historyTitle')}
                </h2>
                <span className="text-xs font-normal text-[var(--text-muted)] tabular-nums">
                  {t('reputationPage.recordsCount', { count: totalLogs })}
                </span>
              </div>
            </div>

            {logs.length === 0 ? (
              <EmptyState
                icon={<Award size={28} aria-hidden="true" />}
                title={t('reputationPage.emptyTitle')}
                description={t('reputationPage.emptyDesc')}
                className="border-0 py-8"
              />
            ) : (
              <Table regionLabel={t('reputationPage.historyTableAria')} className="text-xs">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>{t('reputationPage.colTime')}</TableHead>
                    <TableHead>{t('reputationPage.colReason')}</TableHead>
                    <TableHead className="text-center">{t('reputationPage.colDelta')}</TableHead>
                    <TableHead className="text-right">
                      {t('reputationPage.colBalanceAfter')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => {
                    const isPositive = log.deltaPoints > 0;
                    return (
                      <TableRow key={log.id}>
                        <TableCell className="whitespace-nowrap text-[var(--text-secondary)] tabular-nums">
                          {new Date(log.createdAt).toLocaleString(getIntlLocale(i18n.language))}
                        </TableCell>
                        <TableCell className="font-medium text-[var(--text-primary)]">
                          <p>{log.reason}</p>
                          {log.referenceId && (
                            <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                              {t('reputationPage.referenceCode', {
                                code: formatShortCode(log.referenceId, 'REF'),
                              })}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-center font-extrabold tabular-nums">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs ${
                              isPositive
                                ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                : 'border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {isPositive ? `+${log.deltaPoints}` : log.deltaPoints}{' '}
                            {t('reputationPage.pointsUnit')}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-bold text-[var(--text-primary)] tabular-nums">
                          {log.balanceAfter} {t('reputationPage.pointsUnit')}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-3 text-xs">
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {t('reputationPage.pageLabel', { page, totalPages })}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={page <= 1}
                    aria-label={t('reputationPage.prevPage')}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  >
                    <ChevronLeft size={14} aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={page >= totalPages}
                    aria-label={t('reputationPage.nextPage')}
                    onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  >
                    <ChevronRight size={14} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
