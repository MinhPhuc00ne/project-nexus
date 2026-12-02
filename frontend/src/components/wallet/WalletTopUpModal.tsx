import { useLayoutEffect, useRef, useState } from 'react';
import { Building2, WalletCards } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import { formatCurrency } from '../../i18n/formatters';
import type { WalletDepositProvider } from '@/features/wallet/services/wallet.service';

interface WalletTopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  topUpAmount: string;
  setTopUpAmount: (val: string) => void;
  selectedMethod: WalletDepositProvider;
  setSelectedMethod: (val: WalletDepositProvider) => void;
  onConfirm: () => void;
  submitting: boolean;
}

const quickAmounts = [200000, 500000, 1000000, 2000000];
const MAX_AMOUNT_DIGITS = 10;

function extractAmountDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, MAX_AMOUNT_DIGITS);
  return digits.replace(/^0+(?=\d)/, '');
}

function formatAmountWithDots(raw: string): string {
  const digits = extractAmountDigits(raw);
  if (!digits) return '';
  let result = '';
  for (let index = 0; index < digits.length; index += 1) {
    if (index > 0 && (digits.length - index) % 3 === 0) {
      result += '.';
    }
    result += digits[index];
  }
  return result;
}

export default function WalletTopUpModal({
  isOpen,
  onClose,
  topUpAmount,
  setTopUpAmount,
  selectedMethod,
  setSelectedMethod,
  onConfirm,
  submitting,
}: WalletTopUpModalProps) {
  const { t } = useTranslation('common');
  const inputRef = useRef<HTMLInputElement>(null);
  const caretDigitOffsetRef = useRef<number | null>(null);
  const [composingValue, setComposingValue] = useState<string | null>(null);
  const formattedAmount = formatAmountWithDots(topUpAmount);
  const displayValue = composingValue ?? formattedAmount;

  useLayoutEffect(() => {
    const input = inputRef.current;
    const targetDigits = caretDigitOffsetRef.current;
    if (!input || targetDigits === null || composingValue !== null) return;
    caretDigitOffsetRef.current = null;

    let digitsSeen = 0;
    let nextCursor = formattedAmount.length;
    for (let i = 0; i < formattedAmount.length; i += 1) {
      if (digitsSeen >= targetDigits) {
        nextCursor = i;
        break;
      }
      if (formattedAmount[i] >= '0' && formattedAmount[i] <= '9') {
        digitsSeen += 1;
      }
    }
    input.setSelectionRange(nextCursor, nextCursor);
  }, [composingValue, formattedAmount]);

  const topUpMethods = [
    {
      id: 'PAYOS',
      icon: Building2,
      label: t('walletTopUp.payosLabel'),
      desc: t('walletTopUp.payosDesc'),
    },
  ] satisfies Array<{
    id: WalletDepositProvider;
    icon: typeof Building2;
    label: string;
    desc: string;
  }>;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !submitting) onClose();
      }}
      size="md"
      className="max-w-md"
      closeOnEsc={!submitting}
      closeOnOverlay={!submitting}
      showCloseButton={!submitting}
    >
      <DialogHeader>
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/12 text-orange-600 dark:text-orange-400">
            <WalletCards size={19} aria-hidden="true" />
          </span>
          <div>
            <DialogTitle className="text-sm font-bold">{t('walletTopUp.title')}</DialogTitle>
            <DialogDescription className="mt-0.5 text-[11px]">
              {t('walletTopUp.subtitle')}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="space-y-5 overflow-y-auto px-6 py-5">
        <div>
          <label
            htmlFor="wallet-topup-amount"
            className="mb-2 block text-xs font-semibold text-[var(--text-primary)]"
          >
            {t('walletTopUp.amountLabel')}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {quickAmounts.map((amt) => (
              <button
                key={amt}
                type="button"
                aria-pressed={topUpAmount === String(amt)}
                disabled={submitting}
                onClick={() => setTopUpAmount(String(amt))}
                className={`min-h-11 rounded-xl border px-3 py-2.5 text-xs font-bold tabular-nums transition sm:min-h-10 ${
                  topUpAmount === String(amt)
                    ? 'border-orange-500 bg-orange-500/12 text-orange-700 ring-2 ring-orange-500/20 dark:text-orange-300'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-orange-500/50 hover:bg-orange-500/8'
                }`}
              >
                {formatCurrency(amt)}
              </button>
            ))}
          </div>

          <div className="relative mt-3">
            <input
              ref={inputRef}
              id="wallet-topup-amount"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={t('walletTopUp.otherAmountPlaceholder')}
              value={displayValue}
              onCompositionStart={(e) => {
                setComposingValue(e.currentTarget.value);
              }}
              onCompositionEnd={(e) => {
                const raw = e.currentTarget.value;
                setComposingValue(null);
                caretDigitOffsetRef.current = null;
                setTopUpAmount(extractAmountDigits(raw));
              }}
              onChange={(e) => {
                const raw = e.target.value;
                if ((e.nativeEvent as InputEvent | undefined)?.isComposing) {
                  setComposingValue(raw);
                  return;
                }
                const cursor = e.target.selectionStart ?? raw.length;
                if (cursor < raw.length) {
                  const digitsBeforeCursor = raw.slice(0, cursor).replace(/\D/g, '').length;
                  caretDigitOffsetRef.current = Math.min(digitsBeforeCursor, MAX_AMOUNT_DIGITS);
                } else {
                  caretDigitOffsetRef.current = null;
                }
                setTopUpAmount(extractAmountDigits(raw));
              }}
              disabled={submitting}
              className="min-h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-3 text-sm font-semibold text-[var(--text-primary)] tabular-nums outline-none transition placeholder:text-xs placeholder:font-normal placeholder:text-[var(--text-muted)] focus:border-orange-500 focus:bg-[var(--bg-surface)] focus:ring-4 focus:ring-orange-500/15 disabled:opacity-60"
            />
          </div>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
            {t('walletTopUp.methodTitle')}
          </legend>
          {topUpMethods.map((method) => (
            <button
              key={method.id}
              type="button"
              aria-pressed={selectedMethod === method.id}
              onClick={() => setSelectedMethod(method.id)}
              disabled={submitting}
              className={`flex min-h-11 w-full items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                selectedMethod === method.id
                  ? 'border-orange-500 bg-orange-500/12 ring-2 ring-orange-500/20'
                  : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-orange-500/40 hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-orange-600 shadow-sm dark:text-orange-400">
                <method.icon size={18} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-[var(--text-primary)]">
                  {method.label}
                </span>
                <span className="mt-1 block text-[11px] text-[var(--text-secondary)]">
                  {method.desc}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`size-4 rounded-full border-2 ${
                  selectedMethod === method.id
                    ? 'border-orange-500 bg-orange-500 shadow-[inset_0_0_0_3px_var(--bg-surface)]'
                    : 'border-[var(--border-strong)]'
                }`}
              />
            </button>
          ))}
        </fieldset>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
          {t('walletTopUp.cancel')}
        </Button>
        <Button
          type="button"
          onClick={() => {
            if (!submitting) onConfirm();
          }}
          loading={submitting}
          disabled={submitting}
          className="bg-orange-600 text-white hover:bg-orange-700"
        >
          {submitting ? t('walletTopUp.submitting') : t('walletTopUp.confirm')}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
