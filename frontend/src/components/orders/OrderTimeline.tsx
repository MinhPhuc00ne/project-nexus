import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, CheckCircle, Package } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { getIntlLocale } from '../../i18n/config';

interface TimelineStep {
  label: string;
  time?: string;
  done: boolean;
  active: boolean;
}

interface OrderTimelineProps {
  status: string;
  createdAt: string;
  updatedAt?: string;
  isCod?: boolean;
}

export const OrderTimeline: React.FC<OrderTimelineProps> = ({
  status,
  createdAt,
  updatedAt,
  isCod = false,
}) => {
  const { t, i18n } = useTranslation('commerce');
  const locale = getIntlLocale(i18n.language);
  const isDeliveredOrDone = ['DELIVERED', 'CONFIRMED', 'COMPLETED'].includes(status);
  const isAllPreparingOrLater = [
    'PREPARING',
    'SHIPPING',
    'DELIVERED',
    'CONFIRMED',
    'COMPLETED',
  ].includes(status);

  const steps: TimelineStep[] = [
    {
      label: t('orders.timeline.orderPlaced'),
      time: new Date(createdAt).toLocaleString(locale, {
        dateStyle: 'short',
        timeStyle: 'short',
      }),
      done: true,
      active: status === 'PENDING_PAYMENT' && !isCod,
    },
    {
      label: isCod ? t('orders.timeline.codPayment') : t('orders.timeline.paid'),
      time: isCod
        ? isDeliveredOrDone
          ? t('orders.timeline.codCollected')
          : t('orders.timeline.codCollectOnDelivery')
        : status !== 'PENDING_PAYMENT' && status !== 'CANCELLED'
          ? updatedAt
            ? new Date(updatedAt).toLocaleString(locale, {
                dateStyle: 'short',
                timeStyle: 'short',
              })
            : t('orders.timeline.completedStep')
          : undefined,
      done: isCod
        ? isDeliveredOrDone
        : ['PAID', 'PREPARING', 'SHIPPING', 'DELIVERED', 'CONFIRMED', 'COMPLETED'].includes(status),
      active: !isCod && status === 'PAID',
    },
    {
      label: t('orders.timeline.preparing'),
      done: isAllPreparingOrLater,
      active: status === 'PREPARING',
    },
    {
      label: t('orders.timeline.shipping'),
      done: ['SHIPPING', 'DELIVERED', 'CONFIRMED', 'COMPLETED'].includes(status),
      active: status === 'SHIPPING',
    },
    {
      label: ['CONFIRMED', 'COMPLETED'].includes(status)
        ? t('orders.timeline.completed')
        : t('orders.timeline.delivered'),
      done: isDeliveredOrDone,
      active: isDeliveredOrDone,
    },
  ];

  if (status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-[var(--color-danger)]/40 bg-red-500/12 p-5 text-red-800 shadow-sm dark:text-red-300">
        <Clock className="size-5 shrink-0 text-[var(--color-danger)]" aria-hidden="true" />
        <div>
          <h4 className="text-sm font-bold">{t('orders.timeline.cancelledTitle')}</h4>
          <p className="mt-0.5 text-xs opacity-90 tabular-nums">
            {t('orders.timeline.cancelledDesc', {
              date: new Date(updatedAt || createdAt).toLocaleString(locale),
            })}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="mb-6 flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Package size={16} className="text-[var(--color-primary)]" aria-hidden="true" />
          <span>{t('orders.timeline.statusTitle')}</span>
        </h3>
        <div className="relative">
          <div
            className="absolute left-6 right-6 top-4 hidden h-0.5 bg-[var(--border-default)] sm:block"
            aria-hidden="true"
          />
          <ol className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {steps.map((st, i) => (
              <li
                key={i}
                className="relative z-10 flex items-center gap-3 sm:flex-col sm:gap-2 sm:text-center"
              >
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums transition ${
                    st.done
                      ? 'bg-[var(--color-primary)] text-white shadow-sm ring-4 ring-[var(--color-primary)]/15'
                      : st.active
                        ? 'bg-[var(--color-warning)] text-white shadow-sm ring-4 ring-[var(--color-warning)]/15'
                        : 'border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {st.done ? <CheckCircle size={14} aria-hidden="true" /> : i + 1}
                </div>
                <div>
                  <p
                    className={`text-xs font-bold ${
                      st.active
                        ? 'text-[var(--color-warning)]'
                        : st.done
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {st.label}
                  </p>
                  {st.time && (
                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)] tabular-nums">
                      {st.time}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </CardContent>
    </Card>
  );
};

export default OrderTimeline;
