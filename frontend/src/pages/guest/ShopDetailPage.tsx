import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../i18n/formatters';
import { Package, Store, Sparkles, ArrowLeft, AlertCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { DEFAULT_IMAGE_FALLBACK } from '../../components/common/SafeImage';
import {
  getShopDetailApi,
  getShopProductsApi,
  type ShopListItem,
  type CatalogProduct,
} from '@/features/catalog/services/products.service';
import { addToCart } from '@/features/cart/services/cart';
import ShopHeader from '../../components/shop/ShopHeader';
import ShopProductGrid from '../../components/shop/ShopProductGrid';
import ShopReviewsSection from '../../components/shop/ShopReviewsSection';
import { useAuth } from '../../contexts/AuthContext';
import { openChatWithUser } from '../../components/chat/chatEvents';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '@/lib/apiErrors';

export const ShopDetailPage: React.FC = () => {
  const { t } = useTranslation('guest');
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { token, storedUser } = useAuth();
  const toast = useToast();

  const [shop, setShop] = useState<ShopListItem | null>(null);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const [productSearchInput, setProductSearchInput] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalProducts, setTotalProducts] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'products' | 'reviews'>('products');
  const requestId = useRef(0);
  const productRequestId = useRef(0);
  const hasLoadedInitialProducts = useRef(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const currentRequestId = ++requestId.current;
    hasLoadedInitialProducts.current = false;
    setLoading(true);
    setError(null);

    void getShopDetailApi(id, 1, 12)
      .then((data) => {
        if (cancelled || requestId.current !== currentRequestId) return;
        setShop(data.shop);
        setProducts(data.products.items || []);
        setTotalPages(data.products.totalPages || 1);
        setTotalProducts(data.products.total || 0);
        hasLoadedInitialProducts.current = true;
      })
      .catch((err: unknown) => {
        if (cancelled || requestId.current !== currentRequestId) return;
        console.error('Failed to load shop details:', err);
        setError(t('shop.loadFailed'));
      })
      .finally(() => {
        if (!cancelled && requestId.current === currentRequestId) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, t]);

  useEffect(() => {
    if (!id || !hasLoadedInitialProducts.current) return;
    const currentRequestId = ++productRequestId.current;

    void getShopProductsApi(id, productSearch, page, 12)
      .then((productPage) => {
        if (productRequestId.current !== currentRequestId) return;
        setProducts(productPage.items);
        setTotalPages(productPage.totalPages || 1);
        setTotalProducts(productPage.total || 0);
      })
      .catch((err: unknown) => {
        if (productRequestId.current !== currentRequestId) return;
        console.error('Failed to search shop products:', err);
        toast.error(t('shop.loadFailed'));
      });
  }, [id, page, productSearch, t, toast]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setProductSearch(productSearchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timeoutId);
  }, [productSearchInput]);

  const handleAddToCart = async (product: CatalogProduct, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await addToCart(
        {
          id: product.id,
          productId: product.id,
          name: product.title,
          price: product.basePrice,
          formattedPrice: formatCurrency(product.basePrice),
          img: product.thumbnail || product.images[0] || DEFAULT_IMAGE_FALLBACK,
          shopName: shop?.name || t('product.defaultShopName'),
          brand: t('shop.defaultBrand'),
        },
        1,
      );
      toast.success(t('shop.addedToCart', { title: product.title }));
    } catch (err) {
      console.error('Add to cart failed:', err);
      toast.error(toUserErrorMessage(err, t('shop.addToCartFailed')));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] pb-16" aria-busy="true">
        <div className="bg-[#1c3973] px-6 py-9 dark:bg-slate-900">
          <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-5">
              <Skeleton className="size-20 shrink-0 rounded-lg bg-white/20" />
              <div className="space-y-2.5">
                <Skeleton variant="text" className="h-7 w-56 bg-white/20" />
                <Skeleton variant="text" className="h-4 w-72 bg-white/15" />
              </div>
            </div>
            <div className="flex gap-2.5">
              <Skeleton className="h-10 w-24 rounded-lg bg-white/15" />
              <Skeleton className="h-10 w-32 rounded-lg bg-white/25" />
            </div>
          </div>
        </div>
        <div className="border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-6 py-3.5">
          <div className="mx-auto flex max-w-screen-2xl gap-3">
            <Skeleton className="h-9 w-36 rounded-xl" />
            <Skeleton className="h-9 w-40 rounded-xl" />
          </div>
        </div>
        <div className="mx-auto max-w-screen-2xl px-6 py-10">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
              >
                <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                <Skeleton variant="text" className="mt-3 h-4 w-3/4" />
                <Skeleton variant="text" className="mt-2 h-5 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !shop) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] p-6">
        <div className="w-full max-w-md" role="alert">
          <EmptyState
            icon={<AlertCircle className="size-6 text-[var(--color-danger)]" aria-hidden="true" />}
            title={t('shop.unavailableTitle')}
            description={error || t('shop.notFoundFallback')}
            action={
              <Button type="button" onClick={() => navigate('/search')} className="w-full">
                {t('shop.backToSearch')}
              </Button>
            }
          />
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-16 text-[var(--text-primary)]">
      <ShopHeader
        shop={shop}
        onShare={() => {
          void (async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              toast.success(t('shop.shareCopied'));
            } catch (err) {
              toast.error(toUserErrorMessage(err, t('shop.shareFailed')));
            }
          })();
        }}
        onReported={(msg) => toast.success(msg)}
        onContact={() => {
          if (!token || !storedUser) {
            navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
            return;
          }

          if (storedUser.role !== 'BUYER' && storedUser.role !== 'SELLER') {
            toast.error(t('shop.cannotChatRole'));
            return;
          }

          if (storedUser.id === shop.id) {
            toast.error(t('shop.viewingOwnShop'));
            return;
          }

          openChatWithUser({ userId: shop.id, userName: shop.name });
        }}
      />

      {/* STATS STRIP & TABS */}
      <section className="border-b border-[var(--border-default)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div role="tablist" aria-label={t('shop.tabReviews')} className="flex items-center gap-2">
            <Button
              type="button"
              role="tab"
              aria-selected={activeTab === 'products'}
              variant={activeTab === 'products' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('products')}
              className="rounded-xl font-bold tabular-nums"
            >
              <Package className="size-3.5" aria-hidden="true" />
              <span>{t('shop.tabProducts', { count: totalProducts })}</span>
            </Button>

            <Button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reviews'}
              variant={activeTab === 'reviews' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('reviews')}
              className="rounded-xl font-bold"
            >
              <Sparkles className="size-3.5 text-amber-400" aria-hidden="true" />
              <span>{t('shop.tabReviews')}</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:gap-6">
            <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Store className="size-3.5 text-[var(--color-success)]" aria-hidden="true" />
              <span>{t('shop.verifiedLabel')}</span>
              <strong className="text-[var(--color-success)]">{t('shop.verifiedValue')}</strong>
            </div>

            <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <ShieldCheck className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
              <span>{t('shop.protectionLabel')}</span>
              <strong className="text-[var(--color-primary)]">{t('shop.protectionValue')}</strong>
            </div>

            <Link
              to="/search"
              className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[var(--color-primary)] transition hover:underline sm:min-h-0"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>{t('shop.browseMarketplace')}</span>
            </Link>
          </div>
        </div>
      </section>

      {activeTab === 'products' ? (
        <ShopProductGrid
          products={products}
          totalProducts={totalProducts}
          search={productSearchInput}
          onSearchChange={(value) => {
            setProductSearchInput(value);
            setPage(1);
          }}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          onAddToCart={handleAddToCart}
        />
      ) : (
        <ShopReviewsSection shop={shop} />
      )}
    </div>
  );
};

export default ShopDetailPage;
