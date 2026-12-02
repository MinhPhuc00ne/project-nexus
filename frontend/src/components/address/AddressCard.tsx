import { MapPin, Edit2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, CardContent } from '@/components/ui';
import type { UserAddress } from '@/features/account/services/address';

interface AddressCardProps {
  addr: UserAddress;
  onEdit: (addr: UserAddress) => void;
  onSetDefault: (id: string) => void;
  onDelete: (id: string) => void;
  deletingId: string | null;
  settingDefaultId?: string | null;
}

export default function AddressCard({
  addr,
  onEdit,
  onSetDefault,
  onDelete,
  deletingId,
  settingDefaultId = null,
}: AddressCardProps) {
  const { t } = useTranslation(['common', 'commerce']);
  const isSettingDefault = settingDefaultId === addr.id;
  const isDeleting = deletingId === addr.id;

  return (
    <Card
      className={
        addr.isDefault
          ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/30 transition'
          : 'transition hover:border-[var(--border-strong)]'
      }
    >
      <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-bold text-[var(--text-primary)]">
              {addr.recipientName}
            </span>
            <span className="text-[var(--border-strong)]" aria-hidden="true">
              •
            </span>
            <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
              {addr.phone}
            </span>
            {addr.isDefault && (
              <Badge variant="primary" size="md">
                <MapPin size={11} aria-hidden="true" />
                {t('common:address.defaultBadge')}
              </Badge>
            )}
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {addr.street}
            {addr.ward ? `, ${addr.ward}` : ''}
            {addr.district ? `, ${addr.district}` : ''}
            {addr.city ? `, ${addr.city}` : ''}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEdit(addr)}
            aria-label={`${t('common:address.edit')} ${addr.recipientName}`}
          >
            <Edit2 size={13} aria-hidden="true" />
            <span>{t('common:address.edit')}</span>
          </Button>

          {!addr.isDefault && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={isSettingDefault}
                disabled={isSettingDefault || isDeleting}
                onClick={() => onSetDefault(addr.id)}
              >
                {isSettingDefault
                  ? t('commerce:addressExtra.settingDefault')
                  : t('common:address.setDefault')}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => onDelete(addr.id)}
                disabled={isDeleting || isSettingDefault}
                aria-label={`${t('common:address.deleteTitle')} ${addr.recipientName}`}
                title={t('common:address.deleteTitle')}
                className="text-[var(--text-muted)] hover:border-[var(--color-danger)]/50 hover:bg-red-500/10 hover:text-[var(--color-danger)]"
              >
                <Trash2 size={15} aria-hidden="true" />
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
