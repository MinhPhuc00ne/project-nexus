import type { Dispatch, SetStateAction } from 'react';
import type { TFunction } from 'i18next';
import {
  Button,
  Checkbox,
  Dialog,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
  Skeleton,
  Textarea,
} from '../../components/ui';
import type {
  StaffOrderSupportDetail,
  StaffOrderTracking,
  StaffReturnAction,
} from '@/features/staff/services/staff';
import { canReceiveStaffReturn } from './afterSales.helpers';
import { formatShortCode } from '@/lib/formatters';

type StaffOrderDetailDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  t: TFunction<'staff'>;
  locale: string;
  language: string;
  order: StaffOrderSupportDetail | null;
  tracking: StaffOrderTracking | null;
  detailLoading: boolean;
  detailError: string;
  trackingError: string;
  returnReason: string;
  setReturnReason: Dispatch<SetStateAction<string>>;
  returnWaybill: string;
  setReturnWaybill: Dispatch<SetStateAction<string>>;
  restock: boolean;
  setRestock: Dispatch<SetStateAction<boolean>>;
  processing: boolean;
  actionError: string;
  runReturnAction: (action: StaffReturnAction) => Promise<void>;
  formatDate: (value: string | null | undefined, locale: string) => string;
  amount: (value: number | string | null | undefined, language: string) => string;
};

