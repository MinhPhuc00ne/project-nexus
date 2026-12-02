import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RotateCcw } from 'lucide-react';
import { listAdminReturns } from '@/features/admin/services/admin-returns';
import {
  returnStatusLabels,
  type AdminReturnRequest,
  type ReturnStatus,
} from '@/features/admin/types/admin-return.types';
import { Select } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Badge, Button, EmptyState, Panel } from '../shared/AdminUI';
import { date, message } from './orderPresentation';
import { formatShortCode } from '../../../lib/formatters';
import ReturnDetail from './ReturnDetail';

export default function ReturnManagement() {
  const { t } = useTranslation('admin');
  const [params, setParams] = useSearchParams();
  const selectedOrder = params.get('return');
  const [status, setStatus] = useState<ReturnStatus | ''>('');
  const [rows, setRows] = useState<AdminReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const currentPage = Math.min(page, pages);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    listAdminReturns(status, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setRows([]);
          setError(message(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [status, revision]);

  const selectOrder = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('return', id);
    else next.delete('return');
    setParams(next, { replace: !id });
  };

  return (
    <div className="space-y-4">
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          {notice}
        </p>
      )}
      <Panel
        title={t('orders.returns.title')}
        subtitle={t('orders.returns.subtitle')}
        icon={<RotateCcw size={19} />}
        action={
          <Button
            variant="secondary"
            disabled={loading}
            onClick={() => setRevision((value) => value + 1)}
          >
            {t('orders.returns.refresh')}
          </Button>
        }
      >
        <Select
          aria-label={t('orders.returns.statusAria')}
          value={status}
          containerClassName="mb-4 w-auto min-w-44 max-w-full"
          className="text-xs"
          onChange={(event) => {
            setStatus(event.target.value as ReturnStatus | '');
            setPage(1);
          }}
        >
          <option value="">{t('orders.returns.allStatuses')}</option>
          {(Object.keys(returnStatusLabels) as ReturnStatus[]).map((value) => (
            <option key={value} value={value}>
              {t(`orders.returns.statuses.${value}`, {
                defaultValue: returnStatusLabels[value],
              })}
            </option>
          ))}
        </Select>
        {loading ? (
          <p role="status" className="py-12 text-center text-sm text-[var(--text-muted)]">
            {t('orders.returns.loading')}
          </p>
        ) : error ? (
          <div role="alert" className="space-y-3 text-sm text-rose-700 dark:text-rose-300">
            <p>{error}</p>
            <Button variant="secondary" onClick={() => setRevision((value) => value + 1)}>
              {t('orders.returns.retry')}
            </Button>
          </div>
        ) : !rows.length ? (
          <EmptyState text={t('orders.returns.empty')} />
        ) : (
          <>
            <Table className="min-w-[740px] text-left text-xs">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {[
                    t('orders.returns.cols.order'),
                    t('orders.returns.cols.reason'),
                    t('orders.returns.cols.waybill'),
                    t('orders.returns.cols.status'),
                    t('orders.returns.cols.actions'),
                  ].map((label) => (
                    <TableHead
                      key={label}
                      className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]"
                    >
                      {label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice((currentPage - 1) * 10, currentPage * 10).map((row) => (
                  <TableRow key={row.id} className="align-top">
                    <TableCell className="p-3 tabular-nums">
                      <p className="max-w-52 break-all font-semibold text-[var(--text-primary)]">
                        {formatShortCode(row.orderId, 'ORD')}
                      </p>
                      <p className="mt-2 text-[var(--text-muted)]">{date(row.createdAt)}</p>
                    </TableCell>
                    <TableCell className="max-w-72 p-3">
                      <p className="line-clamp-3 whitespace-pre-wrap break-words">{row.reason}</p>
                    </TableCell>
                    <TableCell className="p-3 tabular-nums">
                      <p className="break-all">
                        {row.returnWaybillCode || t('orders.returns.noReturnWaybill')}
                      </p>
                      {row.receivedAt && (
                        <p className="mt-2 text-[var(--text-muted)]">
                          {t('orders.returns.receivedAt', { date: date(row.receivedAt) })}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="p-3">
                      <Badge
                        tone={
                          row.status === 'REJECTED'
                            ? 'red'
                            : row.status === 'COMPLETED'
                              ? 'green'
                              : 'amber'
                        }
                      >
                        {t(`orders.returns.statuses.${row.status as ReturnStatus}`, {
                          defaultValue:
                            returnStatusLabels[row.status as ReturnStatus] ?? row.status,
                        })}
                      </Badge>
                    </TableCell>
                    <TableCell className="p-3">
                      <Button variant="secondary" onClick={() => selectOrder(row.orderId)}>
                        {t('orders.returns.viewAndProcess')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
              <span>
                {t('orders.returns.pagination', {
                  total: rows.length,
                  page: currentPage,
                  pages,
                })}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  {t('orders.returns.prev')}
                </Button>
                <Button
                  variant="secondary"
                  disabled={currentPage >= pages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  {t('orders.returns.next')}
                </Button>
              </div>
            </div>
          </>
        )}
      </Panel>
      {selectedOrder && (
        <ReturnDetail
          key={selectedOrder}
          orderId={selectedOrder}
          onClose={() => selectOrder(null)}
          onUpdated={() => {
            setNotice(t('orders.returns.updatedNotice'));
            setRevision((value) => value + 1);
          }}
        />
      )}
    </div>
  );
}
