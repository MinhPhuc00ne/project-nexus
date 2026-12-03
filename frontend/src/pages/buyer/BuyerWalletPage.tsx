import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  CheckCircle,
  Clock,
  Copy,
  Landmark,
  Lock,
  Plus,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { Button, Card, EmptyState, Skeleton } from '@/components/ui';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { getStoredToken } from '@/features/auth/services/auth';
import { createNotificationConnection } from '@/features/notifications/services/notificationSocket';
import {
  checkBuyerDepositStatusApi,
  createBuyerWithdrawalApi,
  depositBuyerWalletApi,
  getBuyerTransactionsApi,
  getBuyerWalletApi,
  getBuyerWithdrawalsApi,
  type BuyerFinanceTransaction,
  type BuyerWithdrawalInput,
  type WalletDepositProvider,
} from '@/features/wallet/services/wallet.service';
import WalletTopUpModal from '../../components/wallet/WalletTopUpModal';
import BuyerWithdrawalModal from '../../components/wallet/BuyerWithdrawalModal';
import BuyerLinkedBankCard from '../../components/wallet/BuyerLinkedBankCard';
import BuyerPageHeader from '../../components/buyer/BuyerPageHeader';
import type { SellerWithdrawal } from '@/features/wallet/types/seller-finance.types';

type FilterType = 'ALL' | 'TOP_UP' | 'PAYMENT' | 'REFUND' | 'WITHDRAWAL';

