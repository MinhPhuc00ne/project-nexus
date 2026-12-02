import { useCallback, useEffect, useState, type ReactElement } from 'react';
import {
  ExternalLink,
  Landmark as BankOutlined,
  Loader2,
  Plus as PlusOutlined,
  QrCode,
  RefreshCw as ReloadOutlined,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { getStoredToken } from '@/features/auth/services/auth';
import { createNotificationConnection } from '@/features/notifications/services/notificationSocket';
import type { PayosPaymentInfo } from '@/features/orders/services/orders';
import { getSellerRevenue } from '@/features/wallet/services/sellerFinance';
import {
  checkBuyerDepositStatusApi,
  depositBuyerWalletApi,
  type WalletDepositProvider,
} from '@/features/wallet/services/wallet.service';
import useProductResource from '../../components/productDetail/useProductResource';
import { PayosQrModal } from '../../components/checkout/PayosQrModal';
import Popup from '../../components/Popup';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '@/lib/apiErrors';
import WalletTopUpModal from '../../components/wallet/WalletTopUpModal';
import { useSellerSession } from '../../components/seller/SellerSession';
import { PageHeading, Panel, SellerButton } from '../../components/seller/SellerUI';
import SellerResourceState from '../../components/seller/SellerResourceState';
import SellerFinanceSummary from '../../components/seller/SellerFinanceSummary';
import SellerFinanceHistory from '../../components/seller/SellerFinanceHistory';
import SellerLinkedBankCard from '../../components/seller/SellerLinkedBankCard';
import SellerWithdrawalModal from '../../components/seller/SellerWithdrawalModal';

export default function SellerFinancePage(): ReactElement {
  const user = useSellerSession();
  const { token } = useAuth();
  return <FinanceWorkspace key={`${user.id}:${token}`} />;
}

function FinanceWorkspace(): ReactElement {
  const { t } = useTranslation('seller');
  const user = useSellerSession();
  const { refreshProfile } = useAuth();
  const toast = useToast();
  const [revision, setRevision] = useState(0);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<WalletDepositProvider>('PAYOS');
  const [submittingTopUp, setSubmittingTopUp] = useState(false);
  const [pendingDepositOrderCode, setPendingDepositOrderCode] = useState<number | null>(null);
  const [payosDeposit, setPayosDeposit] = useState<{
    orderCode: number;
    payment: PayosPaymentInfo;
  } | null>(null);
  const [payosPopupOpen, setPayosPopupOpen] = useState(false);

  const load = useCallback(() => {
    if (revision < 0) return Promise.reject(new Error('Invalid revision'));
    return getSellerRevenue();
  }, [revision]);
  const revenue = useProductResource(load);

  const refresh = useCallback((): void => {
    setRevision((value) => value + 1);
  }, []);

  const saved = useCallback((): void => {
    refresh();
    void refreshProfile();
  }, [refresh, refreshProfile]);

  const applyDepositStatusResult = useCallback(
    (status: Awaited<ReturnType<typeof checkBuyerDepositStatusApi>>): boolean => {
      if (status.status === 'PENDING') return false;
      setPendingDepositOrderCode(null);
      setPayosPopupOpen(false);
      setPayosDeposit(null);
      if (status.status === 'SUCCESS') {
        toast.success(t('finance.topUp.completed'));
      } else {
        toast.error(t('finance.topUp.failed'));
      }
      saved();
      return true;
    },
    [saved, t, toast],
  );

  useEffect(() => {
    const token = getStoredToken();
    const userId = user?.id;
    if (!token || !userId) return undefined;

    try {
      const connection = createNotificationConnection();
      connection.socket.on('notification:new', (notification) => {
        if (notification.userId !== userId) return;
        const isWalletEvent =
          notification.targetUrl === '/seller/finance' || notification.type === 'PAYMENT';
        if (!isWalletEvent) return;
        if (pendingDepositOrderCode !== null) {
          void checkBuyerDepositStatusApi(pendingDepositOrderCode)
            .then((status) => {
              if (!applyDepositStatusResult(status)) saved();
            })
            .catch(() => saved());
          return;
        }
        saved();
      });
      connection.connect();
      return () => connection.disconnect();
    } catch {
      return undefined;
    }
  }, [applyDepositStatusResult, pendingDepositOrderCode, saved, user?.id]);

  useEffect(() => {
    if (pendingDepositOrderCode === null) return undefined;
    let active = true;
    let attempts = 0;
    let timeoutId: number;

    const pollDepositStatus = async () => {
      try {
        const status = await checkBuyerDepositStatusApi(pendingDepositOrderCode);
        if (!active) return;
        if (applyDepositStatusResult(status)) {
          return;
        }
      } catch {
        // Keep polling until max attempts
      }

      attempts += 1;
      if (attempts >= 24) {
        setPendingDepositOrderCode(null);
        toast.error(t('finance.topUp.pendingTimeout'));
        return;
      }
      timeoutId = window.setTimeout(() => void pollDepositStatus(), 5000);
    };

    timeoutId = window.setTimeout(() => void pollDepositStatus(), 5000);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [applyDepositStatusResult, pendingDepositOrderCode, t, toast]);

  async function handleDeposit(): Promise<void> {
    const amount = Number(topUpAmount);
    if (!Number.isFinite(amount) || amount < 10000) {
      toast.error(t('finance.topUp.minAmountErr'));
      return;
    }
    setSubmittingTopUp(true);
    try {
      const res = await depositBuyerWalletApi({ amount, provider: selectedMethod });
      if (res.orderCode) setPendingDepositOrderCode(res.orderCode);
      if (res.qrCode || (res.bin && res.accountNumber) || res.checkoutUrl) {
        setPayosDeposit({
          orderCode: res.orderCode ?? 0,
          payment: {
            orderId: String(res.orderCode ?? ''),
            paymentId: res.transactionId ?? String(res.orderCode ?? ''),
            checkoutUrl: res.checkoutUrl ?? '',
            qrCode: res.qrCode,
            amount: res.amount ?? amount,
            accountNumber: res.accountNumber,
            accountName: res.accountName,
            bin: res.bin,
            description: res.description ?? (res.orderCode ? `Nap vi NEXUS ${res.orderCode}` : ''),
            orderCode: res.orderCode ?? 0,
          },
        });
        setPayosPopupOpen(true);
      }
      toast.success(t('finance.topUp.requestSent'));
      setTopUpOpen(false);
      setTopUpAmount('');
      saved();
    } catch (error) {
      toast.error(toUserErrorMessage(error, t('finance.topUp.connectErr')));
    } finally {
      setSubmittingTopUp(false);
    }
  }

  const balance = revenue.data?.wallet.availableToWithdraw ?? 0;
  return (
    <div className="space-y-5">
      <PageHeading
        title={t('finance.pageTitle')}
        description={t('finance.pageDesc')}
        actions={
          <>
            <SellerButton secondary onClick={refresh} disabled={revenue.loading}>
              <ReloadOutlined /> {t('finance.refresh')}
            </SellerButton>
            <SellerButton
              secondary
              onClick={() => setTopUpOpen(true)}
              disabled={revenue.loading || !!user.isShopSuspended}
            >
              <PlusOutlined /> {t('finance.topUpBtn')}
            </SellerButton>
            <SellerButton
              onClick={() => setWithdrawOpen(true)}
              disabled={
                revenue.loading ||
                !!revenue.error ||
                !revenue.data ||
                !!user.isShopSuspended ||
                balance < 50000
              }
            >
              <BankOutlined /> {t('finance.requestWithdraw')}
            </SellerButton>
          </>
        }
      />
      {pendingDepositOrderCode !== null && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200"
        >
          <span className="flex items-center gap-2 font-medium tabular-nums">
            <Loader2
              className="size-4 animate-spin text-[var(--color-primary)]"
              aria-hidden="true"
            />
            {t('finance.topUp.checkingStatus', { orderCode: pendingDepositOrderCode })}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {payosDeposit && !payosPopupOpen && (
              <SellerButton onClick={() => setPayosPopupOpen(true)}>
                <QrCode className="size-3.5" aria-hidden="true" />
                {t('finance.topUp.viewQrAgain')}
              </SellerButton>
            )}
            <SellerButton secondary onClick={saved}>
              <ReloadOutlined className="size-3.5" aria-hidden="true" />
              {t('finance.refresh')}
            </SellerButton>
          </div>
        </div>
      )}
      {user.isShopSuspended && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {t('finance.suspendedAlert')}
          {user.suspensionReason
            ? ` ${t('finance.suspendedReason', { reason: user.suspensionReason })}`
            : ''}
        </p>
      )}
      <SellerResourceState loading={revenue.loading} error={revenue.error} retry={revenue.retry}>
        {revenue.data && <SellerFinanceSummary data={revenue.data} />}
      </SellerResourceState>
      {!revenue.loading && revenue.data && balance < 50000 && !user.isShopSuspended && (
        <p className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs leading-6 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
          {t('finance.minWithdrawNotice')}
        </p>
      )}
      <SellerLinkedBankCard onSaved={saved} />
      <SellerFinanceHistory revision={revision} />
      <Panel title={t('finance.processTitle')} subtitle={t('finance.processSubtitle')}>
        <ol className="grid gap-4 text-xs sm:grid-cols-3">
          {[
            t('finance.processSteps.step1'),
            t('finance.processSteps.step2'),
            t('finance.processSteps.step3'),
          ].map((text, index) => (
            <li
              key={text}
              className="flex gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 leading-6 text-[var(--text-secondary)]"
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] font-semibold tabular-nums text-white">
                {index + 1}
              </span>
              {text}
            </li>
          ))}
        </ol>
      </Panel>
      {withdrawOpen && (
        <SellerWithdrawalModal
          balance={balance}
          suspended={!!user.isShopSuspended}
          onClose={() => setWithdrawOpen(false)}
          onSaved={saved}
        />
      )}
      <WalletTopUpModal
        isOpen={topUpOpen}
        onClose={() => {
          if (!submittingTopUp) setTopUpOpen(false);
        }}
        topUpAmount={topUpAmount}
        setTopUpAmount={setTopUpAmount}
        selectedMethod={selectedMethod}
        setSelectedMethod={setSelectedMethod}
        onConfirm={() => void handleDeposit()}
        submitting={submittingTopUp}
      />
      {payosDeposit && payosPopupOpen && (
        <Popup
          isOpen
          onClose={() => setPayosPopupOpen(false)}
          title={
            <span className="flex items-center gap-2">
              <QrCode className="size-5 text-[var(--color-primary)]" aria-hidden="true" />
              {t('finance.topUpBtn')}
            </span>
          }
          size="md"
        >
          <div className="space-y-4">
            <PayosQrModal
              payment={payosDeposit.payment}
              onCopySuccess={(msg) => toast.success(msg)}
            />
            {payosDeposit.payment.checkoutUrl && (
              <div className="flex justify-end">
                <a
                  href={payosDeposit.payment.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-[var(--color-primary)] hover:underline sm:min-h-8"
                >
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  {t('finance.topUp.openPayosLink')}
                </a>
              </div>
            )}
            {payosDeposit.orderCode > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
                <span className="flex items-center gap-2 font-medium tabular-nums">
                  <Loader2
                    className="size-4 animate-spin text-[var(--color-primary)]"
                    aria-hidden="true"
                  />
                  {t('finance.topUp.checkingStatus', { orderCode: payosDeposit.orderCode })}
                </span>
                <SellerButton secondary onClick={saved}>
                  <ReloadOutlined className="size-3.5" aria-hidden="true" />
                  {t('finance.refresh')}
                </SellerButton>
              </div>
            )}
          </div>
        </Popup>
      )}
    </div>
  );
}
