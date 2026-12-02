import type { TFunction } from 'i18next';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../i18n/formatters';
import { getIntlLocale } from '../../i18n/config';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { Inbox as InboxOutlined } from 'lucide-react';
import {
  Plus as PlusOutlined,
  RefreshCw as ReloadOutlined,
  Search as SearchOutlined,
  Store as ShopOutlined,
  Image as PictureOutlined,
  Pencil as EditOutlined,
  CircleStop as StopOutlined,
  Zap as ThunderboltOutlined,
  Tag as TagOutlined,
  Flame as FlameOutlined,
  AlertTriangle as AlertTriangleOutlined,
} from 'lucide-react';
import {
  Badge,
  EmptyState,
  PageHeading,
  Panel,
  SellerButton,
  SellerLink,
  StatCard,
} from '../../components/seller/SellerUI';
import useSellerProducts from '../../components/seller/useSellerProducts';
import Popup from '../../components/Popup';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../../components/common/SafeImage';
import { useSellerSession } from '../../components/seller/SellerSession';
import { useToast } from '../../components/ToastNotification';
import {
  computeEffectiveSale,
  saleConfigFromApi,
  type ProductSaleConfig,
} from '@/features/catalog/services/productExtras';
import { updateProductSale, type SellerProduct } from '@/features/catalog/services/sellerProducts';
import { getTrendingProducts } from '@/features/catalog/services/products.service';

const statusKeys = {
  ACTIVE: 'products.statuses.ACTIVE',
  INACTIVE: 'products.statuses.INACTIVE',
  DRAFT: 'products.statuses.DRAFT',
} as const;

function SellerTrendingBadge({
  trendingInfo,
  trendingNotifiedAt,
  trendingExcluded,
}: {
  trendingInfo?: { rank: number; purchaseCount: number };
  trendingNotifiedAt?: string | null;
  trendingExcluded?: boolean;
}) {
  const { t } = useTranslation('seller');

  if (trendingExcluded) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        title={t('products.trendingExcludedBadge')}
      >
        <AlertTriangleOutlined size={10} /> {t('products.trendingExcludedBadge')}
      </span>
    );
  }

  if (trendingInfo) {
    if (trendingInfo.rank === 1) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-[10px] font-black tabular-nums text-white shadow-xs">
          <FlameOutlined size={11} className="fill-white" />{' '}
          {t('products.trendingRankBadge', { rank: 1 })}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300">
        <FlameOutlined size={11} className="fill-orange-500 text-orange-500" /> #{trendingInfo.rank}{' '}
        ({trendingInfo.purchaseCount})
      </span>
    );
  }

  if (trendingNotifiedAt) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
        title={t('products.trendingNotifiedTooltip')}
      >
        <FlameOutlined size={11} className="text-amber-500" />{' '}
        {t('products.trendingNotifiedTooltip')}
      </span>
    );
  }

  return null;
}

function getProductHideActionLabel(
  isPending: boolean,
  status: string,
  t: TFunction<'seller'>,
): string {
  if (isPending) return t('products.processing');
  if (status === 'ACTIVE') return t('products.stopSelling');
  return t('products.relist');
}

function getModalConfirmLabel(
  isPending: boolean,
  stopping: boolean,
  t: TFunction<'seller'>,
): string {
  if (isPending) return t('products.toggleModal.processing');
  if (stopping) return t('products.toggleModal.confirmStop');
  return t('products.toggleModal.confirmRelist');
}

