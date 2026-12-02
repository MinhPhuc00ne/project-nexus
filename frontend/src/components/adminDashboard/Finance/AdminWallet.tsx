import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Wallet } from 'lucide-react';
import {
  depositToAdminWallet,
  getAdminWallet,
  getAdminWalletTransactions,
} from '@/features/admin/services/admin';
import type {
  AdminWalletSummary,
  AdminWalletTransaction,
  AdminWalletTransactionType,
  DepositAdminWalletResult,
} from '@/features/admin/types/admin-wallet.types';
import { getIntlLocale } from '../../../i18n/config';
import { toUserErrorMessage, UserFacingError } from '@/lib/apiErrors';
import { formatShortCode, isUuid } from '@/lib/formatters';
import { Input } from '../../ui/input';
import { Select } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { formatMoney } from '../shared/adminData';
import { Button, Panel } from '../shared/AdminUI';
import { TRANSACTION_TYPES } from './transactionPresentation';
import { checkBuyerDepositStatusApi } from '@/features/wallet/services/wallet.service';
import AdminDepositQrDialog from './AdminDepositQrDialog';

const amountFormatter = new Intl.NumberFormat('vi-VN');

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-4">
      <p className="text-xs text-[var(--text-muted)]">{label}</p>
      <p className="mt-2 break-words text-lg font-bold tabular-nums text-[var(--text-primary)]">
        {value}
      </p>
    </div>
  );
}

