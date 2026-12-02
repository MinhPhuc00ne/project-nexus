import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  ChevronRight,
  Ellipsis,
  Eye,
  EyeOff,
  Flame,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { getCategoryTree } from '@/features/admin/services/admin';
import type { AdminProduct, AdminProductStatus } from '@/features/admin/types/admin-product.types';
import type { CategoryTreeItem } from '@/features/catalog/types/category.types';
import { flattenCategories } from '../../../utils/category-tree';
import SafeImage from '../../common/SafeImage';
import { Select } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Badge, Button, EmptyState, Panel, SearchInput } from '../shared/AdminUI';
import { ProductActionDialog, ProductDetailDialog } from './ProductDialogs';
import { formatMoney } from '../shared/adminData';
import { toUserErrorMessage } from '../../../lib/apiErrors';
import { formatShortCode } from '../../../lib/formatters';
import type { AdminTabProps } from '../shared/adminTypes';
import { useAdminProducts, type TrendingFilter } from './useAdminProducts';
import ProductCategoryDialog from './ProductCategoryDialog';
import ProductTrendingDialog from './ProductTrendingDialog';

const PRODUCT_STATUSES: AdminProductStatus[] = ['ACTIVE', 'INACTIVE', 'DRAFT'];

function productStatusTone(status: AdminProductStatus) {
  if (status === 'ACTIVE') return 'green' as const;
  if (status === 'INACTIVE') return 'red' as const;
  return 'gray' as const;
}

