import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OrderStatus } from '@nexus/contracts';
import { getAdminShopOrders } from '@/features/admin/services/adminCommerce';
import type { AdminShopOrderPage } from '@/features/admin/types/admin.types';
import { getIntlLocale } from '../../../i18n/config';
import { formatCurrency, formatShortCode } from '../../../i18n/formatters';
import { toUserErrorMessage } from '../../../lib/apiErrors';
import SafeImage from '../../common/SafeImage';
import { Select } from '../../ui/select';
import { Badge, Button } from '../shared/AdminUI';

const orderStatuses = Object.values(OrderStatus);

function formatStatus(value: string): string {
  return value.toLowerCase().replace(/_/g, ' ');
}

function formatAddress(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  return Object.values(value)
    .filter((part): part is string => typeof part === 'string' && Boolean(part.trim()))
    .join(', ');
}

export default function ShopOrdersPanel({ shopId }: { shopId: string }) {
  const { t, i18n } = useTranslation('admin');
  const locale = getIntlLocale(i18n.language);
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<AdminShopOrderPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void getAdminShopOrders(
      shopId,
      { page, limit: 5, ...(status ? { status } : {}) },
      controller.signal,
    )
      .then((response) => {
        if (!controller.signal.aborted) setResult(response);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(toUserErrorMessage(cause, t('stores.orders.loadErr')));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, revision, shopId, status, t]);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            {t('stores.orders.title')}
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{t('stores.orders.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label={t('stores.orders.statusAria')}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as OrderStatus | '');
              setPage(1);
            }}
            containerClassName="w-auto min-w-40"
            className="text-xs"
          >
            <option value="">{t('stores.orders.allStatuses')}</option>
            {orderStatuses.map((value) => (
              <option key={value} value={value}>
                {formatStatus(value)}
              </option>
            ))}
          </Select>
          <Button
            variant="secondary"
            disabled={loading}
            onClick={() => setRevision((current) => current + 1)}
          >
            {t('stores.orders.refresh')}
          </Button>
        </div>
      </div>

      {loading ? (
        <p role="status" className="py-6 text-center text-sm text-[var(--text-muted)]">
          {t('stores.orders.loading')}
        </p>
      ) : error ? (
        <div
          role="alert"
          className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <p>{error}</p>
          <Button
            variant="secondary"
            className="mt-2"
            onClick={() => setRevision((current) => current + 1)}
          >
            {t('stores.orders.retry')}
          </Button>
        </div>
      ) : !result?.items.length ? (
        <p className="rounded-lg border border-dashed border-[var(--border-default)] px-4 py-8 text-center text-sm text-[var(--text-muted)]">
          {t('stores.orders.empty')}
        </p>
      ) : (
        <>
          <ul className="space-y-3">
            {result.items.map((order) => (
              <li
                key={order.id}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-all text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                      {formatShortCode(order.id, 'ORD')}
                    </p>
                    <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                      {order.buyer?.fullName || t('stores.orders.defaultBuyer')}
                    </p>
                    <p className="text-xs tabular-nums text-[var(--text-muted)]">
                      {order.buyer?.email || t('stores.orders.noEmail')} ·{' '}
                      {new Date(order.createdAt).toLocaleString(locale)}
                    </p>
                  </div>
                  <Badge tone={order.status === OrderStatus.CANCELLED ? 'red' : 'blue'}>
                    {formatStatus(order.status)}
                  </Badge>
                </div>

                <ul className="mt-3 space-y-2 border-t border-[var(--border-default)] pt-3">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 text-xs">
                      {item.thumbnail ? (
                        <SafeImage
                          src={item.thumbnail}
                          alt=""
                          className="size-10 rounded object-cover"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="size-10 rounded bg-[var(--bg-elevated)]"
                        />
                      )}
                      <span className="min-w-0 flex-1 break-words text-[var(--text-primary)]">
                        {item.title || t('stores.orders.defaultItem')} ×{' '}
                        <span className="tabular-nums">{item.quantity}</span>
                      </span>
                      <span className="shrink-0 font-medium tabular-nums text-[var(--text-primary)]">
                        {formatCurrency(item.totalPrice)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-[var(--border-default)] pt-3 text-xs">
                  <span className="tabular-nums text-[var(--text-muted)]">
                    {order.shipment?.waybillCode
                      ? t('stores.orders.waybill', { code: order.shipment.waybillCode })
                      : formatAddress(order.shippingAddress) ||
                        t('stores.orders.itemsCount', { count: order.itemsCount })}
                  </span>
                  <span className="font-bold tabular-nums text-[var(--text-primary)]">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
            <span>
              {t('stores.orders.pagination', {
                total: result.total,
                page: result.page,
                totalPages: Math.max(1, result.totalPages),
              })}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={result.page <= 1}
                onClick={() => setPage(result.page - 1)}
              >
                {t('stores.orders.prev')}
              </Button>
              <Button
                variant="secondary"
                disabled={result.page >= result.totalPages}
                onClick={() => setPage(result.page + 1)}
              >
                {t('stores.orders.next')}
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
