import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ConfirmDialog from '../common/ConfirmDialog';

type LogoutConfirmDialogProps = {
  open: boolean;
  accountName?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

/** One logout confirmation for buyer, seller, admin, and staff. */
export default function LogoutConfirmDialog({
  open,
  accountName,
  onCancel,
  onConfirm,
}: LogoutConfirmDialogProps) {
  const { t } = useTranslation('common');

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onCancel();
        }
      }}
      title={t('logoutDialog.title')}
      description={
        accountName
          ? t('logoutDialog.descriptionWithAccount', { accountName })
          : t('logoutDialog.descriptionDefault')
      }
      cancelLabel={t('logoutDialog.stay')}
      confirmLabel={t('logoutDialog.confirm')}
      closeLabel={t('logoutDialog.closeAria')}
      variant="destructive"
      icon={
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-red-500/12 text-[var(--color-danger)]">
          <LogOut size={21} aria-hidden="true" />
        </span>
      }
      onConfirm={onConfirm}
    />
  );
}
