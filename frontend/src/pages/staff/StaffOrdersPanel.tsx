import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, RefreshCw, Search } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui';
import {
  getStaffAfterSales,
  getStaffAdminOrderDetail,
  getStaffOrders,
  getStaffOrderTracking,
  processStaffReturn,
  type StaffAfterSalesRequest,
  type StaffAfterSalesStatus,
  type StaffOrderSupportDetail,
  type StaffOrderTracking,
  type StaffAdminOrderListItem,
  type StaffReturnAction,
} from '@/features/staff/services/staff';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import { toUserErrorMessage } from '../../lib/apiErrors';
import StaffOrderDetailDialog from './StaffOrderDetailDialog';
import {
  filterStaffAfterSalesPage,
  getAfterSalesPageCount,
  type StaffAfterSalesKindFilter,
} from './afterSales.helpers';

const PAGE_SIZE = 20;
const AFTER_SALES_STATUSES: StaffAfterSalesStatus[] = [
  'REQUESTED',
  'APPROVING',
  'APPROVED',
  'RECEIVED',
  'COMPLETED',
  'REJECTED',
];

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString(locale) : '—';
}

function amount(value: number | string | null | undefined, language: string): string {
  if (value === null || value === undefined) return '—';
  const parsed = Number(value);
  return Number.isFinite(parsed) ? formatCurrency(parsed, language) : '—';
}