export default function ProductManagement({ actions }: AdminTabProps) {
  const { t } = useTranslation('admin');
  const { token } = useAuth();
  const {
    search,
    setSearch,
    query,
    setQuery,
    result,
    loading,
    error,
    refresh,
    trendingProducts,
    trendingError,
    trendingFilter,
    setTrendingFilter,
  } = useAdminProducts();
  const [categories, setCategories] = useState<CategoryTreeItem[]>([]);
  const [categoryError, setCategoryError] = useState('');
  const [categoryRevision, setCategoryRevision] = useState(0);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [categoryProduct, setCategoryProduct] = useState<AdminProduct | null>(null);
  const [trendingProduct, setTrendingProduct] = useState<{
    product: AdminProduct;
    purchaseCount: number;
  } | null>(null);
  const trendingById = new Map(trendingProducts.map((item) => [item.id, item]));
  const categoryOptions = flattenCategories(categories);
  const [decision, setDecision] = useState<{
    product: AdminProduct;
    kind: 'activate' | 'hide' | 'delete';
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setCategoryError('');
    void getCategoryTree(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setCategories(value);
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setCategoryError(toUserErrorMessage(cause, t('products.loadCategoryErr')));
      });
    return () => controller.abort();
  }, [token, categoryRevision, t]);

  function renderProductList() {
    if (loading) {
      return (
        <p role="status" className="py-10 text-center text-sm text-[var(--text-muted)]">
          {t('products.loading')}
        </p>
      );
    }
    if (error) {
      return (
        <div role="alert" className="space-y-3 py-5 text-sm text-rose-700 dark:text-rose-300">
          <p>{error}</p>
          <Button variant="secondary" onClick={refresh}>
            {t('products.retry')}
          </Button>
        </div>
      );
    }
    return (
      result && (
        <>
          {result.items.length ? (
            <Table className="min-w-[1050px] text-left text-xs">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {[
                    t('management.product'),
                    t('management.category'),
                    'Seller',
                    t('management.listPrice'),
                    t('management.stock'),
                    t('management.status'),
                    t('management.actions'),
                  ].map((title) => (
                    <TableHead
                      key={title}
                      className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]"
                    >
                      {title}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.items.map((product) => (
                  <TableRow key={product.id} className="align-top">
                    <TableCell className="p-3">
                      <div className="flex gap-3">
                        {product.thumbnailUrl && (
                          <SafeImage
                            src={product.thumbnailUrl}
                            alt=""
                            className="size-14 shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] object-contain"
                          />
                        )}
                        <div className="max-w-72 break-words">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {product.title}
                          </p>
                          {trendingById.has(product.id) && (
                            <button
                              type="button"
                              aria-haspopup="dialog"
                              title={t('products.trending.manageTag')}
                              aria-label={t('products.trending.manageAria', {
                                title: product.title,
                              })}
                              onClick={() =>
                                setTrendingProduct({
                                  product,
                                  purchaseCount: trendingById.get(product.id)!.purchaseCount,
                                })
                              }
                              className="group mt-2 inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800 shadow-sm transition-colors hover:border-amber-400 hover:bg-amber-100 active:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 sm:min-h-7 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950/70"
                            >
                              <Flame size={12} aria-hidden="true" /> {t('products.trending.tag')}
                              <ChevronRight
                                size={12}
                                aria-hidden="true"
                                className="transition-transform group-hover:translate-x-0.5"
                              />
                            </button>
                          )}
                          <p className="mt-1 break-all text-[10px] tabular-nums text-[var(--text-muted)]">
                            {formatShortCode(product.id, 'PRD')}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-56 p-3">
                      <div className="flex items-start gap-2">
                        <span className="min-w-0 flex-1 break-words text-[var(--text-secondary)]">
                          {categoryOptions.find(
                            ({ category }) => category.id === product.category?.id,
                          )?.path ||
                            product.category?.name ||
                            t('management.uncategorized')}
                        </span>
                        <Button
                          variant="secondary"
                          className="shrink-0 px-2"
                          aria-label={t(
                            product.category
                              ? 'management.changeCategoryAria'
                              : 'management.assignCategoryAria',
                            { title: product.title },
                          )}
                          title={
                            product.category
                              ? t('management.changeCategory')
                              : t('management.assignCategory')
                          }
                          onClick={() => setCategoryProduct(product)}
                        >
                          {product.category ? (
                            <Pencil size={15} aria-hidden="true" />
                          ) : (
                            <Plus size={15} aria-hidden="true" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-56 break-words p-3">
                      <p className="text-[var(--text-primary)]">{product.seller.fullName}</p>
                      <p className="mt-1 break-all text-[var(--text-muted)]">
                        {product.seller.email}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap p-3 tabular-nums">
                      {formatMoney(product.basePrice)}
                    </TableCell>
                    <TableCell className="p-3 tabular-nums">
                      <p>{t('products.availableQty', { count: product.stock.availableQty })}</p>
                      <p className="mt-1 text-[var(--text-muted)]">
                        {t('products.totalQty', { count: product.stock.totalQty })}
                      </p>
                    </TableCell>
                    <TableCell className="p-3">
                      <Badge tone={productStatusTone(product.status)}>
                        {t(`products.statuses.${product.status}`)}
                      </Badge>
                    </TableCell>
                    <TableCell className="p-3">
                      <div className="flex max-w-64 flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          aria-label={t('management.productDetailsAria', {
                            value1: product.title,
                          })}
                          title={t('management.productDetails')}
                          onClick={() => setDetailId(product.id)}
                        >
                          <Ellipsis size={15} aria-hidden="true" />
                        </Button>
                        {product.status === 'ACTIVE' ? (
                          <Button
                            variant="danger"
                            aria-label={t('management.hideProductAria', {
                              value1: product.title,
                            })}
                            title={t('management.hideProduct')}
                            onClick={() => setDecision({ product, kind: 'hide' })}
                          >
                            <EyeOff size={15} aria-hidden="true" />
                          </Button>
                        ) : (
                          <Button
                            aria-label={t(
                              product.status === 'DRAFT'
                                ? 'management.allowSellAria'
                                : 'management.showAgainAria',
                              { title: product.title },
                            )}
                            title={
                              product.status === 'DRAFT'
                                ? t('management.allowSell')
                                : t('management.showAgain')
                            }
                            onClick={() => setDecision({ product, kind: 'activate' })}
                          >
                            {product.status === 'DRAFT' ? (
                              <BadgeCheck size={15} aria-hidden="true" />
                            ) : (
                              <Eye size={15} aria-hidden="true" />
                            )}
                          </Button>
                        )}
                        <Button
                          variant="danger"
                          aria-label={t('products.deleteAria', { title: product.title })}
                          title={t('products.deleteTitle')}
                          onClick={() => setDecision({ product, kind: 'delete' })}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState text={t('products.empty')} />
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
            <span>
              {t('products.pagination', {
                total: result.total,
                page: result.page,
                totalPages: Math.max(1, result.totalPages),
              })}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={result.page <= 1}
                onClick={() => setQuery((current) => ({ ...current, page: result.page - 1 }))}
              >
                {t('products.prev')}
              </Button>
              <Button
                variant="secondary"
                disabled={result.page >= result.totalPages}
                onClick={() => setQuery((current) => ({ ...current, page: result.page + 1 }))}
              >
                {t('products.next')}
              </Button>
            </div>
          </div>
        </>
      )
    );
  }
  return (
    <Panel
      title={t('products.title')}
      subtitle={t('products.subtitle')}
      icon={<Package size={19} />}
      action={
        <Button variant="secondary" disabled={loading} onClick={refresh}>
          <RefreshCw size={14} aria-hidden="true" /> {t('products.refresh')}
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="min-w-48 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('products.searchPlaceholder')}
          />
        </div>
        <Select
          aria-label={t('products.statusAria')}
          value={trendingFilter === 'all' ? (query.status ?? '') : trendingFilter}
          onChange={(event) => {
            const value = event.target.value;
            const nextTrending: TrendingFilter = value === 'trending' ? value : 'all';
            setTrendingFilter(nextTrending);
            setQuery((current) => ({
              ...current,
              status:
                nextTrending === 'all'
                  ? ((value || undefined) as AdminProductStatus | undefined)
                  : undefined,
              page: 1,
            }));
          }}
          containerClassName="w-auto min-w-44 max-w-full"
          className="text-xs"
        >
          <option value="">{t('products.allStatuses')}</option>
          {PRODUCT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(`products.statuses.${value}`)}
            </option>
          ))}
          <option value="trending">{t('products.trending.filterTrending')}</option>
        </Select>
        <Select
          aria-label={t('products.categoryAria')}
          value={query.categoryId ?? ''}
          onChange={(event) =>
            setQuery((current) => ({
              ...current,
              categoryId: event.target.value || undefined,
              page: 1,
            }))
          }
          containerClassName="w-auto min-w-44 max-w-full"
          className="text-xs"
        >
          <option value="">{t('products.allCategories')}</option>
          {flattenCategories(categories).map(({ category, path }) => (
            <option key={category.id} value={category.id}>
              {path}
            </option>
          ))}
        </Select>
      </div>
      {categoryError && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center gap-2 text-xs text-rose-700 dark:text-rose-300"
        >
          <p>{t('products.categoryFilterErrPrefix', { message: categoryError })}</p>
          <Button variant="secondary" onClick={() => setCategoryRevision((value) => value + 1)}>
            {t('products.retry')}
          </Button>
        </div>
      )}
      {trendingError && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center gap-2 text-xs text-amber-800 dark:text-amber-300"
        >
          <p>{t('products.trending.statusUnavailable')}</p>
          <Button variant="secondary" onClick={refresh}>
            {t('products.retry')}
          </Button>
        </div>
      )}
      {renderProductList()}
      {trendingProduct && (
        <ProductTrendingDialog
          key={`${token}:${trendingProduct.product.id}`}
          {...trendingProduct}
          onClose={() => setTrendingProduct(null)}
          onRemoved={() => {
            setTrendingProduct(null);
            refresh();
          }}
        />
      )}
      {categoryProduct && (
        <ProductCategoryDialog
          key={`${token}:${categoryProduct.id}`}
          product={categoryProduct}
          onClose={() => setCategoryProduct(null)}
          onCategoriesChanged={() => setCategoryRevision((value) => value + 1)}
          onSaved={(message) => {
            setCategoryProduct(null);
            actions.notify(message);
            refresh();
          }}
        />
      )}
      {detailId && (
        <ProductDetailDialog
          key={detailId}
          productId={detailId}
          onClose={() => setDetailId(null)}
        />
      )}
      {decision && (
        <ProductActionDialog
          key={`${decision.product.id}-${decision.kind}`}
          {...decision}
          onClose={() => setDecision(null)}
          onSuccess={(message) => {
            setDecision(null);
            actions.notify(message);
            refresh();
          }}
        />
      )}
    </Panel>
  );
}
