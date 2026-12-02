import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ChevronRight,
  Award,
  MapPin,
  ShieldCheck,
  Clock,
  Share2,
  MessageCircle,
  Flag,
} from 'lucide-react';
import type { ShopListItem } from '@/features/catalog/services/products.service';
import { SafeImage } from '../common/SafeImage';
import ReportModal from '../report/ReportModal';

interface ShopHeaderProps {
  shop: ShopListItem;
  onShare: () => void;
  onContact: () => void;
  onReported?: (msg: string) => void;
}

export const ShopHeader: React.FC<ShopHeaderProps> = ({ shop, onShare, onContact, onReported }) => {
  const { t } = useTranslation('guest');
  const [showReportModal, setShowReportModal] = useState(false);

  // Shop Avatar is completely separate from Seller personal Avatar
  const shopLogoUrl = shop.avatarUrl;

  const getTrustBadge = (trustLevel: string) => {
    const level = (trustLevel || '').toUpperCase();
    if (level === 'DIAMOND') {
      return {
        label: t('product.trustDiamond'),
        color: 'bg-sky-500/20 text-sky-100 border-sky-300/35',
      };
    }
    if (level === 'PLATINUM') {
      return {
        label: t('product.trustPlatinum'),
        color: 'bg-white/15 text-white border-white/30',
      };
    }
    if (level === 'GOLD') {
      return {
        label: t('shop.trustGoldLabel'),
        color: 'bg-amber-400/20 text-amber-100 border-amber-300/35',
      };
    }
    return {
      label: t('shop.trustPartnerLabel'),
      color: 'bg-white/15 text-white border-white/25',
    };
  };

  const badge = getTrustBadge(shop.trustLevel);

  return (
    <section className="relative overflow-hidden border-b border-[var(--border-default)] bg-[#1c3973] text-white dark:bg-slate-900">
      <div className="relative z-10 mx-auto max-w-screen-2xl px-6 py-9">
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-blue-200">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center transition hover:text-white sm:min-h-0"
          >
            {t('shop.breadcrumbHome')}
          </Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <Link
            to="/search"
            className="inline-flex min-h-11 items-center transition hover:text-white sm:min-h-0"
          >
            {t('shop.breadcrumbShops')}
          </Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span className="font-semibold text-white">{shop.name}</span>
        </div>

        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-5 sm:items-center">
            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-blue-200 bg-[var(--bg-surface)] text-2xl font-black text-[var(--color-primary)] shadow-md sm:size-22 sm:text-3xl">
              {shopLogoUrl ? (
                <SafeImage
                  src={shopLogoUrl}
                  alt={shop.name}
                  aspectRatio="square"
                  containerClassName="h-full w-full"
                />
              ) : (
                <span>
                  {(shop.name || t('shop.avatarFallbackInitial')).charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {shop.name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-bold ${badge.color}`}
                >
                  <Award className="size-3.5" aria-hidden="true" />
                  {badge.label}
                </span>
                {shop.isSellerActive && (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    {t('product.online')}
                  </span>
                )}
              </div>

              <p className="mb-2 text-xs font-medium text-blue-100">
                {t('shop.ownerLabel')}{' '}
                <span className="font-semibold text-white">{shop.sellerFullName}</span>
              </p>

              {shop.description && (
                <p className="mb-2.5 line-clamp-2 max-w-xl text-xs text-blue-100/90">
                  {shop.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs text-blue-100">
                {shop.address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-blue-200" aria-hidden="true" />
                    {shop.address.district ? `${shop.address.district}, ` : ''}
                    {shop.address.city || t('shop.defaultCountry')}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-blue-200" aria-hidden="true" />
                  {t('shop.reputationScore')}{' '}
                  <strong className="tabular-nums text-white">{shop.reputationScore}/100</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5 text-blue-200" aria-hidden="true" />
                  {t('shop.responseRate')} <strong className="tabular-nums text-white">99%</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
            <button
              type="button"
              onClick={onShare}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-9"
            >
              <Share2 className="size-3.5" aria-hidden="true" />
              <span>{t('shop.share')}</span>
            </button>
            <button
              type="button"
              onClick={onContact}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-9"
            >
              <MessageCircle className="size-3.5" aria-hidden="true" />
              <span>{t('shop.contactShop')}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-blue-100 transition hover:bg-red-500/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-9"
              title={t('product.reportShopTitle')}
            >
              <Flag className="size-3.5" aria-hidden="true" />
              <span>{t('product.reportShop')}</span>
            </button>
          </div>
        </div>
      </div>

      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        targetType="SHOP"
        targetId={shop.id}
        targetName={shop.name}
        onReported={onReported}
      />
    </section>
  );
};

export default ShopHeader;