export default function StaffOrdersPanel() {
  const { t, i18n } = useTranslation('staff');
  const [searchParams] = useSearchParams();
  const locale = getIntlLocale(i18n.language);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<StaffAfterSalesStatus | ''>('');
  const [kind, setKind] = useState<StaffAfterSalesKindFilter>('ALL');
  const [search, setSearch] = useState('');
  const [requests, setRequests] = useState<StaffAfterSalesRequest[]>([]);
  const [requestsTotal, setRequestsTotal] = useState(0);
  const [requestsLimit, setRequestsLimit] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [orderIdInput, setOrderIdInput] = useState('');
  const [orderMatches, setOrderMatches] = useState<StaffAdminOrderListItem[]>([]);
  const [orderSearchLoading, setOrderSearchLoading] = useState(false);
  const [orderSearchError, setOrderSearchError] = useState('');
  const [orderSearchPage, setOrderSearchPage] = useState(1);
  const [orderSearchTotal, setOrderSearchTotal] = useState(0);
  const [orderSearchPages, setOrderSearchPages] = useState(1);
  const handledNotificationOrderRef = useRef<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [order, setOrder] = useState<StaffOrderSupportDetail | null>(null);
  const [tracking, setTracking] = useState<StaffOrderTracking | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [trackingError, setTrackingError] = useState('');
  const [syncingTracking, setSyncingTracking] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [returnWaybill, setReturnWaybill] = useState('');
  const [restock, setRestock] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const loadRequestsPage = async (): Promise<void> => {
      try {
        const result = await getStaffAfterSales(
          { page, limit: PAGE_SIZE, ...(status ? { status } : {}) },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setRequests(result.items);
        setRequestsTotal(result.total);
        setRequestsLimit(result.limit || PAGE_SIZE);
        const lastPage = Math.max(1, Math.ceil(result.total / (result.limit || PAGE_SIZE)));
        if (page > lastPage) setPage(lastPage);
      } catch (cause: unknown) {
        if (!controller.signal.aborted) {
          setRequests([]);
          setRequestsTotal(0);
          setError(toUserErrorMessage(cause, t('ordersSupport.loadError')));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void loadRequestsPage();
    return () => controller.abort();
  }, [page, status, revision, t]);

  const filteredRequests = useMemo(
    () => filterStaffAfterSalesPage(requests, kind, search, locale),
    [requests, kind, search, locale],
  );

  const loadOrder = useCallback(
    async (orderId: string, sync = false): Promise<void> => {
      const normalizedId = orderId.trim();
      if (!normalizedId) return;
      setSelectedOrderId(normalizedId);
      setOrderIdInput(normalizedId);
      setDetailLoading(true);
      setDetailError('');
      setTrackingError('');
      setActionError('');
      setOrder(null);
      setTracking(null);
      if (sync) setSyncingTracking(true);
      try {
        const [orderResult, trackingResult] = await Promise.all([
          getStaffAdminOrderDetail(normalizedId),
          getStaffOrderTracking(normalizedId, sync).catch((cause: unknown) => {
            setTrackingError(toUserErrorMessage(cause, t('ordersSupport.trackingError')));
            return null;
          }),
        ]);
        setOrder(orderResult);
        setTracking(trackingResult);
        setReturnReason(orderResult.afterSales?.decisionReason ?? '');
        setReturnWaybill(orderResult.afterSales?.returnWaybillCode ?? '');
        setRestock(Boolean(orderResult.afterSales?.restockedAt));
      } catch (cause: unknown) {
        setDetailError(toUserErrorMessage(cause, t('ordersSupport.detailError')));
      } finally {
        setDetailLoading(false);
        setSyncingTracking(false);
      }
    },
    [t],
  );

  function submitLookup(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const lookupTerm = orderIdInput.trim();
    if (!lookupTerm) return;
    setOrderSearchLoading(true);
    setOrderSearchError('');
    setOrderSearchPage(1);
    void getStaffOrders({ search: lookupTerm, page: 1, limit: PAGE_SIZE })
      .then((result) => {
        setOrderMatches(result.items);
        setOrderSearchTotal(result.total);
        setOrderSearchPages(result.totalPages);
        if (result.items.length === 1) void loadOrder(result.items[0].id);
      })
      .catch((cause: unknown) => {
        setOrderMatches([]);
        setOrderSearchTotal(0);
        setOrderSearchPages(1);
        setOrderSearchError(toUserErrorMessage(cause, t('ordersSupport.loadError')));
      })
      .finally(() => setOrderSearchLoading(false));
  }

  useEffect(() => {
    const orderId = searchParams.get('orderId');
    if (!orderId || handledNotificationOrderRef.current === orderId) return;
    handledNotificationOrderRef.current = orderId;
    setOrderIdInput(orderId);
    void loadOrder(orderId);
  }, [loadOrder, searchParams]);

  function changeOrderSearchPage(nextPage: number): void {
    const lookupTerm = orderIdInput.trim();
    if (!lookupTerm || nextPage < 1 || nextPage > orderSearchPages) return;
    setOrderSearchPage(nextPage);
    setOrderSearchLoading(true);
    setOrderSearchError('');
    void getStaffOrders({ search: lookupTerm, page: nextPage, limit: PAGE_SIZE })
      .then((result) => {
        setOrderMatches(result.items);
        setOrderSearchTotal(result.total);
        setOrderSearchPages(result.totalPages);
      })
      .catch((cause: unknown) => {
        setOrderSearchError(toUserErrorMessage(cause, t('ordersSupport.loadError')));
      })
      .finally(() => setOrderSearchLoading(false));
  }

  async function runReturnAction(action: StaffReturnAction): Promise<void> {
    if (!order || processing) return;
    setProcessing(true);
    setActionError('');
    try {
      await processStaffReturn(order.id, action);
      await loadOrder(order.id);
      setRevision((value) => value + 1);
    } catch (cause: unknown) {
      setActionError(toUserErrorMessage(cause, t('ordersSupport.actionError')));
    } finally {
      setProcessing(false);
    }
  }

  const totalPages = getAfterSalesPageCount(requestsTotal, requestsLimit);

  return (
    <section className="mt-4 space-y-5" aria-label={t('ordersSupport.sectionAria')}>
      <Card className="min-w-0 rounded-2xl p-5 sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
              <PackageSearch size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-lg">
                {t('ordersSupport.lookupTitle')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {t('ordersSupport.lookupDescription')}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={submitLookup} className="flex flex-wrap gap-3">
          <div className="min-w-56 flex-1">
            <label htmlFor="staff-order-lookup-input" className="sr-only">
              {t('ordersSupport.lookupTitle')}
            </label>
            <Input
              id="staff-order-lookup-input"
              value={orderIdInput}
              onChange={(event) => setOrderIdInput(event.target.value)}
              placeholder={t('ordersSupport.orderIdPlaceholder')}
            />
          </div>
          <Button type="submit" disabled={detailLoading || !orderIdInput.trim()}>
            <Search size={15} aria-hidden="true" /> {t('ordersSupport.lookupBtn')}
          </Button>
        </form>

        {orderSearchError && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {orderSearchError}
          </p>
        )}

        {orderSearchLoading ? (
          <div role="status" aria-label={t('ordersSupport.loading')} className="mt-4 space-y-2">
            <Skeleton variant="text" lines={3} />
          </div>
        ) : orderMatches.length > 0 ? (
          <div className="mt-4 space-y-3">
            <Table regionLabel={t('ordersSupport.lookupTitle')}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('ordersSupport.orderIdLabel')}</TableHead>
                  <TableHead>{t('ordersSupport.waybillLabel')}</TableHead>
                  <TableHead>{t('ordersSupport.orderStatus')}</TableHead>
                  <TableHead>{t('ordersSupport.orderTotal')}</TableHead>
                  <TableHead>{t('ordersSupport.createdAt')}</TableHead>
                  <TableHead>{t('ordersSupport.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderMatches.map((match) => (
                  <TableRow key={match.id} className="align-top text-xs">
                    <TableCell className="max-w-52 break-all font-medium tabular-nums">
                      {formatShortCode(match.id, 'ORD')}
                    </TableCell>
                    <TableCell className="max-w-40 break-all tabular-nums">
                      {match.shipment?.waybillCode ?? '—'}
                    </TableCell>
                    <TableCell>
                      {t(`ordersSupport.orderStatuses.${match.status}`, {
                        defaultValue: match.status,
                      })}
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {amount(match.totalAmount, i18n.language)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {formatDate(match.createdAt, locale)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void loadOrder(match.id)}
                      >
                        {t('ordersSupport.openDetails')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {orderSearchPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--text-secondary)]">
                <span className="tabular-nums">
                  {t('ordersSupport.pagination', {
                    page: orderSearchPage,
                    totalPages: orderSearchPages,
                    total: orderSearchTotal,
                  })}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={orderSearchPage <= 1}
                    onClick={() => changeOrderSearchPage(orderSearchPage - 1)}
                  >
                    {t('ordersSupport.previous')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={orderSearchPage >= orderSearchPages}
                    onClick={() => changeOrderSearchPage(orderSearchPage + 1)}
                  >
                    {t('ordersSupport.next')}
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : orderIdInput.trim() ? (
          <p className="mt-4 text-sm text-[var(--text-muted)]">
            {t('ordersSupport.noSearchResults')}
          </p>
        ) : null}

        {detailLoading && (
          <div
            role="status"
            aria-label={t('ordersSupport.detailLoading')}
            className="mt-4 space-y-2"
          >
            <Skeleton variant="rectangular" className="h-16" />
          </div>
        )}
        {detailError && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {detailError}
          </p>
        )}
        {order && !detailLoading && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4">
            <div className="min-w-0">
              <p className="break-all text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {t('ordersSupport.orderIdLabel')}: {formatShortCode(order.id, 'ORD')}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                {t(`ordersSupport.orderStatuses.${order.status}`, { defaultValue: order.status })}
                {' · '}
                {formatDate(order.createdAt, locale)}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={syncingTracking}
              onClick={() => void loadOrder(order.id, true)}
            >
              <RefreshCw
                size={14}
                className={syncingTracking ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              {syncingTracking ? t('ordersSupport.syncing') : t('ordersSupport.syncTracking')}
            </Button>
          </div>
        )}
      </Card>

      <Card className="min-w-0 rounded-2xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-lg">
              {t('ordersSupport.afterSalesTitle')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t('ordersSupport.afterSalesDescription')}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => setRevision((value) => value + 1)}
          >
            <RefreshCw size={14} aria-hidden="true" /> {t('ordersSupport.refresh')}
          </Button>
        </div>

        <div className="mb-4 flex flex-wrap gap-3">
          <div className="min-w-52 flex-1">
            <label htmlFor="staff-after-sales-search" className="sr-only">
              {t('ordersSupport.searchAria')}
            </label>
            <Input
              id="staff-after-sales-search"
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
              placeholder={t('ordersSupport.searchPlaceholder')}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              aria-label={t('ordersSupport.kindAria')}
              value={kind}
              onChange={(event) => {
                setPage(1);
                setKind(event.target.value as typeof kind);
              }}
            >
              <option value="ALL">{t('ordersSupport.allKinds')}</option>
              <option value="CANCEL">{t('ordersSupport.cancelKind')}</option>
              <option value="RETURN">{t('ordersSupport.returnKind')}</option>
            </Select>
          </div>
          <div className="w-full sm:w-48">
            <Select
              aria-label={t('ordersSupport.statusAria')}
              value={status}
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value as StaffAfterSalesStatus | '');
              }}
            >
              <option value="">{t('ordersSupport.allStatuses')}</option>
              {AFTER_SALES_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(`ordersSupport.statuses.${value}`)}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <p className="mb-3 text-xs text-[var(--text-muted)]">{t('ordersSupport.searchScope')}</p>

        {error && (
          <p
            role="alert"
            className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </p>
        )}

        {loading ? (
          <div role="status" aria-label={t('ordersSupport.loading')} className="space-y-2 py-4">
            <Skeleton variant="text" lines={4} />
          </div>
        ) : filteredRequests.length ? (
          <Table regionLabel={t('ordersSupport.afterSalesTitle')}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('ordersSupport.orderIdLabel')}</TableHead>
                <TableHead>{t('ordersSupport.kindLabel')}</TableHead>
                <TableHead>{t('ordersSupport.reasonLabel')}</TableHead>
                <TableHead>{t('ordersSupport.waybillLabel')}</TableHead>
                <TableHead>{t('ordersSupport.statusAria')}</TableHead>
                <TableHead>{t('ordersSupport.updatedAt')}</TableHead>
                <TableHead>{t('ordersSupport.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRequests.map((request) => (
                <TableRow key={request.id} className="align-top text-xs">
                  <TableCell className="max-w-48 break-all font-medium tabular-nums">
                    {formatShortCode(request.orderId, 'ORD')}
                  </TableCell>
                  <TableCell>
                    {t(`ordersSupport.kinds.${request.kind}`, { defaultValue: request.kind })}
                  </TableCell>
                  <TableCell className="max-w-64">
                    <p className="line-clamp-2 whitespace-pre-wrap">{request.reason}</p>
                  </TableCell>
                  <TableCell className="max-w-40 break-all tabular-nums">
                    {request.returnWaybillCode || '—'}
                  </TableCell>
                  <TableCell>
                    {t(`ordersSupport.statuses.${request.status}`, {
                      defaultValue: request.status,
                    })}
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {formatDate(request.updatedAt, locale)}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void loadOrder(request.orderId)}
                    >
                      {t('ordersSupport.openDetails')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            title={
              search || kind !== 'ALL' || status
                ? t('ordersSupport.noSearchResults')
                : t('ordersSupport.empty')
            }
          />
        )}

        {!loading && totalPages > 1 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--text-secondary)]">
            <span className="tabular-nums">
              {t('ordersSupport.pagination', {
                page,
                totalPages,
                total: requestsTotal,
              })}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                {t('ordersSupport.previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                {t('ordersSupport.next')}
              </Button>
            </div>
          </div>
        )}
      </Card>

      <StaffOrderDetailDialog
        isOpen={!!selectedOrderId}
        onClose={() => setSelectedOrderId('')}
        t={t}
        locale={locale}
        language={i18n.language}
        order={order}
        tracking={tracking}
        detailLoading={detailLoading}
        detailError={detailError}
        trackingError={trackingError}
        returnReason={returnReason}
        setReturnReason={setReturnReason}
        returnWaybill={returnWaybill}
        setReturnWaybill={setReturnWaybill}
        restock={restock}
        setRestock={setRestock}
        processing={processing}
        actionError={actionError}
        runReturnAction={runReturnAction}
        formatDate={formatDate}
        amount={amount}
      />
    </section>
  );
}
