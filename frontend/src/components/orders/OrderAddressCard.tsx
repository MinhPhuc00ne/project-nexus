import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, User, Phone, ShieldCheck } from 'lucide-react';
import { Badge, Card, CardContent } from '@/components/ui';
import type { BuyerOrder } from '@/features/orders/services/orders';

interface OrderAddressCardProps {
  address: NonNullable<BuyerOrder['shippingAddress']>;
}

export const OrderAddressCard: React.FC<OrderAddressCardProps> = ({ address }) => {
  const { t } = useTranslation('commerce');
  const formattedAddress = [address.street, address.ward, address.district, address.city]
    .filter(Boolean)
    .join(', ');

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <MapPin size={16} className="text-[var(--color-primary)]" aria-hidden="true" />
            <span>{t('orders.addressCard.title')}</span>
          </h3>
          <Badge variant="secondary" size="sm">
            {t('orders.addressCard.snapshotBadge')}
          </Badge>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
            <User size={14} className="shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            <span>{address.recipientName || t('orders.addressCard.noName')}</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Phone size={14} className="shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            <span className="tabular-nums">{address.phone || t('orders.addressCard.noPhone')}</span>
          </div>
          <div className="flex items-start gap-2 pt-1 text-[var(--text-secondary)]">
            <MapPin
              size={14}
              className="mt-0.5 shrink-0 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <span className="leading-relaxed">
              {formattedAddress || t('orders.addressCard.noAddress')}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2.5 text-[11px] text-[var(--text-secondary)]">
          <ShieldCheck
            size={16}
            className="mt-0.5 shrink-0 text-[var(--color-success)]"
            aria-hidden="true"
          />
          <span className="leading-relaxed">{t('orders.addressCard.escrowNote')}</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default OrderAddressCard;