const statusBadge: Record<string, { icon: React.ReactNode; cls: string }> = {
  SUCCESS: {
    icon: <CheckCircle size={10} aria-hidden="true" />,
    cls: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  COMPLETED: {
    icon: <CheckCircle size={10} aria-hidden="true" />,
    cls: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  PENDING: {
    icon: <Clock size={10} aria-hidden="true" />,
    cls: 'border-amber-500/30 bg-amber-500/12 text-amber-800 dark:text-amber-300',
  },
  APPROVED: {
    icon: <Clock size={10} aria-hidden="true" />,
    cls: 'border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
  },
  REJECTED: {
    icon: <AlertCircle size={10} aria-hidden="true" />,
    cls: 'border-red-500/30 bg-red-500/12 text-red-700 dark:text-red-300',
  },
  FAILED: {
    icon: <AlertCircle size={10} aria-hidden="true" />,
    cls: 'border-red-500/30 bg-red-500/12 text-red-700 dark:text-red-300',
  },
};

const withdrawalStatusLabelKeys = {
  PENDING: 'walletPage.withdrawalStatus.pending',
  APPROVED: 'walletPage.withdrawalStatus.approved',
  COMPLETED: 'walletPage.withdrawalStatus.completed',
  REJECTED: 'walletPage.withdrawalStatus.rejected',
} as const;

const transactionStatusLabelKeys = {
  PENDING: 'walletPage.transactionStatus.pending',
  SUCCESS: 'walletPage.transactionStatus.success',
  COMPLETED: 'walletPage.transactionStatus.success',
  FAILED: 'walletPage.transactionStatus.failed',
  CANCELLED: 'walletPage.transactionStatus.cancelled',
} as const;

function isKnownTransactionStatus(
  status: string,
): status is keyof typeof transactionStatusLabelKeys {
  return Object.prototype.hasOwnProperty.call(transactionStatusLabelKeys, status);
}

const filterTabs = [
  { key: 'ALL', labelKey: 'walletPage.tabs.all' },
  { key: 'TOP_UP', labelKey: 'walletPage.tabs.topUp' },
  { key: 'PAYMENT', labelKey: 'walletPage.tabs.payment' },
  { key: 'REFUND', labelKey: 'walletPage.tabs.refund' },
  { key: 'WITHDRAWAL', labelKey: 'walletPage.tabs.withdrawal' },
] as const satisfies { key: FilterType; labelKey: string }[];

export default function BuyerWalletPage() {
  const { t, i18n } = useTranslation('buyer');
  const { user, refreshProfile } = useAuth();
  const toast = useToast();
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [showTopUp, setShowTopUp] = useState(false);
  const [showWithdrawal, setShowWithdrawal] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<WalletDepositProvider>('PAYOS');
  const [submittingTopUp, setSubmittingTopUp] = useState(false);
  const submittingTopUpRef = useRef(false);
  const [submittingWithdrawal, setSubmittingWithdrawal] = useState(false);
  const submittingWithdrawalRef = useRef(false);
  const [pendingDepositOrderCode, setPendingDepositOrderCode] = useState<number | null>(null);
  const [withdrawals, setWithdrawals] = useState<SellerWithdrawal[]>([]);
  const [loadingWithdrawals, setLoadingWithdrawals] = useState(true);
  const [copiedWalletId, setCopiedWalletId] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [balance, setBalance] = useState<number>(0);
  const [lockedBalance, setLockedBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<BuyerFinanceTransaction[]>([]);

  const fetchWithdrawals = useCallback(async () => {
    setLoadingWithdrawals(true);
    try {
      const result = await getBuyerWithdrawalsApi(1, 10);
      setWithdrawals(result.items);
    } catch (error) {
      console.error('Unable to load Buyer withdrawal requests:', error);
      toast.error(toUserErrorMessage(error, t('walletPage.withdrawalsLoadError')));
    } finally {
      setLoadingWithdrawals(false);
    }
  }, [t, toast]);

  const fetchWallet = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [data, financeHistory] = await Promise.all([
        getBuyerWalletApi(),
        getBuyerTransactionsApi(1, 50),
      ]);
      if (data) {
        setBalance(Number(data.balance) || 0);
        setLockedBalance(Number(data.lockedBalance) || 0);
        setTransactions(Array.isArray(financeHistory.items) ? financeHistory.items : []);
      }
    } catch (error) {
      console.error('Unable to load Buyer wallet:', error);
      const msg = toUserErrorMessage(error, t('walletPage.loadError'));
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [t, toast]);

  useEffect(() => {
    void fetchWallet();
  }, [fetchWallet]);

  useEffect(() => {
    void fetchWithdrawals();
  }, [fetchWithdrawals]);

  useEffect(() => {
    const token = getStoredToken();
    const userId = user?.id;
    if (!token || !userId) return;

    try {
      const connection = createNotificationConnection();
      connection.socket.on('notification:new', (notification) => {
        if (notification.userId !== userId) return;
        const isWalletEvent =
          notification.targetUrl === '/buyer/wallet' || notification.type === 'PAYMENT';
        if (isWalletEvent) {
          void Promise.all([fetchWallet(), fetchWithdrawals()]);
        }
      });
      connection.connect();
      return () => connection.disconnect();
    } catch {
      return undefined;
    }
  }, [fetchWallet, fetchWithdrawals, user?.id]);

  useEffect(() => {
    if (pendingDepositOrderCode === null) return;
    let active = true;
    let attempts = 0;
    let timeoutId: number;

    const pollDepositStatus = async () => {
      try {
        const status = await checkBuyerDepositStatusApi(pendingDepositOrderCode);
        if (!active) return;
        if (status.status !== 'PENDING') {
          setPendingDepositOrderCode(null);
          if (status.status === 'SUCCESS') {
            setBalance(status.balance);
            toast.success(t('walletPage.depositCompleted'));
          } else {
            toast.error(t('walletPage.depositFailed'));
          }
          void fetchWallet();
          return;
        }
      } catch (error) {
        console.warn('Unable to check Buyer wallet deposit status:', error);
      }

      attempts += 1;
      if (attempts >= 24) {
        setPendingDepositOrderCode(null);
        toast.error(t('walletPage.depositStatusPending'));
        return;
      }
      timeoutId = window.setTimeout(() => void pollDepositStatus(), 5000);
    };

    timeoutId = window.setTimeout(() => void pollDepositStatus(), 5000);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [fetchWallet, pendingDepositOrderCode, t, toast]);

  const handleDeposit = async () => {
    if (submittingTopUp || submittingTopUpRef.current) return;
    const amount = Number(topUpAmount);
    if (!amount || amount < 10000) {
      toast.error(t('walletPage.minDepositError'));
      return;
    }
    const paymentWindow = selectedMethod === 'PAYOS' ? window.open('about:blank', '_blank') : null;
    if (selectedMethod === 'PAYOS' && !paymentWindow) {
      toast.error(t('walletPage.paymentWindowBlocked'));
      return;
    }
    if (paymentWindow) paymentWindow.opener = null;
    submittingTopUpRef.current = true;
    setSubmittingTopUp(true);
    try {
      const res = await depositBuyerWalletApi({ amount, provider: selectedMethod });
      if (res.checkoutUrl) {
        paymentWindow?.location.assign(res.checkoutUrl);
        if (res.orderCode) setPendingDepositOrderCode(res.orderCode);
      } else {
        paymentWindow?.close();
        if (typeof res.balance === 'number') setBalance(res.balance);
      }
      toast.success(t('walletPage.depositRequestSent'));
      setShowTopUp(false);
      setTopUpAmount('');
      void fetchWallet();
    } catch (err) {
      paymentWindow?.close();
      toast.error(toUserErrorMessage(err, t('walletPage.depositConnectError')));
    } finally {
      submittingTopUpRef.current = false;
      setSubmittingTopUp(false);
    }
  };

  const handleWithdrawal = async (input: BuyerWithdrawalInput) => {
    if (submittingWithdrawal || submittingWithdrawalRef.current) return;
    submittingWithdrawalRef.current = true;
    setSubmittingWithdrawal(true);
    try {
      const result = await createBuyerWithdrawalApi(input);
      setBalance(result.wallet.balance);
      setLockedBalance(result.wallet.lockedBalance);
      toast.success(result.message || t('walletPage.withdrawalRequestSent'));
      setShowWithdrawal(false);
      await Promise.all([fetchWallet(), fetchWithdrawals(), refreshProfile()]);
    } catch (error) {
      console.error('Unable to submit Buyer withdrawal request:', error);
      toast.error(toUserErrorMessage(error, t('walletPage.withdrawalRequestFailed')));
    } finally {
      submittingWithdrawalRef.current = false;
      setSubmittingWithdrawal(false);
    }
  };

  const handleCopyWalletId = async () => {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedWalletId(true);
      window.setTimeout(() => setCopiedWalletId(false), 1800);
    } catch (error) {
      console.error('Unable to copy wallet ID:', error);
      toast.error(t('walletPage.copyWalletIdFailed'));
    }
  };

  const safeTxs = Array.isArray(transactions) ? transactions : [];
  const filtered = safeTxs.filter((tx) => {
    if (filter === 'ALL') return true;
    if (filter === 'TOP_UP') return tx?.type === 'DEPOSIT' || tx?.type === 'TOP_UP';
    if (filter === 'PAYMENT') return tx?.type === 'PAYMENT' || tx?.type === 'ORDER_PAYMENT';
    if (filter === 'REFUND') return tx?.type === 'REFUND' || tx?.type === 'ESCROW_REFUND';
    return tx?.type === 'WITHDRAW';
  });

  const totalIn = safeTxs
    .filter(
      (tx) =>
        (tx?.amount ?? 0) > 0 &&
        (tx?.status === 'SUCCESS' || tx?.status === 'COMPLETED') &&
        (tx?.type === 'DEPOSIT' || tx?.type === 'TOP_UP'),
    )
    .reduce((sum, tx) => sum + Number(tx?.amount ?? 0), 0);

  const totalOut = safeTxs
    .filter(
      (tx) =>
        ((tx?.amount ?? 0) < 0 || tx?.type === 'WITHDRAW' || tx?.type === 'ORDER_PAYMENT') &&
        (tx?.status === 'SUCCESS' || tx?.status === 'COMPLETED') &&
        (tx?.type === 'PAYMENT' || tx?.type === 'ORDER_PAYMENT' || tx?.type === 'WITHDRAW'),
    )
    .reduce((sum, tx) => sum + Math.abs(Number(tx?.amount ?? 0)), 0);

  return (
    <div className="space-y-5">
      <BuyerPageHeader
        title={t('nav.wallet')}
        description={t('walletPage.cardTitle')}
        icon={<Wallet size={21} />}
      />
      {/* Balance Card */}
      <div className="relative isolate overflow-hidden rounded-2xl bg-[var(--color-navy)] p-5 text-white shadow-[var(--shadow-panel)] dark:border dark:border-[var(--border-default)] sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-20 size-56 rounded-full border-[28px] border-white/[0.07]" />
        <div className="pointer-events-none absolute -bottom-28 right-1/4 size-48 rounded-full bg-white/[0.05]" />
        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-black/15 px-3 py-1.5">
              <Wallet size={14} className="text-white/90" aria-hidden="true" />
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/90">
                {t('walletPage.cardTitle')}
              </p>
            </div>
            {loading ? (
              <Skeleton variant="text" className="h-9 w-48 bg-white/25" />
            ) : (
              <p className="text-3xl font-extrabold leading-tight tracking-tight tabular-nums sm:text-4xl">
                {formatCurrency(balance, i18n.language)}
              </p>
            )}
            <p className="mt-1 text-xs text-white/80">{t('walletPage.availableBalance')}</p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 sm:pt-1">
            <Button
              type="button"
              onClick={() => setShowTopUp(true)}
              className="bg-white text-[#3659e3] shadow-sm hover:bg-blue-50"
            >
              <Plus size={15} aria-hidden="true" />
              <span>{t('walletPage.topUpButton')}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowWithdrawal(true)}
              disabled={balance <= 0}
              className="border-white/40 bg-white/10 text-white hover:border-white/60 hover:bg-white/20 hover:text-white"
            >
              <ArrowDownToLine size={15} aria-hidden="true" />
              <span>{t('walletPage.withdrawButton')}</span>
            </Button>
          </div>
        </div>

        <div className="relative z-10 mt-6 flex flex-col gap-3 border-t border-white/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex items-center gap-2 text-xs text-white/90">
            <span className="flex size-7 items-center justify-center rounded-full bg-white/15">
              <Lock size={13} aria-hidden="true" />
            </span>
            <span>{t('walletPage.escrowLocked')}</span>
            <strong className="tabular-nums">{formatCurrency(lockedBalance, i18n.language)}</strong>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyWalletId()}
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-black/15 px-3 py-1.5 font-mono text-[11px] text-white/85 tabular-nums transition hover:bg-black/25 hover:text-white sm:min-h-8"
            title={t('walletPage.copyWalletIdTitle')}
          >
            <span>{user?.id ? formatShortCode(user.id, 'WLT') : 'NEXUS-USER'}</span>
            {copiedWalletId ? (
              <Check size={12} aria-hidden="true" />
            ) : (
              <Copy size={12} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {loadError && !loading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-danger)]/40 bg-red-500/12 p-4 text-xs text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void fetchWallet()}>
            {t('walletPage.retry')}
          </Button>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="flex items-center gap-3 p-4 sm:p-5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
            <ArrowDownLeft size={17} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {t('walletPage.totalTopUp')}
            </p>
            {loading ? (
              <Skeleton variant="text" className="mt-1 h-5 w-28" />
            ) : (
              <p className="mt-1 truncate text-base font-extrabold text-emerald-700 tabular-nums dark:text-emerald-300 sm:text-lg">
                {formatCurrency(totalIn, i18n.language)}
              </p>
            )}
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4 sm:p-5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-700 dark:text-rose-300">
            <ArrowUpRight size={17} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {t('walletPage.totalSpent')}
            </p>
            {loading ? (
              <Skeleton variant="text" className="mt-1 h-5 w-28" />
            ) : (
              <p className="mt-1 truncate text-base font-extrabold text-rose-700 tabular-nums dark:text-rose-300 sm:text-lg">
                {formatCurrency(totalOut, i18n.language)}
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Top Up Modal */}
      <WalletTopUpModal
        isOpen={showTopUp}
        onClose={() => setShowTopUp(false)}
        topUpAmount={topUpAmount}
        setTopUpAmount={setTopUpAmount}
        selectedMethod={selectedMethod}
        setSelectedMethod={setSelectedMethod}
        onConfirm={() => void handleDeposit()}
        submitting={submittingTopUp}
      />

      {showWithdrawal && (
        <BuyerWithdrawalModal
          balance={balance}
          profile={user}
          submitting={submittingWithdrawal}
          onClose={() => setShowWithdrawal(false)}
          onSubmit={(input) => void handleWithdrawal(input)}
        />
      )}

      <BuyerLinkedBankCard profile={user} />

      {/* Withdrawal Requests */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[var(--border-default)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
              <Landmark size={17} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {t('walletPage.withdrawalHistoryTitle')}
              </h2>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                {t('walletPage.withdrawalHistorySubtitle')}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void Promise.all([fetchWithdrawals(), fetchWallet()])}
            disabled={loadingWithdrawals}
            className="self-start sm:self-auto"
          >
            <RefreshCw
              size={13}
              className={loadingWithdrawals ? 'animate-spin' : ''}
              aria-hidden="true"
            />
            <span>{t('walletPage.refresh')}</span>
          </Button>
        </div>

        {loadingWithdrawals && (
          <div
            role="status"
            aria-busy="true"
            aria-label={t('walletPage.loadingWithdrawals')}
            className="divide-y divide-[var(--border-default)] px-5 sm:px-6"
          >
            <span className="sr-only">{t('walletPage.loadingWithdrawals')}</span>
            {Array.from({ length: 2 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-4">
                <div className="flex flex-1 items-start gap-3">
                  <Skeleton variant="rectangular" className="size-9 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton variant="text" className="h-4 w-32" />
                    <Skeleton variant="text" className="h-3 w-56" />
                    <Skeleton variant="text" className="h-3 w-36" />
                  </div>
                </div>
                <Skeleton variant="text" className="h-6 w-24 rounded-full" />
              </div>
            ))}
          </div>
        )}

        {!loadingWithdrawals && withdrawals.length === 0 && (
          <EmptyState
            icon={<ArrowDownToLine size={20} aria-hidden="true" />}
            title={t('walletPage.emptyWithdrawals')}
            description={t('walletPage.withdrawalHistorySubtitle')}
            className="rounded-none border-0"
            action={
              <Button
                type="button"
                size="sm"
                onClick={() => setShowWithdrawal(true)}
                disabled={balance <= 0}
              >
                <ArrowDownToLine size={14} aria-hidden="true" />
                <span>{t('walletPage.withdrawButton')}</span>
              </Button>
            }
          />
        )}

        {!loadingWithdrawals && withdrawals.length > 0 && (
          <div className="divide-y divide-[var(--border-default)] px-5 sm:px-6">
            {withdrawals.map((request) => {
              const badge = statusBadge[request.status] ?? statusBadge.PENDING;
              return (
                <article
                  key={request.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                      <Landmark size={16} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                        {formatCurrency(request.amount, i18n.language)}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-[var(--text-secondary)] tabular-nums">
                        {request.bankName} · {request.accountNumber} · {request.accountHolderName}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
                        {new Date(request.createdAt).toLocaleString(getIntlLocale(i18n.language))}
                      </p>
                      {request.rejectionReason && (
                        <p className="mt-1 text-[11px] text-[var(--color-danger)]">
                          {t('walletPage.rejectionReason')}: {request.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${badge.cls}`}
                  >
                    {badge.icon}
                    <span>{t(withdrawalStatusLabelKeys[request.status])}</span>
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </Card>

      {/* Transaction History */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[var(--border-default)] px-5 py-4 sm:px-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            {t('walletPage.historyTitle')}
          </h2>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                aria-pressed={filter === tab.key}
                className={`min-h-11 shrink-0 rounded-full px-3.5 py-2 text-[11px] font-semibold transition sm:min-h-8 ${
                  filter === tab.key
                    ? 'bg-[var(--color-primary)] text-white shadow-sm'
                    : 'border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t(tab.labelKey)}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div
            role="status"
            aria-busy="true"
            aria-label={t('walletPage.loadingHistory')}
            className="divide-y divide-[var(--border-default)] px-5 sm:px-6"
          >
            <span className="sr-only">{t('walletPage.loadingHistory')}</span>
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 py-3.5">
                <div className="flex flex-1 items-start gap-3">
                  <Skeleton variant="rectangular" className="size-8 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton variant="text" className="h-3.5 w-48" />
                    <Skeleton variant="text" className="h-3 w-32" />
                  </div>
                </div>
                <div className="space-y-1.5 text-right">
                  <Skeleton variant="text" className="h-3.5 w-24" />
                  <Skeleton variant="text" className="h-4 w-16 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <EmptyState
            icon={<Wallet size={22} aria-hidden="true" />}
            title={t('walletPage.emptyHistory')}
            className="rounded-none border-0"
          />
        )}

        {!loading && filtered.length > 0 && (
          <div className="divide-y divide-[var(--border-default)] px-5 sm:px-6">
            {filtered.map((tx) => {
              const amount = Number(tx.amount);
              const isWithdrawal = tx.type === 'WITHDRAW';
              const isOrderPayment = tx.type === 'ORDER_PAYMENT';
              const isDebit = isWithdrawal || isOrderPayment || amount < 0;
              const isPositive = !isDebit && amount > 0;
              const badge = statusBadge[tx.status] ?? statusBadge.COMPLETED;
              let transactionIcon = <ArrowUpRight size={15} aria-hidden="true" />;
              let transactionIconClass = 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]';
              let amountPrefix = '';
              if (isPositive) {
                transactionIcon = <ArrowDownLeft size={15} aria-hidden="true" />;
                transactionIconClass = 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
                amountPrefix = '+';
              } else if (isWithdrawal) {
                transactionIcon = <ArrowDownToLine size={15} aria-hidden="true" />;
                transactionIconClass = 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]';
                amountPrefix = '-';
              } else if (isDebit) {
                amountPrefix = '-';
              }

              return (
                <div key={tx.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${transactionIconClass}`}
                    >
                      {transactionIcon}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {tx.description || tx.type}
                      </p>
                      <p className="mt-1 text-[10px] text-[var(--text-muted)] tabular-nums">
                        {new Date(tx.createdAt).toLocaleString(getIntlLocale(i18n.language))}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={`text-xs font-extrabold tabular-nums ${
                        isPositive
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {amountPrefix}
                      {formatCurrency(Math.abs(amount), i18n.language)}
                    </p>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${badge.cls}`}
                    >
                      {badge.icon}{' '}
                      <span>
                        {isKnownTransactionStatus(tx.status)
                          ? t(transactionStatusLabelKeys[tx.status])
                          : tx.status}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
