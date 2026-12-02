import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Truck, Zap, Gavel, ShieldCheck, Tag, WalletCards } from 'lucide-react';
import {
  HomeBenefit,
  HomeCountdown,
  HomeFlashSaleCard,
  HomeHeroBanner,
  HomeLiveAuction,
  HomeRecommendationsSection,
  HomeTrendingSection,
} from '../../components/home';
import { HOME_TRENDING_LIMIT } from '../../constants/trending';
import { getEventBannersApi } from '@/features/catalog/services/banners.service';
import {
  getRecommendationsApi,
  getProductsCatalog,
  getTrendingProducts,
  type RecommendedProduct,
  type TrendingProductItem,
} from '@/features/catalog/services/products.service';
import { AuctionStatus } from '@nexus/contracts';
import { getAuctionsApi, type AuctionEntity } from '@/features/auction/services/auction.service';
import type { HomeHeroSlide, HomeProduct } from '../../components/home/home.types';

function HomePage() {
  const { t } = useTranslation('guest');
  const [banners, setBanners] = useState<HomeHeroSlide[]>([]);
  const [isLoadingBanners, setIsLoadingBanners] = useState(true);

  const [recommendations, setRecommendations] = useState<RecommendedProduct[]>([]);
  const [isPersonalized, setIsPersonalized] = useState(false);
  const [isLoadingRecs, setIsLoadingRecs] = useState(true);

  const [liveAuctions, setLiveAuctions] = useState<AuctionEntity[]>([]);
  const [isLoadingAuctions, setIsLoadingAuctions] = useState(true);
  const [flashProducts, setFlashProducts] = useState<HomeProduct[]>([]);
  const [flashSaleEndsAt, setFlashSaleEndsAt] = useState<string | null>(null);
  const [trendingProducts, setTrendingProducts] = useState<TrendingProductItem[]>([]);
  const [isLoadingTrending, setIsLoadingTrending] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoadingBanners(true);
    void getEventBannersApi()
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          const apiSlides: HomeHeroSlide[] = data.map((b) => ({
            id: b.id,
            title: b.title,
            image: b.imageUrl,
            targetUrl: b.targetUrl || '/search',
            isFullBanner: true,
          }));
          setBanners(apiSlides);
        } else if (isMounted) {
          setBanners([]);
        }
      })
      .catch(() => {
        if (isMounted) setBanners([]);
      })
      .finally(() => {
        if (isMounted) setIsLoadingBanners(false);
      });

    // Fetch personalized product recommendations based on buyer cart & purchase history
    setIsLoadingRecs(true);
    void getRecommendationsApi(12)
      .then((res) => {
        if (isMounted) {
          setRecommendations(res.items || []);
          setIsPersonalized(Boolean(res.personalized));
        }
      })
      .catch(() => {
        if (isMounted) {
          setRecommendations([]);
          setIsPersonalized(false);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingRecs(false);
      });

    // Prioritize loading currently ACTIVE/EXTENDED auction sessions.
    // If no live sessions exist, load SCHEDULED sessions so buyers can track upcoming auctions.
    setIsLoadingAuctions(true);
    void (async () => {
      try {
        const results = await Promise.allSettled([
          getAuctionsApi({ limit: 3, status: AuctionStatus.ACTIVE }),
          getAuctionsApi({ limit: 3, status: AuctionStatus.EXTENDED }),
        ]);
        const live = results
          .flatMap((result) => (result.status === 'fulfilled' ? result.value.items : []))
          .sort((a, b) => Date.parse(a.endTime) - Date.parse(b.endTime));
        if (isMounted && live.length > 0) {
          setLiveAuctions(live.slice(0, 3));
          return;
        }
        const schedRes = await getAuctionsApi({ limit: 3, status: AuctionStatus.SCHEDULED });
        if (isMounted && schedRes?.items && schedRes.items.length > 0) {
          setLiveAuctions(schedRes.items);
        }
      } catch (err: unknown) {
        console.warn('Unable to load auction list from API:', err);
      } finally {
        if (isMounted) setIsLoadingAuctions(false);
      }
    })();

    // Fetch trending products from API
    setIsLoadingTrending(true);
    void getTrendingProducts(HOME_TRENDING_LIMIT)
      .then((res) => {
        if (isMounted && res?.items) {
          setTrendingProducts(res.items);
        }
      })
      .catch((err) => {
        console.warn('Unable to load trending products:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingTrending(false);
      });

    // Flash Sale shows products that are actually discounted.
    //
    // It used to take the four newest products and invent the rest: an
    // `oldPrice` 15% above the real price, a 12% discount badge, a rating of 5
    // for anything unreviewed, and a "sold" count derived from the position in
    // the list. When the request returned nothing it showed four hardcoded
    // products that do not exist in the catalogue, with links to slugs that go
    // nowhere. A shopper could not tell any of it from a real offer.
    void getProductsCatalog({ limit: 12, sortBy: 'newest' })
      .then((items) => {
        if (!isMounted) return;
        const onSale = (items ?? [])
          .filter((product) => typeof product.discount === 'number' && product.discount > 0)
          .slice(0, 4);
        setFlashProducts(
          onSale.map<HomeProduct>((product) => ({
            id: product.id,
            name: product.name,
            price: product.price,
            oldPrice: product.originalPrice,
            image: product.images?.[0] || '',
            discount: product.discount,
            rating: product.rating,
            sold: product.soldCount,
          })),
        );
        // The countdown runs to the first of these discounts to end.
        const ends = onSale
          .map((product) => product.saleInfo?.endAt)
          .filter((value): value is string => Boolean(value))
          .sort();
        setFlashSaleEndsAt(ends[0] ?? null);
      })
      .catch((error: unknown) => {
        console.warn('Unable to load discounted products:', error);
        if (isMounted) {
          setFlashProducts([]);
          setFlashSaleEndsAt(null);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="storefront-container py-5 sm:py-7">
      <HomeHeroBanner slides={banners} loading={isLoadingBanners} />

      <section className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="nexus-panel p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {t('home.freeShippingTag')}
              </p>
              <h2 className="mt-2 text-[18px] font-semibold text-[var(--text-primary)]">
                {t('home.freeShippingTitle')}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/12 text-[var(--color-success)]">
              <Truck size={22} strokeWidth={1.75} aria-hidden="true" />
            </div>
          </div>

          <p className="mt-3 text-sm text-[var(--text-secondary)]">{t('home.freeShippingDesc')}</p>

          <Link
            to="/search"
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-primary)] hover:underline sm:min-h-0"
          >
            {t('home.claimCode')}
          </Link>
        </div>

        <div className="nexus-panel p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {t('home.escrowTag')}
              </p>
              <h2 className="mt-2 text-[18px] font-semibold text-[var(--text-primary)]">
                {t('home.payosGiftTitle')}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/12 text-[var(--color-warning)]">
              <WalletCards size={22} strokeWidth={1.75} aria-hidden="true" />
            </div>
          </div>

          <p className="mt-3 text-sm text-[var(--text-secondary)]">{t('home.payosGiftDesc')}</p>

          <Link
            to="/buyer/wallet"
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-primary)] hover:underline sm:min-h-0"
          >
            {t('home.explore')}
          </Link>
        </div>
      </section>

      <section className="mt-4 rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <HomeBenefit
            icon={<Truck size={20} strokeWidth={1.75} aria-hidden="true" />}
            title={t('home.benefits.freeship')}
          />
          <HomeBenefit
            icon={<Zap size={20} strokeWidth={1.75} aria-hidden="true" />}
            title={t('home.benefits.flashSale')}
          />
          <HomeBenefit
            icon={<Gavel size={20} strokeWidth={1.75} aria-hidden="true" />}
            title={t('home.benefits.liveAuction')}
          />
          <HomeBenefit
            icon={<ShieldCheck size={20} strokeWidth={1.75} aria-hidden="true" />}
            title={t('home.benefits.mall')}
          />
          <HomeBenefit
            icon={<Tag size={20} strokeWidth={1.75} aria-hidden="true" />}
            title={t('home.benefits.loyalty')}
          />
          <HomeBenefit
            icon={<WalletCards size={20} strokeWidth={1.75} aria-hidden="true" />}
            title={t('home.benefits.payosRefund')}
          />
        </div>
      </section>

      {/* No discounts, no section: an empty Flash Sale is better than a made-up one. */}
      {flashProducts.length > 0 && (
        <section className="nexus-panel mt-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="flex items-center gap-1.5 text-[16px] font-semibold uppercase tracking-[0.08em] text-[var(--color-primary)]">
                <Zap size={18} strokeWidth={1.75} aria-hidden="true" /> {t('home.flashSale.title')}
              </h2>

              <HomeCountdown endsAt={flashSaleEndsAt} />
            </div>

            <Link
              to="/search?onSale=true"
              className="inline-flex min-h-11 items-center text-xs font-semibold text-[var(--color-primary)] hover:underline sm:min-h-0"
            >
              {t('home.viewAllPromos')}
            </Link>
          </div>

          <div className="storefront-product-grid mt-5">
            {flashProducts.map((product) => (
              <HomeFlashSaleCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <HomeLiveAuction auctions={liveAuctions} isLoading={isLoadingAuctions} />

      {/* BEST-SELLING TRENDING PRODUCTS */}
      <HomeTrendingSection products={trendingProducts} isLoading={isLoadingTrending} />

      {/* PERSONALIZED PRODUCT RECOMMENDATIONS */}
      <HomeRecommendationsSection
        products={recommendations}
        isPersonalized={isPersonalized}
        isLoading={isLoadingRecs}
      />
    </main>
  );
}

export default HomePage;
