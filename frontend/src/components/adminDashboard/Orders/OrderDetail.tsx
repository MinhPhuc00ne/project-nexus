import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../shared/AdminUI';
import { DetailFields } from '../shared/CommerceUI';
import { getAdminOrderById } from '@/features/admin/services/admin';
import {
  SIMULATED_GHN_STATUSES,
  simulateAdminOrderShipping,
  type SimulatedGhnStatus,
  type SimulatedShippingKind,
} from '@/features/admin/services/adminShipping';
import type { AdminOrderDetail } from '@/features/admin/types/admin-order.types';
import { money, date, message, OrderBadge } from './orderPresentation';
import { formatShortCode } from '../../../lib/formatters';

export default function OrderDetail({ id }: { id: string }) {
  const { t } = useTranslation('admin');
  const [detail, setDetail] = useState<AdminOrderDetail | null>(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [simStatus, setSimStatus] = useState<SimulatedGhnStatus>('delivering');
  const [simKind, setSimKind] = useState<SimulatedShippingKind>('FORWARD');
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState('');
  const [simSuccess, setSimSuccess] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setDetail(null);
    setError('');
    getAdminOrderById(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setDetail(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(message(cause));
      });
    return () => controller.abort();
  }, [id, refresh]);
  if (error)
    return (
      <div role="alert" className="space-y-3 text-sm text-rose-700 dark:text-rose-300">
        <p>{error}</p>
        <Button variant="secondary" onClick={() => setRefresh((value) => value + 1)}>
          {t('orders.detail.retry')}
        </Button>
      </div>
    );
  if (!detail)
    return (
      <p role="status" className="text-sm text-[var(--text-muted)]">
        {t('orders.detail.loading')}
      </p>
    );
  const address = detail.shippingAddressSnapshot;
  const canSimulateShipping = Boolean(detail.shipment || detail.afterSales?.kind === 'RETURN');

  const handleSimulateShipping = async () => {
    setSimulating(true);
    setSimError('');
    setSimSuccess('');
    try {
      const result = await simulateAdminOrderShipping(detail.id, {
        status: simStatus,
        kind: simKind,
      });
      setSimSuccess(
        t('orders.detail.simulateShipping.success', {
          status: result.carrierStatus ?? simStatus,
          defaultValue: `Simulated status: ${result.carrierStatus ?? simStatus}`,
        }),
      );
      setRefresh((value) => value + 1);
    } catch (cause: unknown) {
      setSimError(message(cause));
    } finally {
      setSimulating(false);
    }
  };
  return (
    <div className="space-y-5">
      <DetailFields
        fields={[
          [t('orders.detail.fields.id'), formatShortCode(detail.id, 'ORD')],
          [t('orders.detail.fields.status'), <OrderBadge status={detail.status} />],
          [t('orders.detail.fields.buyer'), `${detail.buyer.fullName}\n${detail.buyer.email}`],
          [t('orders.detail.fields.seller'), `${detail.seller.fullName}\n${detail.seller.email}`],
          [t('orders.detail.fields.createdAt'), date(detail.createdAt)],
          [t('orders.detail.fields.updatedAt'), date(detail.updatedAt)],
          [t('orders.detail.fields.subtotal'), money(detail.subtotal)],
          [t('orders.detail.fields.shippingFee'), money(detail.shippingFee)],
          [t('orders.detail.fields.total'), money(detail.totalAmount)],
          [
            t('orders.detail.fields.shipping'),
            detail.shipment
              ? t(`orders.shipmentStatuses.${detail.shipment.status}`, {
                  defaultValue: detail.shipment.status,
                })
              : t('orders.detail.noWaybill'),
          ],
          [t('orders.detail.fields.waybill'), detail.shipment?.waybillCode],
          [
            t('orders.detail.fields.recipient'),
            address ? [address.recipientName, address.phone].filter(Boolean).join(' · ') : null,
          ],
          [
            t('orders.detail.fields.address'),
            address?.formattedAddress ||
              (address
                ? [address.street, address.ward, address.district, address.city]
                    .filter(Boolean)
                    .join(', ')
                : null),
          ],
          [t('orders.detail.fields.cancelledBy'), detail.cancellationActor],
        ]}
      />
      {canSimulateShipping && (
        <section className="space-y-2 rounded-lg border border-[var(--border-default)] p-3 text-sm">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {t('orders.detail.simulateShipping.title', {
              defaultValue: 'Simulate Shipping Status',
            })}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {detail.afterSales?.kind === 'RETURN' && (
              <select
                aria-label={t('orders.detail.simulateShipping.kindLabel', {
                  defaultValue: 'Shipment kind',
                })}
                value={simKind}
                onChange={(event) => setSimKind(event.target.value as SimulatedShippingKind)}
                disabled={simulating}
                className="min-h-10 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                <option value="FORWARD">
                  {t('orders.detail.simulateShipping.forward', { defaultValue: 'Forward' })}
                </option>
                <option value="RETURN">
                  {t('orders.detail.simulateShipping.return', { defaultValue: 'Return' })}
                </option>
              </select>
            )}
            <select
              aria-label={t('orders.detail.simulateShipping.statusLabel', {
                defaultValue: 'Carrier status',
              })}
              value={simStatus}
              onChange={(event) => setSimStatus(event.target.value as SimulatedGhnStatus)}
              disabled={simulating}
              className="min-h-10 flex-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            >
              {SIMULATED_GHN_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="secondary"
              disabled={simulating}
              onClick={() => void handleSimulateShipping()}
            >
              {simulating
                ? t('orders.detail.simulateShipping.submitting', {
                    defaultValue: 'Simulating...',
                  })
                : t('orders.detail.simulateShipping.submit', {
                    defaultValue: 'Simulate',
                  })}
            </Button>
          </div>
          {simError && (
            <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">
              {simError}
            </p>
          )}
          {simSuccess && (
            <p role="status" className="text-xs text-emerald-700 dark:text-emerald-300">
              {simSuccess}
            </p>
          )}
        </section>
      )}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          {t('orders.detail.productsTitle')}
        </h3>
        {detail.items.map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-[var(--border-default)] p-3 text-sm"
          >
            <p className="font-medium text-[var(--text-primary)]">
              {item.titleSnapshot ?? item.product?.title ?? t('orders.detail.defaultItem')}
            </p>
            <p className="mt-1 tabular-nums text-[var(--text-muted)]">
              {item.quantity} × {money(item.unitPrice)} = {money(item.totalPrice)}
            </p>
          </div>
        ))}
      </section>
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          {t('orders.detail.paymentsTitle')}
        </h3>
        {detail.payments.length ? (
          detail.payments.map((payment) => (
            <div
              key={payment.id}
              className="rounded-lg border border-[var(--border-default)] p-3 text-sm"
            >
              <p className="tabular-nums text-[var(--text-primary)]">
                {payment.provider} · {money(payment.amount)} ·{' '}
                {t(`orders.paymentStatuses.${payment.status}`, {
                  defaultValue: payment.status,
                })}
              </p>
              <p className="mt-1 break-all text-xs tabular-nums text-[var(--text-muted)]">
                {formatShortCode(payment.id, 'PAY')} · {date(payment.createdAt)}
              </p>
            </div>
          ))
        ) : (
          <p className="text-sm text-[var(--text-muted)]">{t('orders.detail.noPayments')}</p>
        )}
      </section>
      {detail.escrowRecord && (
        <DetailFields
          fields={[
            [t('orders.detail.fields.escrowStatus'), detail.escrowRecord.status],
            [t('orders.detail.fields.escrowTotal'), money(detail.escrowRecord.totalAmount)],
            [t('orders.detail.fields.platformFee'), money(detail.escrowRecord.platformFee)],
            [t('orders.detail.fields.sellerPayout'), money(detail.escrowRecord.sellerPayout)],
          ]}
        />
      )}
      {detail.afterSales && (
        <DetailFields
          fields={[
            [
              t('orders.detail.fields.afterSales'),
              `${detail.afterSales.kind} · ${detail.afterSales.status}`,
            ],
            [t('orders.detail.fields.reason'), detail.afterSales.reason],
            [t('orders.detail.fields.decisionReason'), detail.afterSales.decisionReason],
          ]}
        />
      )}
      {detail.dispute && (
        <DetailFields
          fields={[
            [
              t('orders.detail.fields.dispute'),
              `${formatShortCode(detail.dispute.id, 'DSP')} · ${detail.dispute.status}`,
            ],
          ]}
        />
      )}
      {!!detail.refunds.length && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {t('orders.detail.refundsTitle')}
          </h3>
          {detail.refunds.map((refund) => (
            <div
              key={refund.id}
              className="rounded-lg border border-[var(--border-default)] p-3 text-sm"
            >
              <p className="tabular-nums text-[var(--text-primary)]">
                {money(refund.amount)} · {refund.destination} · {refund.status}
              </p>
              {refund.externalReference && (
                <p className="break-all text-xs tabular-nums text-[var(--text-muted)]">
                  {refund.externalReference}
                </p>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
