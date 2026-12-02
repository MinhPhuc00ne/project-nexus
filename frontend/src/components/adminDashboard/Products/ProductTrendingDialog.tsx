import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Flame } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { getStoredToken } from '@/features/auth/services/auth';
import { removeAdminProductFromTrending } from '@/features/admin/services/admin';
import type { AdminProduct } from '@/features/admin/types/admin-product.types';
import Popup from '../../Popup';
import { useToast } from '../../ToastNotification';
import { toUserErrorMessage, UserFacingError } from '../../../lib/apiErrors';
import { Textarea } from '../../ui/textarea';
import { Button } from '../shared/AdminUI';

export default function ProductTrendingDialog({
  product,
  purchaseCount,
  onClose,
  onRemoved,
}: {
  product: AdminProduct;
  purchaseCount: number;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const { t } = useTranslation('admin');
  const { token } = useAuth();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function close() {
    if (!inFlight.current) onClose();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current || !token || token !== getStoredToken()) return;
    inFlight.current = true;
    setPending(true);
    setError('');
    const isCurrentSession = () => mounted.current && getStoredToken() === token;
    try {
      const result = await removeAdminProductFromTrending(product.id, reason);
      if (!isCurrentSession()) return;
      if (!result.success || result.product?.id !== product.id || !result.product.trendingExcluded)
        throw new UserFacingError(t('products.trending.removeError'));
      toast.success(t('products.trending.removed', { title: product.title }));
      onRemoved();
    } catch (cause) {
      if (isCurrentSession()) {
        const message = toUserErrorMessage(cause, t('products.trending.removeError'));
        setError(message);
        toast.error(message);
      }
    } finally {
      inFlight.current = false;
      if (isCurrentSession()) setPending(false);
    }
  }

  return (
    <Popup
      isOpen
      title={t('products.trending.dialogTitle')}
      onClose={close}
      closeOnEsc={!pending}
      closeOnOverlay={!pending}
      showCloseButton={!pending}
    >
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800/50 dark:bg-amber-950/40">
          <Flame
            size={20}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
          />
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-[var(--text-primary)]">
              {product.title}
            </p>
            <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
              {t('products.trending.purchaseCount', { count: purchaseCount })}
            </p>
          </div>
        </div>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          {t('products.trending.removeHint')}
        </p>
        <label className="block text-sm font-medium text-[var(--text-primary)]">
          {t('products.trending.reasonLabel')}
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            rows={3}
            disabled={pending}
            placeholder={t('products.trending.reasonPlaceholder')}
            className="mt-2"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t border-[var(--border-default)] pt-4">
          <Button type="button" variant="secondary" disabled={pending} onClick={close}>
            {t('auctions.common.cancel')}
          </Button>
          <Button type="submit" variant="danger" disabled={pending}>
            {pending ? t('products.trending.removing') : t('products.trending.removeButton')}
          </Button>
        </div>
      </form>
    </Popup>
  );
}
