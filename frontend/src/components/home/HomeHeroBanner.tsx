import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';
import type { HomeHeroSlide } from './home.types';

export interface HomeHeroBannerProps {
  slides?: HomeHeroSlide[];
  loading?: boolean;
}

export function HomeHeroBanner({ slides = [], loading = false }: HomeHeroBannerProps) {
  const { t } = useTranslation('guest');
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const fallbackPlatformSlides: HomeHeroSlide[] = [
    {
      badge: t('home.heroFallback.officialBadge'),
      title: t('home.heroFallback.title'),
      accent: t('home.heroFallback.accent'),
      description: t('home.heroFallback.description'),
      image: DEFAULT_IMAGE_FALLBACK,
      targetUrl: '/search',
      isFullBanner: false,
    },
  ];

  const activeSlides = slides.length > 0 ? slides : fallbackPlatformSlides;

  const showPreviousSlide = useCallback(
    () => setActiveSlide((current) => (current === 0 ? activeSlides.length - 1 : current - 1)),
    [activeSlides.length],
  );

  const showNextSlide = useCallback(
    () => setActiveSlide((current) => (current === activeSlides.length - 1 ? 0 : current + 1)),
    [activeSlides.length],
  );

  useEffect(() => {
    setActiveSlide(0);
  }, [slides.length]);

  useEffect(() => {
    if (activeSlides.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      showNextSlide();
    }, 5000);
    return () => clearInterval(interval);
  }, [activeSlides.length, isPaused, showNextSlide]);

  if (loading) {
    return (
      <section className="rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 sm:p-4">
        <div className="relative flex h-[300px] w-full items-center justify-center overflow-hidden rounded-[22px] border border-[var(--border-default)] bg-[var(--bg-surface)] sm:h-[380px] lg:h-[440px]">
          <Skeleton className="absolute inset-0 h-full w-full rounded-[22px]" />
          <div className="relative z-10 space-y-3 text-center">
            <Skeleton variant="text" className="mx-auto h-6 w-44 rounded-full sm:w-64" />
            <Skeleton variant="text" className="mx-auto h-4 w-60 rounded-full sm:w-96" />
          </div>
        </div>
      </section>
    );
  }

  const currentSlide = activeSlides[activeSlide] || activeSlides[0];

  return (
    <section className="rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 sm:p-4">
      <div
        className="relative h-[300px] w-full overflow-hidden rounded-[22px] border border-[var(--border-default)] bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--bg-surface)] to-[var(--bg-elevated)] shadow-md sm:h-[380px] lg:h-[440px]"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {currentSlide.isFullBanner || !currentSlide.description ? (
          <Link
            to={currentSlide.targetUrl || '/search'}
            className="group relative flex h-full w-full items-center justify-center overflow-hidden bg-slate-950"
          >
            {/* Ambient blur background matching banner colors to naturally fill container without blank margins */}
            <SafeImage
              src={currentSlide.image}
              alt=""
              aria-hidden="true"
              fallbackSrc={DEFAULT_IMAGE_FALLBACK}
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-40 blur-2xl"
            />
            {/* Main banner image rendered cleanly at 100% vertical height without cropping details */}
            <SafeImage
              src={currentSlide.image}
              alt={currentSlide.title || t('home.heroFallback.eventBannerAlt')}
              fallbackSrc={DEFAULT_IMAGE_FALLBACK}
              fetchPriority="high"
              className="relative z-10 h-full w-full object-contain object-center transition-transform duration-700 group-hover:scale-[1.02] motion-reduce:transition-none"
            />
            {currentSlide.title && (
              <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950/85 via-slate-900/40 to-transparent px-8 py-5 text-white sm:px-14 sm:py-7">
                <h2 className="text-lg font-bold tracking-tight drop-shadow sm:text-2xl">
                  {currentSlide.title}
                </h2>
              </div>
            )}
          </Link>
        ) : (
          <div className="relative flex h-full flex-col justify-between px-6 py-6 sm:px-14 sm:py-8 lg:px-16 lg:py-10">
            <div className="grid h-full grid-cols-1 items-center gap-6 lg:grid-cols-12">
              <div className="flex flex-col justify-center space-y-3 sm:space-y-4 lg:col-span-7">
                {currentSlide.badge && (
                  <div>
                    <span className="inline-flex rounded-full border border-orange-500/30 bg-orange-500/12 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-orange-700 dark:text-orange-300">
                      {currentSlide.badge}
                    </span>
                  </div>
                )}

                <div>
                  <h1 className="text-2xl font-black leading-tight tracking-tight text-[var(--text-primary)] sm:text-3xl lg:text-[36px]">
                    {currentSlide.title}
                    {currentSlide.accent && (
                      <span className="mt-1 block text-[var(--color-primary)]">
                        {currentSlide.accent}
                      </span>
                    )}
                  </h1>

                  {currentSlide.description && (
                    <p className="mt-2.5 line-clamp-2 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
                      {currentSlide.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1 sm:pt-2">
                  <Link
                    to={currentSlide.targetUrl || '/search'}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#f36a22] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#ea5b10] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] active:scale-95"
                  >
                    {t('home.heroFallback.shopNow')}
                  </Link>

                  <Link
                    to="/auction"
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] shadow-xs transition hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] active:scale-95"
                  >
                    {t('home.heroFallback.viewAuctionRoom')}
                  </Link>
                </div>
              </div>

              <div className="hidden h-full items-center justify-center p-2 lg:col-span-5 lg:flex">
                <SafeImage
                  src={currentSlide.image}
                  alt={currentSlide.title || t('home.heroFallback.bannerProductAlt')}
                  fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                  fetchPriority="high"
                  aspectRatio="4/3"
                  containerClassName="max-h-[290px] w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]/80 p-2 shadow-xs"
                  className="rounded-xl object-cover transition-transform duration-500 hover:scale-105 motion-reduce:transition-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Carousel controls when having multiple slides */}
        {activeSlides.length > 1 && (
          <>
            <button
              type="button"
              aria-label={t('home.heroFallback.prevBanner')}
              onClick={showPreviousSlide}
              className="absolute left-3 top-1/2 z-20 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/90 text-[var(--text-primary)] shadow-md backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] active:scale-95 sm:left-5"
            >
              <ChevronLeft className="size-5 sm:size-6" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={t('home.heroFallback.nextBanner')}
              onClick={showNextSlide}
              className="absolute right-3 top-1/2 z-20 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/90 text-[var(--text-primary)] shadow-md backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] active:scale-95 sm:right-5"
            >
              <ChevronRight className="size-5 sm:size-6" aria-hidden="true" />
            </button>

            <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-slate-900/50 px-2 py-0.5 backdrop-blur-md">
              {activeSlides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={t('home.heroFallback.goToSlide', { index: index + 1 })}
                  onClick={() => setActiveSlide(index)}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-6 sm:min-w-6"
                >
                  <span
                    className={`h-2 rounded-full transition-all duration-300 ${
                      activeSlide === index ? 'w-7 bg-[#f36a22]' : 'w-2 bg-white/75 hover:bg-white'
                    }`}
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
