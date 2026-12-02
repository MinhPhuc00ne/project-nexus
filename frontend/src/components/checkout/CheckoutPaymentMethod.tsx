import React from 'react';
import { useTranslation } from 'react-i18next';
import { QrCode, Truck, ShieldCheck, Banknote } from 'lucide-react';
import { Badge, Card, CardContent } from '@/components/ui';
import type { CheckoutPaymentMethodType } from '@/features/orders/services/orders';

interface CheckoutPaymentMethodProps {
  paymentMethod: CheckoutPaymentMethodType;
  onSelectPaymentMethod: (m: CheckoutPaymentMethodType) => void;
  onShowNotice?: (msg: string) => void;
}

export const CheckoutPaymentMethod: React.FC<CheckoutPaymentMethodProps> = ({
  paymentMethod,
  onSelectPaymentMethod,
}) => {
  const { t } = useTranslation('commerce');
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5">
          <h2 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
            {t('checkout.paymentMethod')}
          </h2>
          <div
            role="radiogroup"
            aria-label={t('checkout.paymentMethod')}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={paymentMethod === 'PAYOS'}
              onClick={() => onSelectPaymentMethod('PAYOS')}
              className={`min-h-11 cursor-pointer rounded-xl border p-3.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                paymentMethod === 'PAYOS'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 ring-1 ring-[var(--color-primary)]/30 shadow-xs'
                  : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <QrCode size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {t('checkout.payosOptionTitle')}
                  </span>
                </div>
                <Badge variant="primary" size="sm">
                  PayOS VietQR
                </Badge>
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {t('checkout.payosOptionDesc')}
              </p>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={paymentMethod === 'COD'}
              onClick={() => onSelectPaymentMethod('COD')}
              className={`min-h-11 cursor-pointer rounded-xl border p-3.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                paymentMethod === 'COD'
                  ? 'border-[var(--color-success)] bg-emerald-500/10 ring-1 ring-[var(--color-success)]/30 shadow-xs'
                  : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Banknote
                    size={18}
                    className={
                      paymentMethod === 'COD'
                        ? 'text-[var(--color-success)]'
                        : 'text-[var(--text-secondary)]'
                    }
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {t('checkout.codOptionTitle')}
                  </span>
                </div>
                <Badge variant={paymentMethod === 'COD' ? 'success' : 'secondary'} size="sm">
                  {t('checkout.codOptionBadge')}
                </Badge>
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {t('checkout.codOptionDesc')}
              </p>
            </button>
          </div>
        </CardContent>
      </Card>

      {paymentMethod === 'COD' ? (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--color-success)]/35 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-300">
          <Truck
            size={20}
            className="mt-0.5 shrink-0 text-[var(--color-success)]"
            aria-hidden="true"
          />
          <div>
            <h4 className="mb-0.5 font-bold">{t('checkout.codBannerTitle')}</h4>
            <p className="text-[11px] leading-relaxed opacity-90">{t('checkout.codBannerDesc')}</p>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-4 text-xs text-[var(--text-primary)]">
          <ShieldCheck
            size={20}
            className="mt-0.5 shrink-0 text-[var(--color-primary)]"
            aria-hidden="true"
          />
          <div>
            <h4 className="mb-0.5 font-bold">{t('checkout.escrowBannerTitle')}</h4>
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {t('checkout.escrowBannerDesc')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CheckoutPaymentMethod;
