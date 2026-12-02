import { useCallback, useEffect, useState } from 'react';
import { Role } from '@nexus/contracts';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft as ArrowLeftOutlined, ShoppingCart as ShoppingCartOutlined } from 'lucide-react';
import { Star, Tag, Heart, Flag, Zap, Check, Flame } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { getProductByIdAsync } from '@/features/catalog/services/products.service';
import type { ProductDetail } from '@/features/catalog/types/product.types';
import { addToCart, fetchCart, type CartItem } from '@/features/cart/services/cart';
import { getStoredToken } from '@/features/auth/services/auth';
import { useAuth } from '../../contexts/AuthContext';
import {
  addBuyerWishlistItem,
  getBuyerWishlistIds,
  removeBuyerWishlistItem,
} from '@/features/wishlist/services/wishlist.service';
import ProductImageGallery from '../../components/productDetail/ProductImageGallery';
import ProductShopBanner from '../../components/productDetail/ProductShopBanner';
import ProductInfoTabs from '../../components/productDetail/ProductInfoTabs';
import RelatedProductsSection from '../../components/productDetail/RelatedProductsSection';
import useProductResource from '../../components/productDetail/useProductResource';
import ReportModal from '../../components/report/ReportModal';
import CheckoutModal from '../../components/cart/CheckoutModal';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '@/lib/apiErrors';
import { recordBuyerProductView } from '../../utils/buyerProductInterest';

async function buildBuyNowCartItem(
  product: ProductDetail,
  displayNameWithOptions: string,
  quantity: number,
): Promise<CartItem> {
  const cart = await fetchCart({ force: true });
  const cartItem = cart.find(
    (item) =>
      String(item.productId) === String(product.id) || String(item.id) === String(product.id),
  );
  if (cartItem) {
    return { ...cartItem, qty: quantity, selected: true };
  }
  return {
    id: product.id,
    productId: product.id,
    name: displayNameWithOptions,
    price: product.price,
    formattedPrice: product.formattedPrice,
    img: product.images[0] || '',
    qty: quantity,
    shopName: product.shop.name,
    brand: product.brand,
    selected: true,
  };
}

export default function ProductDetailPage() {
  const { t } = useTranslation('guest');
  const { id = '' } = useParams<{ id: string }>();
  const load = useCallback(() => getProductByIdAsync(id), [id]);
  const { data: product, loading, error, retry } = useProductResource(load);
  if (loading) {
    return (
      <main className="min-h-screen bg-[var(--bg-canvas)] py-6" aria-busy="true">
        <div className="mx-auto max-w-[1280px] space-y-6 px-4">
          <Skeleton variant="text" className="h-4 w-64" />
          <div className="grid gap-8 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <Skeleton className="aspect-square w-full rounded-2xl" />
              <div className="flex gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="size-20 shrink-0 rounded-xl" />
                ))}
              </div>
            </div>
            <div className="space-y-5 lg:col-span-7">
              <Skeleton variant="text" className="h-8 w-3/4" />
              <Skeleton variant="text" className="h-4 w-1/2" />
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton variant="text" lines={3} />
              <div className="flex gap-3 pt-2">
                <Skeleton className="h-11 w-40 rounded-lg" />
                <Skeleton className="h-11 w-36 rounded-lg" />
                <Skeleton className="size-11 rounded-lg" />
              </div>
            </div>
          </div>
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
      </main>
    );
  }
  if (error || !product) {
    return (
      <main className="min-h-[70vh] bg-[var(--bg-canvas)] px-4 py-12">
        <div className="mx-auto max-w-xl" role="alert">
          <EmptyState
            title={t('product.loadErrorTitle')}
            description={error || t('product.notFound')}
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Button type="button" onClick={retry}>
                  {t('product.retry')}
                </Button>
                <Link
                  to="/"
                  className="inline-flex h-10 min-h-11 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10"
                >
                  {t('product.backHome')}
                </Link>
              </div>
            }
          />
        </div>
      </main>
    );
  }
  return <ProductContent key={product.id} product={product} />;
}

