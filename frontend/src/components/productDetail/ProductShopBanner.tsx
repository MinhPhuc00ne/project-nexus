import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MessageSquare, Store, Award, Star, Flag } from 'lucide-react';
import type { ProductDetail } from '@/features/catalog/types/product.types';
import type { ShopProfile } from '@/features/catalog/types/shop.types';
import { getShopDetail } from '@/features/catalog/services/shops';
import { Button } from '@/components/ui/button';
import { getStoredToken } from '@/features/auth/services/auth';
import { SafeImage } from '../common/SafeImage';
import ReportModal from '../report/ReportModal';

interface ProductShopBannerProps {
  product: ProductDetail;
  onReported?: (msg: string) => void;
}

export const ProductShopBanner: React.FC<ProductShopBannerProps> = ({ product, onReported }) => {
  const { t } = useTranslation('guest');
  const navigate = useNavigate();
  const location = useLocation();
  const [shopProfile, setShopProfile] = useState<ShopProfile | null>(null);
  const [showReportShopModal, setShowReportShopModal] = useState(false);

  const formatJoinDate = (dateString?: string): string => {
    if (!dateString) return t('product.joinedRecently');
    const diffDays = Math.floor(
      (Date.now() - new Date(dateString).getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diffDays < 1) return t('product.joinedToday');
    if (diffDays < 30) return t('product.joinedDaysAgo', { count: diffDays });
    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths < 12) return t('product.joinedMonthsAgo', { count: diffMonths });
    return t('product.joinedYearsAgo', { count: Math.floor(diffMonths / 12) });
  };

  const formatTrustLevel = (level?: string): string => {
    const upper = (level || '').toUpperCase();
    if (upper === 'DIAMOND') return t('product.trustDiamond');
    if (upper === 'PLATINUM') return t('product.trustPlatinum');
    if (upper === 'GOLD') return t('product.trustGold');
    if (upper === 'SILVER') return t('product.trustSilver');
    if (upper === 'BRONZE') return t('product.trustBronze');
    return t('product.trustVerified');
  };

  const fallbackShop = product.shop;
  const sellerId = fallbackShop?.id;
  useEffect(() => {
    if (!sellerId) return;
    let cancelled = false;
    void getShopDetail(sellerId)
      .then((res) => {
        if (!cancelled && res?.shop) setShopProfile(res.shop);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sellerId]);

  const shopName = shopProfile?.name || fallbackShop?.name || t('product.defaultShopName');
  // Shop avatar is completely independent from Seller personal avatar
  const shopAvatarUrl = shopProfile?.avatarUrl ?? fallbackShop?.avatarUrl;
  const isOnline = Boolean(shopProfile?.isSellerActive ?? fallbackShop?.isSellerActive);
  const totalReviews = shopProfile?.stats?.totalReviews ?? product.reviewsCount ?? 0;
  const totalProducts = shopProfile?.stats?.totalProducts ?? 1;
  const trustScore = shopProfile?.reputationScore ?? fallbackShop?.trustScore ?? 100;
  const trustLevel = shopProfile?.trustLevel ?? fallbackShop?.trustLevel;

  const handleOpenChat = () => {
    if (!getStoredToken()) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    window.dispatchEvent(
      new CustomEvent('nexus:open-chat', {
        detail: { sellerId: sellerId || shopProfile?.id, shopName },
      }),
    );
  };

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        {/* Left: Shop Logo + Name + Action buttons */}
        <div className="flex min-w-0 items-center gap-4 border-[var(--border-default)] lg:min-w-[300px] lg:border-r lg:pr-8">
          <div className="relative shrink-0">
            <div className="flex size-16 items-center justify-center overflow-hidden rounded-lg border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10">
              {shopAvatarUrl ? (
                <SafeImage
                  src={shopAvatarUrl}
                  alt={shopName}
                  aspectRatio="square"
                  loading="lazy"
                  containerClassName="h-full w-full"
                />
              ) : (
                <span className="text-xl font-bold text-[var(--color-primary)]">
                  {shopName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <span
              className={`absolute -bottom-1 -right-1 size-3.5 rounded-full border-2 border-[var(--bg-surface)] ${
                isOnline ? 'bg-[var(--color-success)]' : 'bg-[var(--text-muted)]'
              }`}
              title={isOnline ? t('product.online') : t('product.offline')}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
              {sellerId ? (
                <Link
                  to={`/shop/${sellerId}`}
                  className="transition hover:text-[var(--color-primary)]"
                >
                  {shopName}
                </Link>
              ) : (
                shopName
              )}
            </h3>
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
              <span
                className={`size-1.5 rounded-full ${
                  isOnline ? 'bg-[var(--color-success)]' : 'bg-[var(--text-muted)]'
                }`}
              />
              {isOnline ? t('product.shopActive') : t('product.shopOffline')}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="button" size="sm" onClick={handleOpenChat}>
                <MessageSquare size={13} aria-hidden="true" />
                <span>{t('product.chatNow')}</span>
              </Button>

              {sellerId ? (
                <Link
                  to={`/shop/${sellerId}`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] transition hover:bg-[var(--color-primary)]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-8"
                >
                  <Store size={13} aria-hidden="true" />
                  <span>{t('product.viewShop')}</span>
                </Link>
              ) : (
                <span className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] sm:min-h-8">
                  <Store size={13} aria-hidden="true" />
                  <span>{t('product.viewShop')}</span>
                </span>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowReportShopModal(true)}
                className="text-[var(--text-secondary)] hover:border-[var(--color-danger)]/40 hover:text-[var(--color-danger)]"
                title={t('product.reportShopTitle')}
              >
                <Flag size={12} aria-hidden="true" />
                <span>{t('product.reportShop')}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Right: Shop stats grid */}
        <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-3">
          <div className="space-y-0.5">
            <span className="text-[var(--text-secondary)]">{t('product.shopReviewsLabel')}</span>
            <p className="flex items-center gap-1 font-bold tabular-nums text-[var(--color-primary)]">
              <Star
                size={12}
                className="fill-[var(--color-primary)] text-[var(--color-primary)]"
                aria-hidden="true"
              />
              <span>{t('product.shopReviewsCount', { count: totalReviews })}</span>
            </p>
          </div>

          <div className="space-y-0.5">
            <span className="text-[var(--text-secondary)]">{t('product.responseRateLabel')}</span>
            <p className="font-bold tabular-nums text-[var(--color-primary)]">
              {isOnline ? '99%' : t('product.waitingResponse')}
            </p>
          </div>

          <div className="space-y-0.5">
            <span className="text-[var(--text-secondary)]">{t('product.joinedLabel')}</span>
            <p className="font-bold text-[var(--text-primary)]">
              {formatJoinDate(shopProfile?.createdAt)}
            </p>
          </div>

          <div className="space-y-0.5">
            <span className="text-[var(--text-secondary)]">{t('product.productsLabel')}</span>
            <p className="font-bold tabular-nums text-[var(--color-primary)]">{totalProducts}</p>
          </div>

          <div className="space-y-0.5">
            <span className="text-[var(--text-secondary)]">{t('product.responseTimeLabel')}</span>
            <p className="font-bold text-[var(--text-primary)]">
              {isOnline ? t('product.withinMinutes') : t('product.withinHours')}
            </p>
          </div>

          <div className="space-y-0.5">
            <span className="text-[var(--text-secondary)]">{t('product.reputationLabel')}</span>
            <p className="flex items-center gap-1 font-bold tabular-nums text-[var(--color-primary)]">
              <Award size={13} aria-hidden="true" />
              <span>
                {trustScore} ({formatTrustLevel(trustLevel)})
              </span>
            </p>
          </div>
        </div>
      </div>

      <ReportModal
        isOpen={showReportShopModal}
        onClose={() => setShowReportShopModal(false)}
        targetType="SHOP"
        targetId={sellerId || shopName}
        targetName={shopName}
        onReported={onReported}
      />
    </div>
  );
};

export default ProductShopBanner;