export default function StaffOrderDetailDialog({
  isOpen,
  onClose,
  t,
  locale,
  language,
  order,
  tracking,
  detailLoading,
  detailError,
  trackingError,
  returnReason,
  setReturnReason,
  returnWaybill,
  setReturnWaybill,
  restock,
  setRestock,
  processing,
  actionError,
  runReturnAction,
  formatDate,
  amount,
}: StaffOrderDetailDialogProps) {
  const afterSales = order?.afterSales;
  const canReviewReturn = afterSales?.kind === 'RETURN' && afterSales.status === 'REQUESTED';
  const canAttachReturnWaybill = afterSales?.kind === 'RETURN' && afterSales.status === 'APPROVED';
  const canReceiveReturn = afterSales
    ? canReceiveStaffReturn(afterSales.kind, afterSales.status)
    : false;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      size="xl"
      closeLabel={t('header.closeAria')}
    >
      <DialogHeader>
        <DialogTitle>{t('ordersSupport.detailTitle')}</DialogTitle>
      </DialogHeader>

      <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto px-6 py-5">
        {detailLoading && (
          <div role="status" aria-label={t('ordersSupport.detailLoading')} className="space-y-3">
            <Skeleton variant="rectangular" className="h-24" />
            <Skeleton variant="rectangular" className="h-24" />
          </div>
        )}
        {detailError && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {detailError}
          </p>
        )}
        {order && !detailLoading && (
          <div className="space-y-5">
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[
                [t('ordersSupport.orderIdLabel'), formatShortCode(order.id, 'ORD')],
                [
                  t('ordersSupport.orderStatus'),
                  t(`ordersSupport.orderStatuses.${order.status}`, { defaultValue: order.status }),
                ],
                [t('ordersSupport.orderTotal'), amount(order.totalAmount, language)],
                [t('ordersSupport.subtotal'), amount(order.subtotal, language)],
                [t('ordersSupport.shippingFee'), amount(order.shippingFee, language)],
                [t('ordersSupport.createdAt'), formatDate(order.createdAt, locale)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 p-3"
                >
                  <p className="text-xs text-[var(--text-secondary)]">{label}</p>
                  <p className="mt-1 break-words text-sm font-medium tabular-nums text-[var(--text-primary)]">
                    {value}
                  </p>
                </div>
              ))}
            </section>

            <section className="rounded-xl border border-[var(--border-default)] p-4">
              <h3 className="font-semibold text-[var(--text-primary)]">
                {t('ordersSupport.shippingTitle')}
              </h3>
              <div className="mt-3 grid gap-2 text-sm text-[var(--text-secondary)] sm:grid-cols-2">
                <p>
                  {t('ordersSupport.shippingStatus')}:{' '}
                  {tracking?.shipment?.status ?? order.shipment?.status ?? '—'}
                </p>
                <p className="break-all tabular-nums">
                  {t('ordersSupport.waybillLabel')}: {order.shipment?.waybillCode ?? '—'}
                </p>
                {tracking?.carrierStatus && (
                  <p>
                    {t('ordersSupport.carrierStatus')}: {tracking.carrierStatus}
                  </p>
                )}
                {order.shipment?.updatedAt && (
                  <p className="tabular-nums">
                    {t('ordersSupport.updatedAt')}: {formatDate(order.shipment.updatedAt, locale)}
                  </p>
                )}
              </div>
              {trackingError && (
                <p role="alert" className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                  {trackingError}
                </p>
              )}
            </section>

            {order.escrowRecord && (
              <section className="rounded-xl border border-[var(--border-default)] p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">
                  {t('ordersSupport.escrowTitle')}
                </h3>
                <div className="mt-3 grid gap-2 text-sm tabular-nums text-[var(--text-secondary)] sm:grid-cols-2">
                  <p>
                    {t('ordersSupport.escrowStatus')}: {order.escrowRecord.status}
                  </p>
                  <p>
                    {t('ordersSupport.escrowTotal')}:{' '}
                    {amount(order.escrowRecord.totalAmount, language)}
                  </p>
                  <p>
                    {t('ordersSupport.platformFee')}:{' '}
                    {amount(order.escrowRecord.platformFee, language)}
                  </p>
                  <p>
                    {t('ordersSupport.sellerPayout')}:{' '}
                    {amount(order.escrowRecord.sellerPayout, language)}
                  </p>
                </div>
              </section>
            )}
            {!order.escrowRecord && (
              <section className="rounded-xl border border-[var(--border-default)] p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">
                  {t('ordersSupport.escrowTitle')}
                </h3>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  {t('ordersSupport.noEscrow')}
                </p>
              </section>
            )}

            <section className="rounded-xl border border-[var(--border-default)] p-4">
              <h3 className="font-semibold text-[var(--text-primary)]">
                {t('ordersSupport.paymentTitle')}
              </h3>
              {order.payments?.length ? (
                <ul className="mt-3 space-y-2 text-sm">
                  {order.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="rounded-lg bg-[var(--bg-elevated)] p-3 text-[var(--text-primary)]"
                    >
                      <p className="tabular-nums">
                        {payment.provider} · {payment.status} · {amount(payment.amount, language)}
                      </p>
                      {payment.transactionCode && (
                        <p className="mt-1 break-all font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                          {payment.transactionCode}
                        </p>
                      )}
                      <p className="mt-1 text-xs tabular-nums text-[var(--text-muted)]">
                        {formatDate(payment.createdAt, locale)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  {t('ordersSupport.noPayments')}
                </p>
              )}
            </section>

            {afterSales && (
              <section className="rounded-xl border border-[var(--border-default)] p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">
                  {t('ordersSupport.afterSalesTitle')}
                </h3>
                <div className="mt-3 grid gap-2 text-sm text-[var(--text-secondary)] sm:grid-cols-2">
                  <p>
                    {t('ordersSupport.kindLabel')}:{' '}
                    {t(`ordersSupport.kinds.${afterSales.kind}`, { defaultValue: afterSales.kind })}
                  </p>
                  <p>
                    {t('ordersSupport.statusAria')}:{' '}
                    {t(`ordersSupport.statuses.${afterSales.status}`, {
                      defaultValue: afterSales.status,
                    })}
                  </p>
                  <p className="tabular-nums">
                    {t('ordersSupport.createdAt')}: {formatDate(afterSales.createdAt, locale)}
                  </p>
                  <p className="tabular-nums">
                    {t('ordersSupport.updatedAt')}: {formatDate(afterSales.updatedAt, locale)}
                  </p>
                  {afterSales.receivedAt && (
                    <p className="tabular-nums">
                      {t('ordersSupport.receivedAt')}: {formatDate(afterSales.receivedAt, locale)}
                    </p>
                  )}
                  {afterSales.restockedAt && (
                    <p className="tabular-nums">
                      {t('ordersSupport.restockedAt')}: {formatDate(afterSales.restockedAt, locale)}
                    </p>
                  )}
                  {afterSales.decisionReason && (
                    <p className="sm:col-span-2">
                      {t('ordersSupport.decisionReason')}: {afterSales.decisionReason}
                    </p>
                  )}
                  <p className="sm:col-span-2">
                    {t('ordersSupport.reasonLabel')}: {afterSales.reason}
                  </p>
                </div>
                {afterSales.kind === 'CANCEL' && afterSales.status !== 'REJECTED' && (
                  <p className="mt-3 text-xs text-amber-800 dark:text-amber-300">
                    {t('ordersSupport.cancelAdminOnly')}
                  </p>
                )}
                {canReviewReturn && (
                  <div className="mt-4 space-y-3 border-t border-[var(--border-default)] pt-4">
                    <FormField label={t('ordersSupport.reviewReason')}>
                      <Textarea
                        value={returnReason}
                        onChange={(event) => setReturnReason(event.target.value)}
                        rows={3}
                      />
                    </FormField>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        disabled={processing || returnReason.trim().length < 5}
                        onClick={() =>
                          void runReturnAction({
                            type: 'review',
                            decision: 'APPROVE',
                            reason: returnReason.trim(),
                          })
                        }
                      >
                        {t('ordersSupport.approveReturn')}
                      </Button>
                      <Button
                        variant="destructive"
                        disabled={processing || returnReason.trim().length < 5}
                        onClick={() =>
                          void runReturnAction({
                            type: 'review',
                            decision: 'REJECT',
                            reason: returnReason.trim(),
                          })
                        }
                      >
                        {t('ordersSupport.rejectReturn')}
                      </Button>
                    </div>
                  </div>
                )}
                {canAttachReturnWaybill && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-default)] pt-4">
                    <div className="min-w-52 flex-1">
                      <Input
                        value={returnWaybill}
                        onChange={(event) => setReturnWaybill(event.target.value)}
                        placeholder={t('ordersSupport.returnWaybillPlaceholder')}
                      />
                    </div>
                    <Button
                      disabled={processing || !returnWaybill.trim()}
                      onClick={() =>
                        void runReturnAction({ type: 'waybill', waybillCode: returnWaybill.trim() })
                      }
                    >
                      {t('ordersSupport.saveWaybill')}
                    </Button>
                  </div>
                )}
                {canReceiveReturn && (
                  <div className="mt-4 space-y-3 border-t border-[var(--border-default)] pt-4">
                    <Checkbox
                      checked={restock}
                      onChange={(event) => setRestock(event.target.checked)}
                      label={t('ordersSupport.restockLabel')}
                    />
                    <Button
                      disabled={processing}
                      onClick={() =>
                        void runReturnAction({
                          type: 'receive',
                          reason: returnReason.trim() || t('ordersSupport.receiveDefaultReason'),
                          restock,
                        })
                      }
                    >
                      {t('ordersSupport.confirmReceived')}
                    </Button>
                  </div>
                )}
                {actionError && (
                  <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">
                    {actionError}
                  </p>
                )}
              </section>
            )}

            {order.dispute && (
              <section className="rounded-xl border border-[var(--border-default)] p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">
                  {t('ordersSupport.disputeTitle')}
                </h3>
                <p className="mt-2 text-sm text-[var(--text-primary)]">
                  {order.dispute.status} · {order.dispute.reason ?? ''}
                </p>
                {order.dispute.resolutionNotes && (
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {order.dispute.resolutionNotes}
                  </p>
                )}
              </section>
            )}

            {order.refunds.length > 0 && (
              <section className="rounded-xl border border-[var(--border-default)] p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">
                  {t('ordersSupport.refundsTitle')}
                </h3>
                <ul className="mt-2 space-y-2 text-sm">
                  {order.refunds.map((refund) => (
                    <li
                      key={refund.id}
                      className="rounded-lg bg-[var(--bg-elevated)] p-3 tabular-nums text-[var(--text-primary)]"
                    >
                      {amount(refund.amount, language)} · {refund.destination} · {refund.status}
                      {refund.externalReference && (
                        <span className="block break-all font-mono text-xs text-[var(--text-secondary)]">
                          {refund.externalReference}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {order.history && (
              <section className="rounded-xl border border-[var(--border-default)] p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">
                  {t('ordersSupport.historyTitle')}
                </h3>
                {order.history.length ? (
                  <ol className="mt-3 space-y-3">
                    {order.history.map((entry, index) => (
                      <li
                        key={`${entry.source}:${entry.action}:${entry.timestamp}:${index}`}
                        className="border-l-2 border-[var(--color-primary)]/40 pl-3"
                      >
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {entry.label}
                        </p>
                        <p className="mt-0.5 text-xs tabular-nums text-[var(--text-muted)]">
                          {formatDate(entry.timestamp, locale)}
                          {entry.actor?.fullName ? ` · ${entry.actor.fullName}` : ''}
                        </p>
                        {entry.note && (
                          <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                            {entry.note}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-sm text-[var(--text-muted)]">
                    {t('ordersSupport.noHistory')}
                  </p>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
