import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { formatShortCode } from '../../i18n/formatters';
import type { SellerWaybill } from '@/features/orders/types/order.types';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import { financeDate, financeMoney } from './financeFormat';

export default function SellerWaybillSheet({
  bill,
  onBarcodeLoad,
  onBarcodeError,
}: {
  bill: SellerWaybill;
  onBarcodeLoad?: () => void;
  onBarcodeError?: () => void;
}): ReactElement {
  const { t } = useTranslation('seller');
  const barcode = (() => {
    try {
      return ['https:', 'http:'].includes(new URL(bill.barcodeUrl).protocol) ? bill.barcodeUrl : '';
    } catch {
      return '';
    }
  })();
  return (
    <article className="mx-auto max-w-[190mm] space-y-5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 text-xs text-[var(--text-primary)] print:rounded-none print:border-slate-300 print:bg-white print:p-2 print:text-black">
      <header className="flex flex-wrap justify-between gap-3 border-b border-[var(--border-default)] pb-4 print:border-slate-300">
        <div>
          <strong className="text-xl text-[var(--color-primary)] print:text-black">NEXUS</strong>
          <p className="mt-1">{t('orders.waybill.sheetSubtitle', { carrier: bill.carrier })}</p>
        </div>
        <div className="text-right tabular-nums">
          <p>{t('orders.waybill.orderDate', { date: financeDate(bill.orderDate) })}</p>
          <p className="mt-1 break-all">
            {t('orders.waybill.orderRef', {
              id: formatShortCode(bill.orderId, 'ORD').replace(/^#/, ''),
            })}
          </p>
        </div>
      </header>
      <section className="break-inside-avoid border-b border-[var(--border-default)] pb-4 text-center print:border-slate-300">
        <strong className="block break-all text-lg tabular-nums">{bill.waybillCode}</strong>
        {barcode && (
          <SafeImage
            className="mx-auto mt-2 h-20 max-w-full rounded bg-white object-contain p-1"
            src={barcode}
            fallbackSrc={DEFAULT_IMAGE_FALLBACK}
            alt={t('orders.waybill.barcodeAlt', { code: bill.waybillCode })}
            onLoad={onBarcodeLoad}
            onError={onBarcodeError}
          />
        )}
      </section>
      <section className="grid break-inside-avoid gap-5 sm:grid-cols-2 print:grid-cols-2">
        <div>
          <h3 className="mb-2 font-bold">{t('orders.waybill.sender')}</h3>
          <p className="font-semibold">{bill.sender.storeName}</p>
          <p className="my-1 tabular-nums">{bill.sender.phone}</p>
          <p className="break-words leading-6">{bill.sender.address}</p>
        </div>
        <div>
          <h3 className="mb-2 font-bold">{t('orders.waybill.recipient')}</h3>
          <p className="font-semibold">{bill.recipient.name}</p>
          <p className="my-1 tabular-nums">{bill.recipient.phone}</p>
          <p className="break-words leading-6">
            {[
              bill.recipient.address,
              bill.recipient.ward,
              bill.recipient.district,
              bill.recipient.city,
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
        </div>
      </section>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-y border-[var(--border-default)] print:border-slate-300">
              <th className="py-2 pr-3">{t('orders.waybill.colProduct')}</th>
              <th className="py-2 text-center">{t('orders.waybill.colQty')}</th>
              <th className="py-2 text-right">{t('orders.waybill.colTotal')}</th>
            </tr>
          </thead>
          <tbody>
            {bill.items.map((item, index) => (
              <tr
                className="break-inside-avoid border-b border-[var(--border-default)] print:border-slate-200"
                key={index}
              >
                <td className="py-3 pr-3">{item.name}</td>
                <td className="py-3 text-center tabular-nums">{item.quantity}</td>
                <td className="py-3 text-right tabular-nums">{financeMoney(item.totalPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="ml-auto grid max-w-xs grid-cols-2 gap-2 tabular-nums">
        <dt>{t('orders.waybill.totalOrderValue')}</dt>
        <dd className="m-0 text-right">{financeMoney(bill.totalAmount)}</dd>
        <dt>{t('orders.waybill.shippingFee')}</dt>
        <dd className="m-0 text-right">{financeMoney(bill.shippingFee)}</dd>
        <dt className="font-bold">{t('orders.waybill.codAmount')}</dt>
        <dd className="m-0 text-right font-bold">{financeMoney(bill.codAmount)}</dd>
      </dl>
      <p className="break-words border-t border-[var(--border-default)] pt-4 leading-6 print:border-slate-300">
        <strong>{t('orders.waybill.noteLabel')}</strong>
        {bill.note || '—'}
      </p>
      <div className="grid grid-cols-2 gap-4 border-t border-[var(--border-default)] pt-3 text-center print:border-slate-300">
        <div className="min-h-16">{t('orders.waybill.senderSign')}</div>
        <div className="min-h-16">{t('orders.waybill.carrierSign')}</div>
      </div>
    </article>
  );
}
