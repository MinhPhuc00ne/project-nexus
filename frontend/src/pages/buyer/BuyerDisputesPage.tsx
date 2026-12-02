import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Clock,
  Plus,
  ShieldAlert,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { Button, Card, EmptyState, Skeleton } from '@/components/ui';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import {
  disputeOrderApi,
  getBuyerOrdersApi,
  type BuyerOrder,
} from '@/features/orders/services/orders';
import CreateDisputeModal, { reasonLabels } from '../../components/disputes/CreateDisputeModal';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '@/lib/apiErrors';

export type BuyerDisputeStatus = 'ALL' | 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'REJECTED';
export type BuyerDisputeReason =
  'NOT_RECEIVED' | 'ITEM_DEFECTIVE' | 'WRONG_ITEM' | 'COUNTERFEIT' | 'OTHER';

export interface BuyerDisputeItem {
  id: string;
  orderId: string;
  orderNumber: string;
  productName: string;
  img: string;
  amount: number;
  reason: BuyerDisputeReason;
  status: Exclude<BuyerDisputeStatus, 'ALL'>;
  createdAt: string;
  updatedAt: string;
  description: string;
  sellerName: string;
}

const statusConfig = {
  OPEN: {
    labelKey: 'disputesPage.status.open',
    icon: <Clock size={11} aria-hidden="true" />,
    cls: 'border-amber-500/30 bg-amber-500/12 text-amber-800 dark:text-amber-300',
  },
  UNDER_REVIEW: {
    labelKey: 'disputesPage.status.underReview',
    icon: <AlertTriangle size={11} aria-hidden="true" />,
    cls: 'border-[var(--color-primary)]/30 bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
  },
  RESOLVED: {
    labelKey: 'disputesPage.status.resolved',
    icon: <CheckCircle size={11} aria-hidden="true" />,
    cls: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  REJECTED: {
    labelKey: 'disputesPage.status.rejected',
    icon: <XCircle size={11} aria-hidden="true" />,
    cls: 'border-red-500/30 bg-red-500/12 text-red-700 dark:text-red-300',
  },
} as const;

const tabs = [
  { key: 'ALL', labelKey: 'disputesPage.tabs.all' },
  { key: 'OPEN', labelKey: 'disputesPage.tabs.open' },
  { key: 'RESOLVED', labelKey: 'disputesPage.tabs.resolved' },
  { key: 'REJECTED', labelKey: 'disputesPage.tabs.rejected' },
] as const satisfies { key: BuyerDisputeStatus; labelKey: string }[];

export default function BuyerDisputesPage() {
  const { t } = useTranslation('buyer');
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const queryOrderId = searchParams.get('orderId');

  const [disputes, setDisputes] = useState<BuyerDisputeItem[]>([]);
  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<BuyerDisputeStatus>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(queryOrderId || '');
  const [reason, setReason] = useState<BuyerDisputeReason>('NOT_RECEIVED');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (queryOrderId) {
      setSelectedOrderId(queryOrderId);
      setShowCreateModal(true);
      toast.success(t('disputesPage.preselectedOrderToast'));
    }
  }, [queryOrderId, t, toast]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const ordersData = await getBuyerOrdersApi();
      if (Array.isArray(ordersData)) {
        setOrders(ordersData);
        const mappedDisputes: BuyerDisputeItem[] = ordersData
          .filter((o) => o?.status === 'DISPUTED')
          .map((o) => ({
            id: `disp-${o.id}`,
            orderId: o.id,
            orderNumber: o.orderNumber ?? '',
            productName:
              o?.items?.[0]?.product?.title ||
              t('disputesPage.orderTitleFallback', { number: o?.orderNumber ?? '' }),
            img:
              o?.items?.[0]?.product?.thumbnail ||
              o?.items?.[0]?.product?.images?.[0]?.imageUrl ||
              DEFAULT_IMAGE_FALLBACK,
            amount: Number(o?.totalAmount ?? 0),
            reason: 'ITEM_DEFECTIVE',
            status: 'OPEN',
            createdAt: o?.updatedAt || o?.createdAt || '',
            updatedAt: o?.updatedAt || o?.createdAt || '',
            description: t('disputesPage.escrowMediationDesc'),
            sellerName: o?.seller?.fullName || t('disputesPage.defaultShopName'),
          }));
        setDisputes(mappedDisputes);
      }
    } catch (err) {
      setDisputes([]);
      setLoadError(toUserErrorMessage(err, t('disputesPage.loadError')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmitDispute = async () => {
    if (submitting || submittingRef.current) return;
    if (!selectedOrderId) {
      toast.error(t('disputesPage.selectOrderError'));
      return;
    }
    if (!description.trim()) {
      toast.error(t('disputesPage.enterDescriptionError'));
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const reasonText = t(`disputeModal.reasons.${reason}`, {
        ns: 'common',
        defaultValue: reasonLabels[reason],
      });
      await disputeOrderApi(selectedOrderId, `[${reasonText}] ${description.trim()}`);
      toast.success(t('disputesPage.submitSuccessToast'));
      setShowCreateModal(false);
      setSelectedOrderId('');
      setDescription('');
      void loadData();
    } catch (err) {
      toast.error(toUserErrorMessage(err, t('disputesPage.submitError')));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const filtered = disputes.filter((d) => activeTab === 'ALL' || d.status === activeTab);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)]">
            <ShieldAlert size={18} className="text-[var(--color-danger)]" aria-hidden="true" />
            <span>{t('disputesPage.title')}</span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t('disputesPage.subtitle')}
          </p>
        </div>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => setShowCreateModal(true)}
        >
          <Plus size={14} aria-hidden="true" />
          <span>{t('disputesPage.createButton')}</span>
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-default)] pb-3">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`min-h-11 rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:min-h-9 ${
                isActive
                  ? 'bg-[var(--color-danger)] text-white shadow-sm'
                  : 'border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>

      {/* Modal */}
      <CreateDisputeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        orders={orders}
        selectedOrderId={selectedOrderId}
        setSelectedOrderId={setSelectedOrderId}
        reason={reason}
        setReason={setReason}
        description={description}
        setDescription={setDescription}
        onSubmit={() => void handleSubmitDispute()}
        submitting={submitting}
      />

      {loadError && !loading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-danger)]/40 bg-red-500/12 p-4 text-xs text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadData()}>
            {t('disputesPage.retry')}
          </Button>
        </div>
      )}

      {/* List */}
      {loading && (
        <div
          role="status"
          aria-busy="true"
          aria-label={t('disputesPage.loading')}
          className="space-y-3"
        >
          <span className="sr-only">{t('disputesPage.loading')}</span>
          {Array.from({ length: 2 }).map((_, idx) => (
            <Card key={idx} className="space-y-3 p-4">
              <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-2">
                <Skeleton variant="text" className="h-3.5 w-32" />
                <Skeleton variant="text" className="h-5 w-20 rounded-full" />
              </div>
              <div className="flex items-start gap-3">
                <Skeleton variant="rectangular" className="size-12 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton variant="text" className="h-4 w-2/3" />
                  <Skeleton variant="text" className="h-3 w-1/2" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && !loadError && filtered.length === 0 && (
        <EmptyState
          icon={<ShieldAlert size={28} className="text-[var(--color-danger)]" aria-hidden="true" />}
          title={t('disputesPage.emptyTitle')}
          description={t('disputesPage.emptyDesc')}
          action={
            <Link
              to="/buyer/orders"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
            >
              <ShoppingBag size={14} aria-hidden="true" />
              <span>{t('disputesPage.viewOrdersButton')}</span>
            </Link>
          }
        />
      )}

      {!loading && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((d) => {
            const s = statusConfig[d.status] ?? statusConfig.OPEN;
            return (
              <Card
                key={d.id}
                className="p-4 transition hover:border-[var(--border-strong)] hover:shadow-md"
              >
                <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-2">
                  <span className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                    {t('disputesPage.orderNumberLabel', { number: d.orderNumber })}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${s.cls}`}
                  >
                    {s.icon} <span>{t(s.labelKey)}</span>
                  </span>
                </div>
                <div className="flex items-start gap-3 pt-3">
                  <SafeImage
                    src={d.img}
                    fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                    alt={d.productName}
                    aspectRatio="square"
                    loading="lazy"
                    containerClassName="size-12 shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)]"
                    className="object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {d.productName}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{d.description}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
