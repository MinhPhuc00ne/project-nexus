import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Select,
  Textarea,
} from '@/components/ui';
import { formatCurrency, formatShortCode } from '../../i18n/formatters';
import type { BuyerOrder } from '@/features/orders/services/orders';
import type { BuyerDisputeReason } from '../../pages/buyer/BuyerDisputesPage';

export const reasonLabels: Record<BuyerDisputeReason, string> = {
  NOT_RECEIVED: 'Item not received',
  ITEM_DEFECTIVE: 'Defective or damaged item',
  WRONG_ITEM: 'Wrong item received',
  COUNTERFEIT: 'Suspected counterfeit',
  OTHER: 'Other reason',
};

interface CreateDisputeModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: BuyerOrder[];
  selectedOrderId: string;
  setSelectedOrderId: (val: string) => void;
  reason: BuyerDisputeReason;
  setReason: (val: BuyerDisputeReason) => void;
  description: string;
  setDescription: (val: string) => void;
  onSubmit: () => void;
  submitting: boolean;
}

export default function CreateDisputeModal({
  isOpen,
  onClose,
  orders,
  selectedOrderId,
  setSelectedOrderId,
  reason,
  setReason,
  description,
  setDescription,
  onSubmit,
  submitting,
}: CreateDisputeModalProps) {
  const { t } = useTranslation('common');
  const baseId = useId();

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !submitting) {
      onClose();
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={handleOpenChange}
      size="md"
      closeOnEsc={!submitting}
      closeOnOverlay={!submitting}
      showCloseButton={!submitting}
    >
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base">
          <ShieldAlert className="size-4 text-[var(--color-danger)]" aria-hidden="true" />
          <span>{t('disputeModal.title')}</span>
        </DialogTitle>
        <DialogDescription className="text-xs">{t('disputeModal.subtitle')}</DialogDescription>
      </DialogHeader>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!submitting) onSubmit();
        }}
        className="flex flex-col overflow-hidden"
        aria-busy={submitting}
      >
        <div className="space-y-4 overflow-y-auto px-6 py-4">
          <FormField
            label={t('disputeModal.selectOrderLabel')}
            htmlFor={`${baseId}-order`}
            required
          >
            <Select
              id={`${baseId}-order`}
              value={selectedOrderId}
              disabled={submitting}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="text-xs tabular-nums"
            >
              <option value="">{t('disputeModal.selectOrderPlaceholder')}</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  #{o.orderNumber} - {formatCurrency(Number(o.totalAmount))} ({o.status})
                </option>
              ))}
              {selectedOrderId && !orders.some((o) => o.id === selectedOrderId) && (
                <option value={selectedOrderId}>
                  {t('disputeModal.orderFallback', {
                    id: formatShortCode(selectedOrderId, 'ORD').replace(/^#/, ''),
                  })}
                </option>
              )}
            </Select>
          </FormField>

          <FormField label={t('disputeModal.reasonLabel')} htmlFor={`${baseId}-reason`} required>
            <Select
              id={`${baseId}-reason`}
              value={reason}
              disabled={submitting}
              onChange={(e) => setReason(e.target.value as BuyerDisputeReason)}
              className="text-xs"
            >
              {(Object.keys(reasonLabels) as BuyerDisputeReason[]).map((k) => (
                <option key={k} value={k}>
                  {t(`disputeModal.reasons.${k}`)}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label={t('disputeModal.detailsLabel')} htmlFor={`${baseId}-details`} required>
            <Textarea
              id={`${baseId}-details`}
              value={description}
              disabled={submitting}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder={t('disputeModal.detailsPlaceholder')}
              className="text-xs"
            />
          </FormField>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={submitting} onClick={onClose}>
            {t('disputeModal.cancel')}
          </Button>
          <Button type="submit" variant="destructive" loading={submitting} disabled={submitting}>
            {t('disputeModal.submit')}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
