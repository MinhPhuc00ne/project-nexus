import React, { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Dialog, DialogFooter, DialogHeader, DialogTitle, type DialogSize } from './ui/dialog';

export type PopupSize = DialogSize;

export interface PopupProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  descriptionId?: string;
  closeLabel?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: PopupSize;
  closeOnOverlay?: boolean;
  closeOnEsc?: boolean;
  showCloseButton?: boolean;
  className?: string;
}

const Popup: React.FC<PopupProps> = ({
  isOpen,
  onClose,
  title,
  descriptionId,
  closeLabel,
  children,
  footer,
  size = 'md',
  closeOnOverlay = true,
  closeOnEsc = true,
  showCloseButton = true,
  className,
}) => {
  const { t } = useTranslation('common');
  const hasTitle = title !== undefined && title !== null && title !== '';

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
      size={size}
      closeOnOverlay={closeOnOverlay}
      closeOnEsc={closeOnEsc}
      showCloseButton={showCloseButton}
      closeLabel={closeLabel ?? t('popup.close')}
      aria-describedby={descriptionId}
      className={className}
    >
      {hasTitle && (
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
      )}
      <div
        className={cn(
          'flex-1 overflow-y-auto px-6 py-4 leading-[1.55]',
          !hasTitle && showCloseButton && 'pt-12',
        )}
      >
        {children}
      </div>
      {footer && <DialogFooter>{footer}</DialogFooter>}
    </Dialog>
  );
};

export default Popup;
