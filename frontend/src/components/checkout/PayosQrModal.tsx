import React from 'react';
import { useTranslation } from 'react-i18next';
import { QrCode, Copy } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { formatCurrency } from '../../i18n/formatters';
import type { PayosPaymentInfo } from '@/features/orders/services/orders';

interface PayosQrModalProps {
  payment: PayosPaymentInfo;
  onCopySuccess?: (msg: string) => void;
}

export const PayosQrModal: React.FC<PayosQrModalProps> = ({ payment, onCopySuccess }) => {
  const { t } = useTranslation('commerce');
  const copyToClipboard = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    if (onCopySuccess) {
      onCopySuccess(t('checkout.copiedToast', { label }));
    }
  };

  const qrImageUrl =
    payment.qrCode && (payment.qrCode.startsWith('http') || payment.qrCode.startsWith('data:'))
      ? payment.qrCode
      : `https://api.vietqr.io/image/${payment.bin}-${payment.accountNumber}-compact.png?amount=${payment.amount}&addInfo=${encodeURIComponent(
          payment.description || '',
        )}&accountName=${encodeURIComponent(payment.accountName || '')}`;

  return (
    <div className="rounded-2xl border border-[var(--color-primary)]/30 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-6 text-left text-white shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
        <div className="flex items-center gap-2">
          <QrCode className="text-emerald-400" size={22} aria-hidden="true" />
          <span className="text-sm font-bold text-white">{t('checkout.qrModalTitle')}</span>
        </div>
        <Badge
          variant="success"
          size="md"
          className="border border-emerald-400/35 bg-emerald-500/20 text-emerald-200"
        >
          {t('checkout.autoActivateBadge')}
        </Badge>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
        <div className="flex flex-col items-center justify-center rounded-xl bg-white p-3 shadow">
          {payment.qrCode || (payment.bin && payment.accountNumber) ? (
            <SafeImage
              src={qrImageUrl}
              fallbackSrc={DEFAULT_IMAGE_FALLBACK}
              alt="PayOS VietQR"
              aspectRatio="square"
              containerClassName="size-48 rounded-lg bg-white"
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex size-48 flex-col items-center justify-center text-xs text-slate-500">
              <QrCode size={48} className="mb-2 text-slate-400" aria-hidden="true" />
              <span>{t('checkout.scanViaLink')}</span>
            </div>
          )}
          <span className="mt-2 text-[11px] font-semibold text-slate-600">
            {t('checkout.openBankApp')}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          {payment.accountName && (
            <div>
              <span className="block text-[11px] text-slate-300">{t('checkout.beneficiary')}</span>
              <strong className="text-sm text-white">{payment.accountName}</strong>
            </div>
          )}
          {payment.accountNumber && (
            <div>
              <span className="block text-[11px] text-slate-300">
                {t('checkout.accountNumber')}
              </span>
              <div className="flex items-center gap-2">
                <strong className="font-mono text-base tracking-wider text-emerald-300 tabular-nums">
                  {payment.accountNumber}
                </strong>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    copyToClipboard(
                      payment.accountNumber!,
                      t('checkout.accountNumber').replace(/:$/, ''),
                    )
                  }
                  aria-label={t('checkout.copyAccountNumberTitle')}
                  title={t('checkout.copyAccountNumberTitle')}
                  className="text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <Copy size={14} aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
          <div>
            <span className="block text-[11px] text-slate-300">{t('checkout.amountToPay')}</span>
            <strong className="text-base font-extrabold text-amber-300 tabular-nums">
              {formatCurrency(Number(payment.amount))}
            </strong>
          </div>
          {payment.description && (
            <div>
              <span className="block text-[11px] text-slate-300">
                {t('checkout.transferContent')}
              </span>
              <div className="flex items-center gap-2">
                <span className="break-all rounded bg-white/10 px-2 py-1 font-mono text-xs text-slate-100">
                  {payment.description}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    copyToClipboard(
                      payment.description!,
                      t('checkout.transferContent').replace(/:$/, ''),
                    )
                  }
                  aria-label={t('checkout.copyContentTitle')}
                  title={t('checkout.copyContentTitle')}
                  className="shrink-0 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <Copy size={14} aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-center gap-2.5 border-t border-white/15 pt-3 text-xs text-emerald-200">
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
        </span>
        <span>{t('checkout.qrAutoActivateNote')}</span>
      </div>
    </div>
  );
};

export default PayosQrModal;
