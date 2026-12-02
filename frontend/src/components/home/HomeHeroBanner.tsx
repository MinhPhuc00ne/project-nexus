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
  const [titleVisible, setTitleVisible] = useState(false);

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

  const showPreviousSlide = useCallback(() => {
    setTitleVisible(false);
    setActiveSlide((current) => (current === 0 ? activeSlides.length - 1 : current - 1));
  }, [activeSlides.length]);

  const showNextSlide = useCallback(() => {
    setTitleVisible(false);
    setActiveSlide((current) => (current === activeSlides.length - 1 ? 0 : current + 1));
  }, [activeSlides.length]);

  useEffect(() => {
    setActiveSlide(0);
    setTitleVisible(false);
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
      <section className="w-full overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--color-navy)] shadow-[var(--shadow-panel)] sm:rounded-3xl">
        <div className="relative flex h-[300px] w-full items-center justify-center overflow-hidden bg-[var(--bg-elevated)] sm:h-[380px] lg:h-[440px]">
          <Skeleton className="absolute inset-0 h-full w-full rounded-none" />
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
    <section className="w-full overflow-hidden rounded-2xl bg-[var(--color-navy)] shadow-[var(--shadow-panel)] ring-1 ring-black/5 dark:ring-[var(--border-default)] sm:rounded-3xl">
      <div
        className={`group relative w-full overflow-hidden bg-[var(--color-navy)] ${
          currentSlide.isFullBanner || !currentSlide.description
            ? 'h-[300px] sm:h-[380px] lg:h-[440px]'
            : 'min-h-[380px] sm:min-h-[420px] lg:h-[440px]'
        }`}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsPaused(false);
        }}
      >
        {currentSlide.isFullBanner || !currentSlide.description ? (
          <Link
            key={currentSlide.id ?? activeSlide}
            to={currentSlide.targetUrl || '/search'}
            aria-label={currentSlide.title || t('home.heroFallback.shopNow')}
            onMouseEnter={() => setTitleVisible(true)}
            onMouseLeave={() => setTitleVisible(false)}
            onFocus={() => setTitleVisible(true)}
            onBlur={() => setTitleVisible(false)}
            className="relative block h-full w-full overflow-hidden bg-slate-950 outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--color-primary)]"
          >
            <SafeImage
              src={currentSlide.image}
              alt={currentSlide.title || t('home.heroFallback.eventBannerAlt')}
              fallbackSrc={DEFAULT_IMAGE_FALLBACK}
              fetchPriority="high"
              containerClassName="h-full w-full"
              className={`h-full w-full object-cover object-center motion-safe:transition-transform motion-safe:duration-700 ${
                titleVisible ? 'motion-safe:scale-[1.02]' : ''
              }`}
            />
            {currentSlide.title && (
              <div
                aria-hidden={!titleVisible}
                className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-slate-950/85 via-slate-900/40 to-transparent pb-14 pt-16 text-white transition-[opacity,translate] duration-300 motion-reduce:transform-none motion-reduce:transition-none ${
                  titleVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                }`}
              >
                <h2 className="mx-auto max-w-[1280px] px-6 text-lg font-semibold tracking-tight drop-shadow sm:px-14 sm:text-2xl">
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
                    <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-200">
                      {currentSlide.badge}
                    </span>
                  </div>
                )}

                <div>
                  <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                    {currentSlide.title}
                    {currentSlide.accent && (
                      <span className="mt-1 block text-blue-300">{currentSlide.accent}</span>
                    )}
                  </h1>

                  {currentSlide.description && (
                    <p className="mt-2.5 line-clamp-2 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                      {currentSlide.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1 sm:pt-2">
                  <Link
                    to={currentSlide.targetUrl || '/search'}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:active:scale-[0.98]"
                  >
                    {t('home.heroFallback.shopNow')}
                  </Link>

                  <Link
                    to="/auction"
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white shadow-xs backdrop-blur-xs transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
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
                  containerClassName="max-h-[290px] w-full rounded-2xl border border-white/15 bg-white/10 p-2 shadow-xs backdrop-blur-xs"
                  className="h-full w-full rounded-xl object-cover transition-transform duration-500 hover:scale-105 motion-reduce:transition-none"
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

            <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-slate-900/50 px-2.5 py-1 backdrop-blur-md">
              {activeSlides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={t('home.heroFallback.goToSlide', { index: index + 1 })}
                  onClick={() => {
                    setTitleVisible(false);
                    setActiveSlide(index);
                  }}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-6 sm:min-w-6"
                >
                  <span
                    className={`h-2 rounded-full transition-all duration-300 ${
                      activeSlide === index
                        ? 'w-7 bg-[var(--color-primary)]'
                        : 'w-2 bg-white/75 hover:bg-white'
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