export default function AdminWallet() {
  const { t, i18n } = useTranslation('admin');
  const formatDate = (value: string) =>
    new Date(value).toLocaleString(getIntlLocale(i18n.language));
  const [summary, setSummary] = useState<AdminWalletSummary | null>(null);
  const [transactions, setTransactions] = useState<AdminWalletTransaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [type, setType] = useState<AdminWalletTransactionType | ''>('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [depositPending, setDepositPending] = useState(false);
  const [depositError, setDepositError] = useState('');
  const [notice, setNotice] = useState('');
  const [payment, setPayment] = useState<DepositAdminWalletResult | null>(null);
  const [completedPayment, setCompletedPayment] = useState<DepositAdminWalletResult | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [statusError, setStatusError] = useState('');
  const depositLock = useRef(false);

  useEffect(() => {
    if (!payment) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function checkStatus() {
      try {
        const result = await checkBuyerDepositStatusApi(payment!.orderCode);
        if (!active) return;
        setStatusError('');
        if (result.status !== 'PENDING') {
          setPayment(null);
          setRefreshKey((current) => current + 1);
          if (result.status === 'SUCCESS') {
            setCompletedPayment(payment);
            setQrOpen(true);
            setNotice(t('finance.wallet.paymentSuccess'));
          } else {
            setQrOpen(false);
            setDepositError(t('finance.wallet.paymentFailed'));
          }
          return;
        }
      } catch {
        if (!active) return;
        setStatusError(t('finance.wallet.paymentStatusError'));
      }
      timer = setTimeout(() => void checkStatus(), 5000);
    }
    void checkStatus();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [payment, t]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void Promise.all([
      getAdminWallet(controller.signal),
      getAdminWalletTransactions({ page, limit: 10, ...(type ? { type } : {}) }, controller.signal),
    ])
      .then(([wallet, history]) => {
        if (controller.signal.aborted) return;
        setSummary(wallet);
        setTransactions(history.items);
        setTotal(history.total);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(toUserErrorMessage(cause, t('finance.wallet.loadErr')));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, refreshKey, type, t]);

  const submitDeposit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (depositLock.current || payment) return;
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value < 10000) {
      setDepositError(t('finance.wallet.invalidAmountErr'));
      return;
    }

    depositLock.current = true;
    setDepositPending(true);
    setDepositError('');
    setNotice('');
    try {
      const result = await depositToAdminWallet({
        amount: value,
        ...(description.trim() ? { description: description.trim() } : {}),
      });
      if (
        !result.success ||
        result.paymentProvider !== 'PAYOS' ||
        !result.qrCode ||
        !result.orderCode
      ) {
        throw new UserFacingError(t('finance.wallet.qrError'));
      }
      setPayment(result);
      setCompletedPayment(null);
      setQrOpen(true);
      setStatusError('');
      setAmount('');
      setDescription('');
      setPage(1);
      setRefreshKey((current) => current + 1);
    } catch (cause) {
      setDepositError(toUserErrorMessage(cause, t('finance.wallet.depositErr')));
    } finally {
      depositLock.current = false;
      setDepositPending(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <div className="space-y-5">
      {(completedPayment || payment) && qrOpen && (
        <AdminDepositQrDialog
          payment={(completedPayment || payment)!}
          successful={!!completedPayment}
          onClose={() => {
            setQrOpen(false);
            setCompletedPayment(null);
          }}
          statusError={statusError}
        />
      )}
      <Panel
        title={t('finance.wallet.title')}
        subtitle={t('finance.wallet.subtitle')}
        icon={<Wallet size={19} aria-hidden="true" />}
        action={
          <Button
            variant="secondary"
            disabled={loading}
            onClick={() => setRefreshKey((current) => current + 1)}
          >
            <RefreshCw size={14} aria-hidden="true" /> {t('finance.wallet.refresh')}
          </Button>
        }
      >
        {error && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
          >
            <p>{error}</p>
            <Button variant="secondary" onClick={() => setRefreshKey((current) => current + 1)}>
              {t('finance.wallet.retry')}
            </Button>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label={t('finance.wallet.balanceLabel')}
            value={summary ? formatMoney(summary.balance) : '—'}
          />
          <Metric
            label={t('finance.wallet.lockedLabel')}
            value={summary ? formatMoney(summary.lockedBalance) : '—'}
          />
          <Metric
            label={t('finance.wallet.feeCollectedLabel')}
            value={summary ? formatMoney(summary.totalPlatformFeeCollected) : '—'}
          />
          <Metric
            label={t('finance.wallet.totalDepositedLabel')}
            value={summary ? formatMoney(summary.totalDeposited) : '—'}
          />
        </div>
        {summary && (
          <p className="mt-3 text-xs tabular-nums text-[var(--text-muted)]">
            {t('finance.wallet.summaryFooter', {
              count: summary.totalTransactions,
              date: formatDate(summary.updatedAt),
            })}
          </p>
        )}
      </Panel>

      <Panel
        title={t('finance.wallet.depositTitle')}
        subtitle={t('finance.wallet.depositSubtitle')}
      >
        <form
          onSubmit={submitDeposit}
          className="grid gap-3 md:grid-cols-[1fr_2fr_auto] md:items-end"
        >
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            {t('finance.wallet.amountLabel')}
            <Input
              required
              type="text"
              inputMode="numeric"
              value={amount ? amountFormatter.format(BigInt(amount)) : ''}
              disabled={depositPending}
              onChange={(event) => {
                const digits = event.target.value.replace(/\./g, '');
                if (/^\d*$/.test(digits)) setAmount(digits);
              }}
              className="mt-1 tabular-nums"
              placeholder={t('finance.wallet.amountPlaceholder')}
            />
          </label>
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            {t('finance.wallet.noteLabel')}
            <Input
              type="text"
              maxLength={500}
              value={description}
              disabled={depositPending}
              onChange={(event) => setDescription(event.target.value)}
              className="mt-1"
              placeholder={t('finance.wallet.notePlaceholder')}
            />
          </label>
          <Button type="submit" disabled={depositPending || !!payment}>
            {depositPending ? t('finance.wallet.depositing') : t('finance.wallet.depositSubmit')}
          </Button>
        </form>
        {payment && (
          <Button type="button" onClick={() => setQrOpen(true)} className="mt-3">
            {t('finance.wallet.continuePayment')}
          </Button>
        )}
        {depositError && (
          <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">
            {depositError}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">
            {notice}
          </p>
        )}
      </Panel>

      <Panel
        title={t('finance.wallet.historyTitle')}
        subtitle={t('finance.wallet.historySubtitle')}
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <label className="text-xs text-[var(--text-muted)]">
            {t('finance.wallet.typeFilterLabel')}
            <Select
              value={type}
              onChange={(event) => {
                setType(event.target.value as AdminWalletTransactionType | '');
                setPage(1);
              }}
              containerClassName="mt-1 w-auto min-w-48"
              className="text-xs"
            >
              <option value="">{t('finance.wallet.allTypes')}</option>
              {TRANSACTION_TYPES.map((value) => (
                <option key={value} value={value}>
                  {t(`finance.types.${value}`)}
                </option>
              ))}
            </Select>
          </label>
          <span className="text-xs tabular-nums text-[var(--text-muted)]">
            {t('finance.wallet.totalCount', { count: total })}
          </span>
        </div>
        {loading ? (
          <p role="status" className="py-8 text-center text-sm text-[var(--text-muted)]">
            {t('finance.wallet.loadingHistory')}
          </p>
        ) : transactions.length ? (
          <Table className="min-w-[720px] text-left text-xs">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {[
                  t('finance.wallet.cols.time'),
                  t('finance.wallet.cols.type'),
                  t('finance.wallet.cols.description'),
                  t('finance.wallet.cols.reference'),
                  t('finance.wallet.cols.amount'),
                  t('finance.wallet.cols.status'),
                ].map((heading) => (
                  <TableHead
                    key={heading}
                    className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]"
                  >
                    {heading}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow key={transaction.id} className="align-top">
                  <TableCell className="whitespace-nowrap p-3 tabular-nums">
                    {formatDate(transaction.createdAt)}
                  </TableCell>
                  <TableCell className="p-3">{t(`finance.types.${transaction.type}`)}</TableCell>
                  <TableCell className="max-w-64 break-words p-3">
                    {transaction.description || '—'}
                  </TableCell>
                  <TableCell className="max-w-48 break-all p-3 tabular-nums">
                    {transaction.referenceId
                      ? isUuid(transaction.referenceId)
                        ? formatShortCode(transaction.referenceId, 'REF')
                        : transaction.referenceId
                      : '—'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap p-3 font-semibold tabular-nums">
                    {transaction.type === 'DEPOSIT' || transaction.type === 'PLATFORM_FEE'
                      ? '+'
                      : '−'}
                    {formatMoney(transaction.amount)}
                  </TableCell>
                  <TableCell className="p-3">
                    {t(`finance.statuses.${transaction.status}`)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="py-8 text-center text-sm text-[var(--text-muted)]">
            {error ? t('finance.wallet.historyLoadErr') : t('finance.wallet.emptyHistory')}
          </p>
        )}
        <div className="mt-4 flex items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
          <span>{t('finance.wallet.pageLabel', { page, totalPages })}</span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={page <= 1 || loading}
              onClick={() => setPage(page - 1)}
            >
              {t('finance.wallet.prev')}
            </Button>
            <Button
              variant="secondary"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(page + 1)}
            >
              {t('finance.wallet.next')}
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
