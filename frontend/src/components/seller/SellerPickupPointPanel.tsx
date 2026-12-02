import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { MapPin, RefreshCw, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../ToastNotification';
import { toUserErrorMessage } from '../../lib/apiErrors';
import {
  getSellerPickupPoint,
  saveSellerPickupPoint,
  type SellerPickupPoint,
} from '@/features/shipping/services/sellerPickup';
import { Panel, SellerButton } from './SellerUI';

const emptyPoint: SellerPickupPoint = {
  name: '',
  phone: '',
  city: '',
  district: '',
  ward: '',
  street: '',
};

/**
 * Panel component allowing sellers to inspect and configure their synchronized GHN pickup point.
 *
 * @returns Rendered pickup point configuration panel.
 */
export default function SellerPickupPointPanel(): ReactElement {
  const { t } = useTranslation('seller');
  const toast = useToast();
  const [point, setPoint] = useState<SellerPickupPoint>(emptyPoint);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      setPoint((await getSellerPickupPoint()) ?? emptyPoint);
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('shipping.pickup.loadErr')));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const update = (key: keyof SellerPickupPoint, value: string): void =>
    setPoint((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const saved = await saveSellerPickupPoint(point);
      setPoint(saved);
      toast.success(t('shipping.pickup.saveSuccess'));
    } catch (cause) {
      const message = toUserErrorMessage(cause, t('shipping.pickup.saveErr'));
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <Panel title={t('shipping.pickup.title')} subtitle={t('shipping.pickup.subtitle')}>
      {loading ? (
        <p className="text-sm text-[var(--text-muted)]">{t('shipping.pickup.loading')}</p>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/35 dark:text-blue-200">
            <MapPin className="mr-1 inline size-4" />
            {point.status
              ? t('shipping.pickup.syncStatus', { status: point.status })
              : t('shipping.pickup.notSynced')}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {(
              [
                ['name', t('shipping.pickup.name')],
                ['phone', t('shipping.pickup.phone')],
                ['street', t('shipping.pickup.street')],
                ['city', t('shipping.pickup.city')],
                ['district', t('shipping.pickup.district')],
                ['ward', t('shipping.pickup.ward')],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="text-sm font-medium text-[var(--text-secondary)]">
                {label}
                <input
                  required
                  value={point[key] ?? ''}
                  onChange={(event) => update(key, event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] sm:min-h-10"
                />
              </label>
            ))}
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <SellerButton type="button" secondary disabled={saving} onClick={() => void load()}>
              <RefreshCw />
              {t('shipping.pickup.reload')}
            </SellerButton>
            <SellerButton type="submit" disabled={saving}>
              <Save />
              {saving ? t('shipping.pickup.saving') : t('shipping.pickup.save')}
            </SellerButton>
          </div>
        </form>
      )}
    </Panel>
  );
}