function ProductContent({ product }: { product: ProductDetail }) {
  const { t } = useTranslation('guest');
  const { user } = useAuth();
  const globalToast = useToast();
  const navigate = useNavigate();
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReportProductModal, setShowReportProductModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [checkoutItems, setCheckoutItems] = useState<CartItem[]>([]);
  const [isInWishlist, setIsInWishlist] = useState(false);

  const optionGroups = Array.isArray(product.options)
    ? product.options.filter((g) => g.name && g.values.length > 0)
    : [];

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const grp of optionGroups) {
      if (grp.values[0]) initial[grp.name] = grp.values[0];
    }
    return initial;
  });

  const canBuy = product.stock > 0;

  useEffect(() => {
    let cancelled = false;
    getBuyerWishlistIds()
      .then((ids) => {
        if (!cancelled) setIsInWishlist(ids.includes(product.id));
      })
      .catch((error: unknown) => {
        // A wishlist that cannot be read is not worth interrupting the page for;
        // the heart stays empty and saving still works.
        console.error('Unable to read the wishlist:', error);
      });
    return () => {
      cancelled = true;
    };
  }, [product.id, user?.id]);

  useEffect(() => {
    if (user?.role !== Role.BUYER || !product.category?.id) return;
    try {
      recordBuyerProductView(user.id, { id: product.id, categoryId: product.category.id });
    } catch (error) {
      console.error('Unable to save Buyer product interest:', error);
      globalToast.error(t('product.interestSaveFailed'));
    }
  }, [globalToast, product.category?.id, product.id, t, user?.id, user?.role]);

  const toggleWishlist = async () => {
    // Saving is a write to the account now, not to this browser, so the heart
    // follows what the server accepted rather than being set hopefully.
    try {
      if (isInWishlist) {
        await removeBuyerWishlistItem(product.id);
        setIsInWishlist(false);
        globalToast.success(t('product.wishlistRemoved'));
      } else {
        await addBuyerWishlistItem({
          id: product.id,
          name: product.name,
          price: product.price,
          img: product.images[0] || '',
          shopName: product.shop.name,
          category: product.categoryName,
          inStock: product.stock > 0,
        });
        setIsInWishlist(true);
        globalToast.success(t('product.wishlistAdded'));
      }
    } catch (error) {
      console.error('Unable to update the wishlist:', error);
      globalToast.error(toUserErrorMessage(error, t('product.wishlistFailed')));
    }
  };

  async function add(buyNow: boolean) {
    if (!canBuy || quantity < 1 || quantity > product.stock || isSubmitting) return;

    if (buyNow && !getStoredToken()) {
      navigate('/login', { state: { from: `/product/${product.id}` } });
      return;
    }

    for (const grp of optionGroups) {
      if (!selectedOptions[grp.name]) {
        globalToast.error(t('product.selectOptionError', { name: grp.name }));
        return;
      }
    }

    const optionSummary = optionGroups
      .map((g) => `${g.name}: ${selectedOptions[g.name]}`)
      .join(', ');
    const displayNameWithOptions = optionSummary
      ? `${product.name} (${optionSummary})`
      : product.name;

    setIsSubmitting(true);
    try {
      await addToCart(
        {
          id: product.id,
          productId: product.id,
          name: displayNameWithOptions,
          price: product.price,
          formattedPrice: product.formattedPrice,
          img: product.images[0] || '',
          shopName: product.shop.name,
          brand: product.brand,
          selections: selectedOptions,
        },
        quantity,
      );
      if (buyNow) {
        const directItem = await buildBuyNowCartItem(product, displayNameWithOptions, quantity);
        setCheckoutItems([directItem]);
        setShowCheckoutModal(true);
      } else {
        globalToast.success(
          t('product.addedToCartToast', {
            count: quantity,
            options: optionSummary ? ` [${optionSummary}]` : '',
          }),
        );
      }
    } catch (err: unknown) {
      globalToast.error(toUserErrorMessage(err, t('product.addToCartFailed')));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] py-6 text-[var(--text-primary)]">
      <div className="storefront-container space-y-6">
        <nav
          aria-label={t('product.breadcrumbAria')}
          className="flex flex-wrap items-center gap-2 text-sm text-[var(--text-secondary)]"
        >
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-1.5 font-medium text-[var(--color-primary)] hover:underline sm:min-h-0"
          >
            <ArrowLeftOutlined size={16} strokeWidth={1.75} aria-hidden="true" />{' '}
            {t('product.breadcrumbHome')}
          </Link>
          <span aria-hidden="true">/</span>
          <span>{product.categoryName || t('product.breadcrumbProductFallback')}</span>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-[var(--text-primary)]">{product.name}</span>
        </nav>

        <section className="grid min-w-0 gap-5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs sm:gap-8 sm:p-6 lg:grid-cols-12">
          <ProductImageGallery
            product={product}
            selectedImgIdx={selectedImgIdx}
            onSelectImage={setSelectedImgIdx}
          />
          <div className="min-w-0 space-y-5 lg:col-span-7">
            <div>
              <div className="flex items-start justify-between gap-3">
                <h1 className="min-w-0 break-words text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
                  {product.name}
                </h1>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowReportProductModal(true)}
                  className="shrink-0 text-[var(--text-secondary)] hover:border-[var(--color-danger)]/40 hover:text-[var(--color-danger)]"
                  title={t('product.reportProductTitle')}
                >
                  <Flag size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>{t('product.reportProduct')}</span>
                </Button>
              </div>

              {/* Rating summary under title */}
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs tabular-nums">
                {(product.reviewsCount ?? 0) > 0 ? (
                  <div className="flex items-center gap-1 font-bold text-[var(--color-primary)]">
                    <span className="underline">
                      {product.rating ? product.rating.toFixed(1) : '0.0'}
                    </span>
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={12}
                          aria-hidden="true"
                          className={
                            s <= Math.round(product.rating ?? 0)
                              ? 'fill-[var(--color-primary)] text-[var(--color-primary)]'
                              : 'fill-[var(--border-default)] text-[var(--border-default)]'
                          }
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <span className="font-medium text-[var(--text-muted)]">
                    {t('product.noReviewsYet')}
                  </span>
                )}
                <span className="text-[var(--border-strong)]" aria-hidden="true">
                  |
                </span>
                <span className="text-[var(--text-secondary)]">
                  <strong className="tabular-nums text-[var(--text-primary)]">
                    {product.reviewsCount ?? 0}
                  </strong>{' '}
                  {t('product.reviewsCountLabel')}
                </span>
                <span className="text-[var(--border-strong)]" aria-hidden="true">
                  |
                </span>
                <span className="text-[var(--text-secondary)]">
                  {t('product.soldLabel')}{' '}
                  <strong className="tabular-nums text-[var(--text-primary)]">
                    {product.soldCount ?? 0}
                  </strong>
                </span>
                {product.isTrending && (
                  <Badge variant="warning" size="md" className="gap-1">
                    <Flame size={12} aria-hidden="true" />
                    {t('product.trendingBadge')}
                  </Badge>
                )}
              </div>
            </div>

            {/* Price & Sale Banner */}
            <div className="space-y-1.5 rounded-lg border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/8 p-4">
              {product.discount && product.discount > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--color-primary)] px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                    <Zap size={12} aria-hidden="true" />
                    {product.saleLabel || t('product.flashSaleFallback')} -{product.discount}%
                  </span>
                  <span className="text-xs font-medium text-[var(--color-primary)]">
                    {t('product.shopPromoApplying')}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-extrabold tabular-nums text-[var(--color-primary)]">
                  {product.formattedPrice}
                </span>
                {product.formattedOldPrice && (
                  <span className="text-sm font-medium tabular-nums text-[var(--text-muted)] line-through">
                    {product.formattedOldPrice}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-medium text-[var(--text-secondary)]">
                  {t('product.categoryLabel')}
                </span>
                {product.category?.id ? (
                  <Link
                    to={`/search?categoryId=${product.category.id}&categoryName=${encodeURIComponent(product.category.name)}`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--color-primary)] transition hover:bg-[var(--color-primary)]/15 sm:min-h-0"
                  >
                    <Tag size={13} aria-hidden="true" />
                    {product.category?.parent?.name
                      ? `${product.category.parent.name} › ${product.category.name}`
                      : product.categoryName || t('product.uncategorized')}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">
                    <Tag size={13} aria-hidden="true" />
                    {product.categoryName || t('product.uncategorized')}
                  </span>
                )}
              </div>
              <p
                className={`text-xs font-semibold tabular-nums ${
                  canBuy ? 'text-[var(--color-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {canBuy
                  ? t('product.inStockDetailed', { count: product.stock })
                  : t('product.temporarilyOutOfStock')}
              </p>
            </div>

            {/* Product Variants / Options */}
            {optionGroups.length > 0 && (
              <div className="space-y-3.5 border-y border-[var(--border-default)] py-4">
                {optionGroups.map((group) => (
                  <div key={group.id} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {group.name}:
                      </span>
                      {selectedOptions[group.name] && (
                        <span className="font-bold text-[var(--color-primary)]">
                          {t('product.selectedOption', { value: selectedOptions[group.name] })}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {group.values.map((val) => {
                        const isSelected = selectedOptions[group.name] === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setSelectedOptions((prev) => ({ ...prev, [group.name]: val }))
                            }
                            aria-pressed={isSelected}
                            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9 ${
                              isSelected
                                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/12 text-[var(--color-primary)] ring-1 ring-[var(--color-primary)]'
                                : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)] hover:bg-[var(--bg-elevated)]'
                            }`}
                          >
                            {isSelected && <Check size={12} aria-hidden="true" />}
                            <span>{val}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <FormField label={t('product.quantityLabel')} htmlFor="product-quantity">
              <Input
                id="product-quantity"
                type="number"
                min={1}
                max={product.stock}
                step={1}
                disabled={!canBuy || isSubmitting}
                value={quantity}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (Number.isInteger(next)) {
                    setQuantity(Math.max(1, Math.min(product.stock, next)));
                  }
                }}
                className="w-28 tabular-nums"
              />
            </FormField>

            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                loading={isSubmitting}
                disabled={!canBuy || isSubmitting}
                onClick={() => void add(false)}
                className="border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10"
              >
                <ShoppingCartOutlined size={16} strokeWidth={1.75} aria-hidden="true" />
                {isSubmitting ? t('product.addingToCart') : t('product.addToCart')}
              </Button>
              <Button
                type="button"
                size="lg"
                loading={isSubmitting}
                disabled={!canBuy || isSubmitting}
                onClick={() => void add(true)}
              >
                {t('product.buyNow')}
              </Button>
              <Button
                type="button"
                variant={isInWishlist ? 'secondary' : 'outline'}
                size="icon"
                onClick={toggleWishlist}
                aria-pressed={isInWishlist}
                title={isInWishlist ? t('product.removeFromWishlist') : t('product.addToWishlist')}
                aria-label={
                  isInWishlist ? t('product.removeFromWishlist') : t('product.addToWishlist')
                }
                className={`size-11 ${
                  isInWishlist
                    ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Heart
                  size={20}
                  className={
                    isInWishlist ? 'fill-[var(--color-primary)] text-[var(--color-primary)]' : ''
                  }
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>
        </section>

        <ProductShopBanner product={product} onReported={(msg) => globalToast.success(msg)} />
        <ProductInfoTabs product={product} />
        <RelatedProductsSection currentProductId={product.id} />
      </div>

      <ReportModal
        isOpen={showReportProductModal}
        onClose={() => setShowReportProductModal(false)}
        targetType="PRODUCT"
        targetId={product.id}
        targetName={product.name}
        onReported={(msg) => globalToast.success(msg)}
      />
      <CheckoutModal
        isOpen={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        selectedItems={checkoutItems}
        shippingFee={30000}
        grandTotal={product.price * quantity + 30000}
        showToast={(msg) => globalToast.success(msg)}
      />
    </main>
  );
}
