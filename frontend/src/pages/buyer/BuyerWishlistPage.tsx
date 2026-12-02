import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, Search, ShoppingBag, ShoppingCart, Tag, Trash2 } from 'lucide-react';
import { Button, Card, EmptyState, Input, Skeleton } from '@/components/ui';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import SafeImage, { DEFAULT_IMAGE_FALLBACK } from '@/components/common/SafeImage';
import { addToCart } from '@/features/cart/services/cart';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '@/lib/apiErrors';
import {
  getBuyerWishlist,
  removeBuyerWishlistItem,
  type WishlistItem,
} from '@/features/wishlist/services/wishlist.service';
import { formatCurrency } from '../../i18n/formatters';

export default function BuyerWishlistPage() {
  const { t, i18n } = useTranslation('buyer');
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [pendingRemoveItem, setPendingRemoveItem] = useState<WishlistItem | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const removingRef = useRef(false);
  const [addingItemId, setAddingItemId] = useState<string | null>(null);
  const [addingAll, setAddingAll] = useState(false);
  const addingAllRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    getBuyerWishlist()
      .then((list) => {
        if (!cancelled) setItems(list);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error('Unable to load the wishlist:', error);
        toast.error(toUserErrorMessage(error, t('wishlist.loadFailed')));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, t, toast]);

  const confirmRemoveItem = async () => {
    if (!pendingRemoveItem || removingRef.current || removingId) return;
    const id = pendingRemoveItem.id;
    removingRef.current = true;
    setRemovingId(id);
    try {
      setItems(await removeBuyerWishlistItem(id));
      setPendingRemoveItem(null);
      toast.success(t('wishlist.removedToast'));
    } catch (error) {
      console.error('Unable to remove the wishlist item:', error);
      toast.error(toUserErrorMessage(error, t('wishlist.removeFailed')));
    } finally {
      removingRef.current = false;
      setRemovingId(null);
    }
  };

  const addWishlistItemToCart = (item: WishlistItem) =>
    addToCart({
      id: item.id,
      name: item.name,
      price: item.price,
      formattedPrice: formatCurrency(item.price, i18n.language),
      img: item.img,
      shopName: item.shopName,
      selected: true,
      category: item.category,
    });

  const handleAddToCart = async (item: WishlistItem) => {
    if (!item.inStock) {
      toast.error(t('wishlist.outOfStockToast'));
      return;
    }
    if (addingItemId === item.id) return;
    setAddingItemId(item.id);
    try {
      await addWishlistItemToCart(item);
      toast.success(t('wishlist.addedToCartToast', { name: item.name.slice(0, 40) }));
    } catch (error) {
      console.error('Unable to add wishlist item to cart:', error);
      toast.error(toUserErrorMessage(error, t('wishlist.addToCartFailed')));
    } finally {
      setAddingItemId(null);
    }
  };

  const handleAddAllToCart = async () => {
    if (addingAll || addingAllRef.current) return;
    const availableItems = items.filter((item) => item.inStock);
    if (availableItems.length === 0) {
      toast.error(t('wishlist.outOfStockToast'));
      return;
    }
    addingAllRef.current = true;
    setAddingAll(true);
    try {
      const results = await Promise.allSettled(availableItems.map(addWishlistItemToCart));
      const addedCount = results.filter((result) => result.status === 'fulfilled').length;
      const failedResult = results.find(
        (result): result is PromiseRejectedResult => result.status === 'rejected',
      );
      if (addedCount > 0) toast.success(t('wishlist.addedAllToCartToast'));
      if (failedResult) {
        console.error('Unable to add all wishlist items to cart:', failedResult.reason);
        toast.error(toUserErrorMessage(failedResult.reason, t('wishlist.addToCartFailed')));
      }
    } finally {
      addingAllRef.current = false;
      setAddingAll(false);
    }
  };

  const filtered = items.filter(
    (i) =>
      !search ||
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.shopName.toLowerCase().includes(search.toLowerCase()),
  );

  const discountPct = (orig: number, price: number) => Math.round(((orig - price) / orig) * 100);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)]">
            <Heart size={18} className="text-rose-500" aria-hidden="true" />
            <span>{t('wishlist.title')}</span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
            {t('wishlist.savedCount', { count: items.length })}
          </p>
        </div>
        {items.length > 0 && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={addingAll}
            disabled={addingAll}
            onClick={() => void handleAddAllToCart()}
            className="bg-[var(--color-primary)]/12 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/20"
          >
            {!addingAll && <ShoppingCart size={13} aria-hidden="true" />}
            <span>{t('wishlist.addAllToCart')}</span>
          </Button>
        )}
      </div>

      {/* Search Input */}
      {items.length > 0 && (
        <div role="search">
          <Input
            type="search"
            aria-label={t('wishlist.searchPlaceholder')}
            placeholder={t('wishlist.searchPlaceholder')}
            leftIcon={<Search size={15} />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}

      {/* Grid */}
      {isLoading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label={t('wishlist.loading')}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <span className="sr-only">{t('wishlist.loading')}</span>
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx} className="overflow-hidden">
              <Skeleton variant="rectangular" className="aspect-square w-full rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton variant="text" className="h-3 w-1/3" />
                <Skeleton variant="text" className="h-4 w-5/6" />
                <Skeleton variant="text" className="h-5 w-1/2" />
                <Skeleton variant="rectangular" className="h-10 w-full rounded-xl" />
              </div>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Heart size={28} aria-hidden="true" />}
          title={search ? t('wishlist.emptySearchTitle') : t('wishlist.emptyTitle')}
          description={search ? t('wishlist.emptySearchDesc') : t('wishlist.emptyDesc')}
          action={
            search ? (
              <Button type="button" variant="outline" onClick={() => setSearch('')}>
                {t('wishlist.clearSearch')}
              </Button>
            ) : (
              <Link
                to="/search"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--color-primary-hover)] sm:min-h-10"
              >
                <ShoppingBag size={14} aria-hidden="true" />
                <span>{t('wishlist.exploreNow')}</span>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const hasDiscount = Boolean(item.originalPrice && item.originalPrice > item.price);
            const isAdding = addingItemId === item.id;
            return (
              <Card
                key={item.id}
                className="group relative flex flex-col overflow-hidden transition hover:border-[var(--border-strong)] hover:shadow-md"
              >
                {/* Image Area */}
                <div className="relative overflow-hidden bg-[var(--bg-elevated)]">
                  <SafeImage
                    src={item.img || DEFAULT_IMAGE_FALLBACK}
                    fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                    alt={item.name}
                    aspectRatio="square"
                    loading="lazy"
                    className="object-contain p-4 transition-transform duration-300 group-hover:scale-105"
                  />
                  {hasDiscount && (
                    <span className="absolute left-3 top-3 flex items-center gap-1 rounded-lg bg-[var(--color-danger)] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums shadow-sm">
                      <Tag size={10} aria-hidden="true" /> -
                      {discountPct(item.originalPrice!, item.price)}%
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPendingRemoveItem(item)}
                    className="absolute right-3 top-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]/90 text-[var(--text-muted)] shadow-sm transition hover:bg-red-500/12 hover:text-[var(--color-danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8 sm:min-w-8"
                    aria-label={t('wishlist.removeTitle')}
                    title={t('wishlist.removeTitle')}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>

                {/* Info Area */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div>
                    <p className="mb-1 text-[11px] font-medium text-[var(--text-muted)]">
                      {item.shopName}
                    </p>
                    <Link
                      to={`/product/${item.id}`}
                      className="line-clamp-2 text-xs font-bold leading-snug text-[var(--text-primary)] transition hover:text-[var(--color-primary)]"
                    >
                      {item.name}
                    </Link>
                  </div>

                  <div>
                    <div className="mb-3 flex items-baseline gap-2">
                      <span className="text-sm font-extrabold text-[#f24e1e] tabular-nums">
                        {formatCurrency(item.price, i18n.language)}
                      </span>
                      {hasDiscount && (
                        <span className="text-[11px] text-[var(--text-muted)] line-through tabular-nums">
                          {formatCurrency(item.originalPrice!, i18n.language)}
                        </span>
                      )}
                    </div>

                    <Button
                      type="button"
                      loading={isAdding}
                      disabled={!item.inStock || isAdding}
                      onClick={() => void handleAddToCart(item)}
                      variant={item.inStock ? 'default' : 'secondary'}
                      className="w-full"
                    >
                      {!isAdding && <ShoppingCart size={13} aria-hidden="true" />}
                      <span>
                        {item.inStock ? t('wishlist.addToCart') : t('wishlist.outOfStock')}
                      </span>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingRemoveItem)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !removingId) {
            setPendingRemoveItem(null);
          }
        }}
        title={t('wishlist.removeConfirmTitle')}
        description={t('wishlist.removeConfirmDesc', {
          name: pendingRemoveItem?.name ?? '',
        })}
        confirmLabel={t('wishlist.removeConfirmAction')}
        variant="destructive"
        loading={Boolean(removingId)}
        onConfirm={confirmRemoveItem}
      />
    </div>
  );
}
