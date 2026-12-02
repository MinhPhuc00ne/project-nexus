import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Wallet } from 'lucide-react';
import { Input } from '../../ui/input';
import { Select } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Badge, Button, EmptyState, Panel, SearchInput } from '../shared/AdminUI';
import { toUserErrorMessage } from '../../../lib/apiErrors';
import { formatShortCode, isUuid } from '../../../lib/formatters';
import { formatMoney } from '../shared/adminData';
import { getAdminWalletTransactions } from '@/features/admin/services/admin';
import type {
  AdminWalletTransaction,
  AdminWalletTransactionPage,
  AdminWalletTransactionType,
} from '@/features/admin/types/admin-wallet.types';
import { TRANSACTION_TYPES, date } from './transactionPresentation';
import { buildTransactionCsv } from './transactionCsv';
import TransactionDetailDialog from './TransactionDetailDialog';

export default function TransactionHistory() {
  const { t } = useTranslation('admin');
  const [params, setParams] = useSearchParams();
  const orderId = params.get('order') ?? '';
  const [search, setSearch] = useState(orderId);
  const [term, setTerm] = useState(orderId);
  const [type, setType] = useState<AdminWalletTransactionType | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<AdminWalletTransactionPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [detail, setDetail] = useState<AdminWalletTransaction | null>(null);
  const invalidRange = !!from && !!to && from > to;

  useEffect(() => {
    setSearch(orderId);
  }, [orderId]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    if (invalidRange) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAdminWalletTransactions(
      {
        page,
        limit: 10,
        search: term || undefined,
        type: type || undefined,
        startDate: from || undefined,
        endDate: to || undefined,
      },
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, data.totalPages);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setResult(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setResult(null);
          setError(toUserErrorMessage(cause, t('finance.transactions.loadErr')));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, term, type, from, to, invalidRange, refresh, t]);

  function exportCsv() {
    if (!result?.items.length || loading || invalidRange || error) return;
    const url = URL.createObjectURL(
      new Blob([buildTransactionCsv(result.items)], { type: 'text/csv;charset=utf-8' }),
    );
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `nexus-wallet-transactions-page-${result.page}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-5">
      <Panel
        title={t('finance.transactions.title')}
        subtitle={t('finance.transactions.subtitle')}
        icon={<Wallet size={19} aria-hidden="true" />}
        action={
          <Button
            variant="secondary"
            disabled={loading || invalidRange}
            onClick={() => setRefresh((value) => value + 1)}
          >
            {t('finance.transactions.reload')}
          </Button>
        }
      >
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={t('finance.transactions.searchPlaceholder')}
            />
          </div>
          <label className="text-xs text-[var(--text-muted)]">
            {t('finance.transactions.typeLabel')}
            <Select
              containerClassName="mt-1 w-auto min-w-40"
              className="text-xs"
              value={type}
              onChange={(event) => {
                setType(event.target.value as AdminWalletTransactionType | '');
                setPage(1);
              }}
            >
              <option value="">{t('finance.transactions.allTypes')}</option>
              {TRANSACTION_TYPES.map((value) => (
                <option key={value} value={value}>
                  {t(`finance.types.${value}`)}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-xs text-[var(--text-muted)]">
            {t('finance.transactions.fromDate')}
            <Input
              type="date"
              value={from}
              error={invalidRange}
              aria-describedby={invalidRange ? 'transaction-date-error' : undefined}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className="mt-1 w-auto tabular-nums"
            />
          </label>
          <label className="text-xs text-[var(--text-muted)]">
            {t('finance.transactions.toDate')}
            <Input
              type="date"
              value={to}
              error={invalidRange}
              aria-describedby={invalidRange ? 'transaction-date-error' : undefined}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
              className="mt-1 w-auto tabular-nums"
            />
          </label>
          <Button
            variant="secondary"
            disabled={loading || invalidRange || !!error || !result?.items.length}
            onClick={exportCsv}
          >
            {t('finance.transactions.exportCsv')}
          </Button>
          {(from || to || type || search || orderId) && (
            <Button
              variant="secondary"
              onClick={() => {
                setFrom('');
                setTo('');
                setType('');
                setSearch('');
                setTerm('');
                setPage(1);
                const next = new URLSearchParams(params);
                next.delete('order');
                setParams(next, { replace: true });
              }}
            >
              {t('finance.transactions.clearFilters')}
            </Button>
          )}
        </div>
        {invalidRange ? (
          <p
            id="transaction-date-error"
            role="alert"
            className="text-sm text-red-600 dark:text-red-400"
          >
            {t('finance.transactions.invalidRangeErr')}
          </p>
        ) : loading ? (
          <p role="status" className="py-12 text-center text-sm text-[var(--text-muted)]">
            {t('finance.transactions.loading')}
          </p>
        ) : error ? (
          <div role="alert" className="space-y-3 text-sm text-red-600 dark:text-red-400">
            <p>{error}</p>
            <Button variant="secondary" onClick={() => setRefresh((value) => value + 1)}>
              {t('finance.transactions.retry')}
            </Button>
          </div>
        ) : (
          result && (
            <>
              {result.items.length ? (
                <Table className="min-w-[820px] text-left text-xs">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      {[
                        t('finance.transactions.cols.tx'),
                        t('finance.transactions.cols.typeTime'),
                        t('finance.transactions.cols.orderSeller'),
                        t('finance.transactions.cols.amount'),
                        t('finance.transactions.cols.status'),
                        t('finance.transactions.cols.actions'),
                      ].map((title) => (
                        <TableHead
                          key={title}
                          className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]"
                        >
                          {title}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.items.map((row) => (
                      <TableRow key={row.id} className="align-top">
                        <TableCell className="max-w-56 break-all p-3 leading-5 tabular-nums">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {formatShortCode(row.id, 'TX')}
                          </p>
                          <p className="text-[var(--text-muted)]">
                            {row.referenceId
                              ? isUuid(row.referenceId)
                                ? formatShortCode(row.referenceId, 'REF')
                                : row.referenceId
                              : '—'}
                          </p>
                        </TableCell>
                        <TableCell className="p-3 leading-5">
                          <p>{t(`finance.types.${row.type}`, { defaultValue: row.type })}</p>
                          <p className="tabular-nums text-[var(--text-muted)]">
                            {date(row.createdAt)}
                          </p>
                        </TableCell>
                        <TableCell className="max-w-64 break-words p-3 leading-5">
                          {row.orderDetails ? (
                            <>
                              <p className="break-all tabular-nums">
                                {formatShortCode(row.orderDetails.orderId, 'ORD')}
                              </p>
                              <p className="text-[var(--text-secondary)]">
                                {row.orderDetails.shopName || '—'}
                              </p>
                            </>
                          ) : (
                            <p>{row.description || '—'}</p>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap p-3 font-semibold tabular-nums">
                          {formatMoney(row.amount)}
                        </TableCell>
                        <TableCell className="p-3">
                          <Badge
                            tone={
                              row.status === 'SUCCESS'
                                ? 'green'
                                : row.status === 'FAILED'
                                  ? 'red'
                                  : 'amber'
                            }
                          >
                            {t(`finance.statuses.${row.status}`, { defaultValue: row.status })}
                          </Badge>
                        </TableCell>
                        <TableCell className="p-3">
                          <Button variant="secondary" onClick={() => setDetail(row)}>
                            {t('finance.transactions.detailsBtn')}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState text={t('finance.transactions.empty')} />
              )}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
                <span>
                  {t('finance.transactions.pagination', {
                    total: result.total,
                    page: result.page,
                    totalPages: Math.max(1, result.totalPages),
                  })}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => value - 1)}
                  >
                    {t('finance.transactions.prev')}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={page >= result.totalPages}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    {t('finance.transactions.next')}
                  </Button>
                </div>
              </div>
            </>
          )
        )}
      </Panel>
      <TransactionDetailDialog detail={detail} onClose={() => setDetail(null)} />
    </div>
  );
}

export { buildTransactionCsv } from './transactionCsv';
