import { useCallback, type ReactElement } from 'react';
import { RefreshCw as ReloadOutlined } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import {
  getSellerOrderDetail,
  isVerifiedGhnShipment,
} from '@/features/orders/services/sellerOrders';
import useProductResource from '../productDetail/useProductResource';
import { useSellerSession } from './SellerSession';
import { Badge, Panel, SellerButton } from './SellerUI';
import SellerResourceState from './SellerResourceState';
import SellerOrderActions from './SellerOrderActions';
import { getSellerOrderLabel } from './orderPresentation';
import { financeDate, financeMoney } from './financeFormat';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import { formatShortCode } from '@/lib/formatters';

export default function SellerLiveOrderDetail({ id }: { id: string }): ReactElement {
  const { t } = useTranslation('seller');
  const user = useSellerSession();
  const { token } = useAuth();
  const loader = useCallback(() => getSellerOrderDetail(id, user.id), [id, user.id, token]);
  const resource = useProductResource(loader);
  const order = resource.data;
  return (
    <SellerResourceState loading={resource.loading} error={resource.error} retry={resource.retry}>
      {order && (
        <div className="space-y-5">
          <Panel
            title={t('orders.orderNumber', {
              id: formatShortCode(order.id, 'ORD').replace(/^#/, ''),
            })}
            action={
              <SellerButton secondary onClick={resource.retry}>
                <ReloadOutlined />
                {t('orders.refresh')}
              </SellerButton>
            }
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge
                  tone={
                    order.status === 'CANCELLED' || order.status === 'REFUNDED'
                      ? 'gray'
                      : order.status === 'PAID' || order.status === 'PREPARING'
                        ? 'amber'
                        : order.status === 'DELIVERED' || order.status === 'CONFIRMED'
                          ? 'green'
                          : 'blue'
                  }
                >
                  {getSellerOrderLabel(order.status)}
                </Badge>
                <p className="mt-3 text-xs tabular-nums text-[var(--text-muted)]">
                  {financeDate(order.createdAt)}
                </p>
              </div>
              <SellerOrderActions
                id={order.id}
                status={order.status}
                hasShipment={Boolean(order.shipment?.waybillCode)}
                onChanged={resource.retry}
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead className="border-y border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">
                  <tr>
                    {[
                      t('orders.itemCols.product'),
                      t('orders.itemCols.quantity'),
                      t('orders.itemCols.unitPrice'),
                      t('orders.itemCols.total'),
                    ].map((label) => (
                      <th className="p-3" key={label}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-b border-[var(--border-default)]">
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          {item.thumbnail && (
                            <SafeImage
                              className="size-12 shrink-0 rounded bg-[var(--bg-elevated)] object-contain"
                              src={item.thumbnail}
                              fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                              alt={item.title}
                            />
                          )}
                          <span className="text-[var(--text-primary)]">{item.title}</span>
                        </div>
                      </td>
                      <td className="p-3 tabular-nums text-[var(--text-primary)]">
                        {item.quantity}
                      </td>
                      <td className="p-3 tabular-nums text-[var(--text-primary)]">
                        {financeMoney(item.unitPrice)}
                      </td>
                      <td className="p-3 tabular-nums text-[var(--text-primary)]">
                        {financeMoney(item.totalPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="ml-auto mt-5 grid max-w-sm grid-cols-2 gap-3 text-sm tabular-nums">
              {[
                [t('orders.subtotal'), order.subtotal],
                [t('orders.shippingFee'), order.shippingFee],
                [t('orders.totalAmount'), order.totalAmount],
              ].map(([label, amount]) => (
                <div className="col-span-2 flex justify-between gap-3" key={label}>
                  <dt className="text-[var(--text-secondary)]">{label}</dt>
                  <dd className="m-0 font-semibold text-[var(--color-primary)]">
                    {financeMoney(Number(amount))}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title={t('orders.shippingInfoTitle')}>
              <div className="space-y-2 text-sm leading-7 text-[var(--text-secondary)]">
                <p>
                  {t('orders.recipient')}:{' '}
                  {order.shippingAddress?.recipientName || order.buyer.fullName}
                </p>
                <p className="tabular-nums">
                  {t('orders.phone')}:{' '}
                  {order.shippingAddress?.phone ||
                    order.buyer.phoneNumber ||
                    t('orders.notProvided')}
                </p>
                <p>
                  {t('orders.address')}:{' '}
                  {[
                    order.shippingAddress?.street,
                    order.shippingAddress?.ward,
                    order.shippingAddress?.district,
                    order.shippingAddress?.city,
                  ]
                    .filter(Boolean)
                    .join(', ') || t('orders.notProvided')}
                </p>
              </div>
            </Panel>
            <Panel title={t('orders.waybillPanelTitle')}>
              {order.shipment ? (
                <div className="space-y-3 text-sm text-[var(--text-secondary)]">
                  <p className="break-all tabular-nums">
                    {t('orders.waybillCode')}{' '}
                    <strong className="text-[var(--text-primary)]">
                      {order.shipment.waybillCode || '—'}
                    </strong>
                  </p>
                  <p>{t('orders.systemStatus', { status: order.shipment.status })}</p>
                  {isVerifiedGhnShipment(order.shipment) ? (
                    <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                      {t('orders.ghnVerified')}
                    </p>
                  ) : (
                    <p
                      role="alert"
                      className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
                    >
                      {t('orders.ghnUnverified')}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">{t('orders.noWaybill')}</p>
              )}
            </Panel>
          </div>
          {order.escrow && (
            <Panel title={t('orders.escrowTitle')}>
              <dl className="grid gap-3 text-xs tabular-nums sm:grid-cols-3">
                {[
                  [t('orders.escrowStatus'), order.escrow.status],
                  [t('orders.platformFee'), financeMoney(order.escrow.platformFee)],
                  [t('orders.sellerPayout'), financeMoney(order.escrow.sellerPayout)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="mb-2 text-[var(--text-muted)]">{label}</dt>
                    <dd className="m-0 font-semibold text-[var(--text-primary)]">{value}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          )}
        </div>
      )}
    </SellerResourceState>
  );
}