export default function SellerProductsPage({ inventory = false }: { inventory?: boolean }) {
  const { t, i18n } = useTranslation('seller');
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [status, setStatus] = useState<string>(() =>
    tabParam === 'trending' ? 'trending' : 'all',
  );
  const user = useSellerSession();
  const toast = useToast();
  const canManage = user.isSellerActive && !user.isShopSuspended;
  const [query, setQuery] = useState('');
  const [saleSaving, setSaleSaving] = useState(false);
  const [saleModalProduct, setSaleModalProduct] = useState<SellerProduct | null>(null);
  const [saleDraft, setSaleDraft] = useState<ProductSaleConfig>({
    enabled: true,
    discountPercent: 15,
    salePrice: 0,
    label: 'FLASH SALE',
  });
  const [trendingMap, setTrendingMap] = useState<
    Map<string, { rank: number; purchaseCount: number }>
  >(new Map());

  useEffect(() => {
    if (tabParam === 'trending') {
      setStatus('trending');
    } else if (tabParam && (tabParam in statusKeys || tabParam === 'all')) {
      setStatus(tabParam);
    } else if (!tabParam) {
      setStatus('all');
    }
  }, [tabParam]);

  useEffect(() => {
    let mounted = true;
    void getTrendingProducts(50)
      .then((res) => {
        if (!mounted || !res?.items) return;
        const map = new Map<string, { rank: number; purchaseCount: number }>();
        res.items.forEach((item, index) => {
          map.set(item.id, { rank: index + 1, purchaseCount: item.purchaseCount });
        });
        setTrendingMap(map);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const {
    products,
    loading,
    error,
    reload,
    hide,
    pendingId,
    actionError,
    selectedProduct,
    closeHide,
    confirmHide,
  } = useSellerProducts();

  const trendingCount = products.filter((p) => trendingMap.has(p.id)).length;

  const filtered = products.filter((product) => {
    const matchesQuery = product.title
      .toLocaleLowerCase('vi-VN')
      .includes(query.trim().toLocaleLowerCase('vi-VN'));
    if (!matchesQuery) return false;
    if (status === 'trending') {
      return trendingMap.has(product.id) || Boolean(product.trendingNotifiedAt);
    }
    return status === 'all' || product.status === status;
  });
  const available = products.reduce((sum, product) => sum + product.availableQty, 0);
  const onSaleCount = products.filter((p) => {
    return computeEffectiveSale(
      Number(p.basePrice),
      saleConfigFromApi(p.basePrice, p.salePrice, p.saleStartsAt, p.saleEndsAt),
    ).isOnSale;
  }).length;
  const unavailable = loading || Boolean(error);
  const stopping = selectedProduct?.status === 'ACTIVE';

  const openSaleModal = (product: SellerProduct) => {
    const base = Number(product.basePrice) || 0;
    const existingSale = saleConfigFromApi(
      base,
      product.salePrice,
      product.saleStartsAt,
      product.saleEndsAt,
    );
    const pct = existingSale?.discountPercent || 15;
    setSaleDraft({
      enabled: existingSale ? existingSale.enabled : true,
      discountPercent: pct,
      salePrice:
        existingSale?.salePrice && existingSale.salePrice > 0
          ? existingSale.salePrice
          : Math.max(1000, Math.round((base * (100 - pct)) / 100)),
      label: existingSale?.label || 'FLASH SALE',
    });
    setSaleModalProduct(product);
  };

  const handleSaveSaleModal = async () => {
    if (!saleModalProduct) return;
    const base = Number(saleModalProduct.basePrice) || 0;
    const pct = Math.max(1, Math.min(95, Number(saleDraft.discountPercent) || 10));
    const computedSalePrice =
      saleDraft.salePrice > 0 && saleDraft.salePrice < base
        ? Math.round(saleDraft.salePrice)
        : Math.max(1000, Math.round((base * (100 - pct)) / 100));

    setSaleSaving(true);
    try {
      await updateProductSale(saleModalProduct.id, {
        salePrice: saleDraft.enabled ? computedSalePrice : null,
      });
      toast.success(
        saleDraft.enabled
          ? t('products.saleToastOn', { pct, title: saleModalProduct.title })
          : t('products.saleToastOff', { title: saleModalProduct.title }),
      );
      setSaleModalProduct(null);
      reload();
    } catch (cause) {
      toast.error(toUserErrorMessage(cause, t('products.saleToastErr')));
    } finally {
      setSaleSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeading
        title={inventory ? t('products.inventoryTitle') : t('products.manageTitle')}
        description={t('products.pageDesc')}
        actions={
          <SellerLink to="/seller/products/new">
            <PlusOutlined /> {t('products.publishNew')}
          </SellerLink>
        }
      />
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <StatCard
          label={t('products.statTotal')}
          value={unavailable ? '—' : products.length}
          detail={t('products.statTotalDetail')}
          icon={<ShopOutlined />}
        />
        <StatCard
          label={t('products.statActive')}
          value={
            unavailable ? '—' : products.filter((product) => product.status === 'ACTIVE').length
          }
          detail={t('products.statActiveDetail')}
          icon={<InboxOutlined />}
        />
        <StatCard
          label={t('products.statTrending')}
          value={unavailable ? '—' : trendingCount}
          detail={t('products.statTrendingDetail')}
          icon={<FlameOutlined className={trendingCount > 0 ? 'text-orange-500' : ''} />}
        />
        <StatCard
          label={t('products.statOnSale')}
          value={unavailable ? '—' : onSaleCount}
          detail={t('products.statOnSaleDetail')}
          icon={<ThunderboltOutlined />}
        />
        <StatCard
          label={t('products.statStock')}
          value={unavailable ? '—' : available.toLocaleString(getIntlLocale(i18n.language))}
          detail={t('products.statStockDetail')}
          icon={<InboxOutlined />}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <SellerLink to="/seller/products" secondary={inventory}>
          {t('products.tabProducts')}
        </SellerLink>
        <SellerLink to="/seller/inventory" secondary={!inventory}>
          {t('products.tabInventory')}
        </SellerLink>
      </div>
      <Panel
        title={inventory ? t('products.panelInventory') : t('products.panelList')}
        action={
          <SellerButton secondary disabled={loading} onClick={reload}>
            <ReloadOutlined /> {t('products.refresh')}
          </SellerButton>
        }
      >
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-muted)] sm:min-h-10">
            <SearchOutlined />
            <input
              aria-label={t('products.searchAria')}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('products.searchPlaceholder')}
              className="min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
            />
          </label>
          <select
            aria-label={t('products.statusAria')}
            value={status}
            onChange={(event) => {
              const nextStatus = event.target.value;
              setStatus(nextStatus);
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (nextStatus === 'all') next.delete('tab');
                else next.set('tab', nextStatus);
                return next;
              });
            }}
            className="min-h-11 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] sm:min-h-10"
          >
            <option value="all">{t('products.allStatuses')}</option>
            <option value="trending">
              {t('products.filterTrending')} ({trendingCount})
            </option>
            {Object.entries(statusKeys).map(([value, labelKey]) => (
              <option key={value} value={value}>
                {t(labelKey)}
              </option>
            ))}
          </select>
        </div>
        <SellerProductsTable
          loading={loading}
          error={error}
          products={products}
          filtered={filtered}
          reload={reload}
          canManage={canManage}
          pendingId={pendingId}
          trendingMap={trendingMap}
          openSaleModal={openSaleModal}
          hide={(product) => void hide(product)}
        />
      </Panel>

      {/* Quick sale configuration modal for product */}
      <Popup
        isOpen={Boolean(saleModalProduct)}
        onClose={() => setSaleModalProduct(null)}
        title={t('products.saleModal.title', { title: saleModalProduct?.title ?? '' })}
        footer={
          <>
            <SellerButton secondary onClick={() => setSaleModalProduct(null)}>
              {t('products.saleModal.cancel')}
            </SellerButton>
            <SellerButton disabled={saleSaving} onClick={() => void handleSaveSaleModal()}>
              <ThunderboltOutlined />{' '}
              {saleSaving ? t('products.saleModal.saving') : t('products.saleModal.save')}
            </SellerButton>
          </>
        }
      >
        {saleModalProduct && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3">
              <span className="text-[var(--text-secondary)]">
                {t('products.saleModal.basePriceLabel')}
              </span>
              <strong className="text-sm tabular-nums text-[var(--text-primary)]">
                {formatCurrency(Number(saleModalProduct.basePrice))}
              </strong>
            </div>

            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/70 p-3 dark:border-blue-900/60 dark:bg-blue-950/35">
              <span className="font-bold text-[var(--text-primary)]">
                {t('products.saleModal.enableLabel')}
              </span>
              <input
                type="checkbox"
                checked={saleDraft.enabled}
                onChange={(e) => setSaleDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="h-5 w-5 accent-[var(--color-primary)]"
              />
            </label>

            {saleDraft.enabled && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {t('products.saleModal.discountPercent')}
                  <input
                    type="number"
                    min={1}
                    max={95}
                    value={saleDraft.discountPercent}
                    onChange={(e) => {
                      const pct = Math.max(1, Math.min(95, Number(e.target.value) || 0));
                      const base = Number(saleModalProduct.basePrice) || 0;
                      setSaleDraft((prev) => ({
                        ...prev,
                        discountPercent: pct,
                        salePrice: Math.max(1000, Math.round((base * (100 - pct)) / 100)),
                      }));
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] sm:min-h-9"
                  />
                </label>

                <label className="font-semibold text-[var(--text-secondary)]">
                  {t('products.saleModal.salePrice')}
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    value={saleDraft.salePrice}
                    onChange={(e) => {
                      const nextSale = Number(e.target.value) || 0;
                      const base = Number(saleModalProduct.basePrice) || 0;
                      const pct =
                        base > 0 && nextSale > 0 && nextSale < base
                          ? Math.max(1, Math.min(95, Math.round(((base - nextSale) / base) * 100)))
                          : saleDraft.discountPercent;
                      setSaleDraft((prev) => ({
                        ...prev,
                        salePrice: nextSale,
                        discountPercent: pct,
                      }));
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] sm:min-h-9"
                  />
                </label>

                <label className="font-semibold text-[var(--text-secondary)] sm:col-span-2">
                  {t('products.saleModal.badgeLabel')}
                  <select
                    value={saleDraft.label || 'FLASH SALE'}
                    onChange={(e) => setSaleDraft((prev) => ({ ...prev, label: e.target.value }))}
                    className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] sm:min-h-9"
                  >
                    <option value="FLASH SALE">{t('products.saleModal.badges.FLASH_SALE')}</option>
                    <option value="HOT DEAL">{t('products.saleModal.badges.HOT_DEAL')}</option>
                    <option value="SPECIAL OFFER">
                      {t('products.saleModal.badges.SPECIAL_OFFER')}
                    </option>
                    <option value="CLEARANCE">{t('products.saleModal.badges.CLEARANCE')}</option>
                  </select>
                </label>
              </div>
            )}
          </div>
        )}
      </Popup>

      <Popup
        isOpen={Boolean(selectedProduct)}
        onClose={closeHide}
        title={
          stopping ? t('products.toggleModal.stopTitle') : t('products.toggleModal.relistTitle')
        }
        closeOnOverlay={!pendingId}
        closeOnEsc={!pendingId}
        showCloseButton={!pendingId}
        footer={
          <>
            <SellerButton secondary disabled={Boolean(pendingId)} onClick={closeHide}>
              {t('products.toggleModal.cancel')}
            </SellerButton>
            <SellerButton
              disabled={Boolean(pendingId) || !canManage}
              onClick={() => void confirmHide()}
            >
              <StopOutlined />
              {getModalConfirmLabel(Boolean(pendingId), stopping, t)}
            </SellerButton>
          </>
        }
      >
        <p className="text-sm text-[var(--text-primary)]">
          {stopping ? t('products.toggleModal.bodyStop') : t('products.toggleModal.bodyRelist')}
          <strong className="break-words">{selectedProduct?.title}</strong>?
        </p>
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          {stopping ? t('products.toggleModal.descStop') : t('products.toggleModal.descRelist')}
        </p>
        {pendingId && (
          <p role="status" className="mt-3 text-sm text-[var(--color-primary)]">
            {t('products.toggleModal.processingRequest')}
          </p>
        )}
        {actionError && (
          <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
            {actionError}
          </p>
        )}
      </Popup>
    </div>
  );
}

