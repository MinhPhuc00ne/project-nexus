import * as React from 'react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'destructive';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  icon?: React.ReactNode;
  closeLabel?: string;
}

function isPromiseLike(value: unknown): value is Promise<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'then' in value &&
    typeof (value as Promise<unknown>).then === 'function'
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = 'default',
  loading = false,
  onConfirm,
  icon,
  closeLabel,
}: ConfirmDialogProps) {
  const { t } = useTranslation('common');
  const [internalPending, setInternalPending] = useState(false);
  const pendingRef = useRef(false);

  const isBusy = Boolean(loading || internalPending);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isBusy) {
      return;
    }
    onOpenChange(nextOpen);
  };

  const handleConfirm = async () => {
    if (isBusy || pendingRef.current) {
      return;
    }

    pendingRef.current = true;
    let result: void | Promise<void>;
    try {
      result = onConfirm();
      if (isPromiseLike(result)) {
        setInternalPending(true);
        await result;
      }
    } catch {
      // Callers handle and surface errors inside onConfirm; prevent unhandled rejections from void handleConfirm().
    } finally {
      pendingRef.current = false;
      setInternalPending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      size="sm"
      closeOnEsc={!isBusy}
      closeOnOverlay={!isBusy}
      showCloseButton={!isBusy}
      closeLabel={closeLabel ?? t('actions.close')}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <div className="px-6 py-4">
        <div className={icon ? 'flex items-start gap-3' : undefined}>
          {icon}
          <DialogDescription className="leading-6 [overflow-wrap:anywhere]">
            {description}
          </DialogDescription>
        </div>
      </div>
      <DialogFooter>
        <div className="flex w-full gap-3">
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={() => handleOpenChange(false)}
            className="flex-1"
          >
            {cancelLabel ?? t('actions.cancel')}
          </Button>
          <Button
            variant={variant === 'destructive' ? 'destructive' : 'default'}
            loading={isBusy}
            onClick={() => {
              void handleConfirm();
            }}
            className="flex-1"
          >
            {confirmLabel ?? t('actions.confirm')}
          </Button>
        </div>
      </DialogFooter>
    </Dialog>
  );
}

export default ConfirmDialog;