function SellerProductsTable({
  loading,
  error,
  products,
  filtered,
  reload,
  canManage,
  pendingId,
  trendingMap,
  openSaleModal,
  hide,
}: {
  loading: boolean;
  error: string | null;
  products: SellerProduct[];
  filtered: SellerProduct[];
  reload: () => void;
  canManage: boolean;
  pendingId: string | null;
  trendingMap: Map<string, { rank: number; purchaseCount: number }>;
  openSaleModal: (product: SellerProduct) => void;
  hide: (product: SellerProduct) => void;
}) {
  const { t } = useTranslation('seller');

  if (loading) {
    return (
      <p role="status" className="p-8 text-center text-sm text-[var(--text-muted)]">
        {t('products.loading')}
      </p>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
      >
        <p>{error}</p>
        <SellerButton secondary onClick={reload}>
          {t('products.retry')}
        </SellerButton>
      </div>
    );
  }

  if (!filtered.length) {
    return (
      <EmptyState
        title={products.length ? t('products.emptyMatchTitle') : t('products.emptyTitle')}
        description={products.length ? t('products.emptyMatchDesc') : t('products.emptyDesc')}
        action={
          !products.length ? (
            <SellerLink to="/seller/products/new">
              <PlusOutlined /> {t('products.publishNew')}
            </SellerLink>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-xs">
        <thead className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
          <tr>
            {[
              t('products.cols.productVariants'),
              t('products.cols.priceSale'),
              t('products.cols.status'),
              t('products.cols.totalQty'),
              t('products.cols.availableQty'),
              t('products.cols.actions'),
            ].map((label) => (
              <th key={label} scope="col" className="px-3 py-3 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-default)]">
          {filtered.map((product) => {
            const sale = computeEffectiveSale(
              Number(product.basePrice),
              saleConfigFromApi(
                product.basePrice,
                product.salePrice,
                product.saleStartsAt,
                product.saleEndsAt,
              ),
            );
            const options = product.options ?? [];
            const trendingInfo = trendingMap.get(product.id);

            return (
              <tr key={product.id} className="hover:bg-[var(--bg-elevated)]/50">
                <td className="px-3 py-4">
                  <div className="flex items-center gap-3">
                    {product.images[0]?.imageUrl ? (
                      <SafeImage
                        src={product.images[0].imageUrl}
                        fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                        alt={product.title}
                        className="h-14 w-14 shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] object-contain"
                      />
                    ) : (
                      <PictureOutlined className="p-3 text-2xl text-[var(--text-muted)]" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          to={`/product/${product.id}`}
                          className="font-semibold text-[var(--color-primary)] hover:underline"
                        >
                          {product.title}
                        </Link>
                        <SellerTrendingBadge
                          trendingInfo={trendingInfo}
                          trendingNotifiedAt={product.trendingNotifiedAt}
                          trendingExcluded={product.trendingExcluded}
                        />
                      </div>
                      <p className="mt-1 text-[var(--text-muted)]">{product.category?.name}</p>
                      {options.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {options.map((opt) => (
                            <span
                              key={opt.id ?? opt.name}
                              className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300"
                            >
                              <TagOutlined /> {opt.name}: {opt.values.join(', ')}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-4 tabular-nums">
                  {sale.isOnSale ? (
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[var(--color-primary)]">
                          {formatCurrency(sale.effectivePrice)}
                        </span>
                        <span className="rounded bg-[var(--color-primary)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          -{sale.discountPercent}%
                        </span>
                      </div>
                      <span className="text-[11px] line-through text-[var(--text-muted)]">
                        {formatCurrency(sale.originalPrice)}
                      </span>
                    </div>
                  ) : (
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatCurrency(Number(product.basePrice))}
                    </span>
                  )}
                </td>
                <td className="px-3 py-4">
                  <Badge tone={product.status === 'ACTIVE' ? 'green' : 'gray'}>
                    {statusKeys[product.status] ? t(statusKeys[product.status]) : product.status}
                  </Badge>
                </td>
                <td className="px-3 py-4 tabular-nums text-[var(--text-primary)]">
                  {product.totalQty}
                </td>
                <td className="px-3 py-4 tabular-nums text-[var(--text-primary)]">
                  {product.availableQty}
                </td>
                <td className="px-3 py-4">
                  <div className="flex flex-wrap gap-2">
                    {canManage && (
                      <SellerButton secondary onClick={() => openSaleModal(product)}>
                        <ThunderboltOutlined /> {t('products.saleBtn')}
                      </SellerButton>
                    )}
                    {canManage && (
                      <SellerLink to={`/seller/products/${product.id}/edit`} secondary>
                        <EditOutlined /> {t('products.editBtn')}
                      </SellerLink>
                    )}
                    <SellerButton
                      secondary
                      disabled={Boolean(pendingId) || !canManage}
                      onClick={() => void hide(product)}
                    >
                      <StopOutlined />{' '}
                      {getProductHideActionLabel(pendingId === product.id, product.status, t)}
                    </SellerButton>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
