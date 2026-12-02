import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, ArrowRight, Film, Package } from 'lucide-react';
import type { SimilarWatch } from './types';
import { SafeImage, DEFAULT_IMAGE_FALLBACK } from '../common/SafeImage';
import { Badge } from '../ui';

interface SimilarAuctionsSectionProps {
  watches: SimilarWatch[];
  likedSimilar: Record<string, boolean>;
  onToggleLike: (id: string) => void;
}

export const SimilarAuctionsSection: React.FC<SimilarAuctionsSectionProps> = ({
  watches,
  likedSimilar,
  onToggleLike,
}) => {
  const { t } = useTranslation('auction');
  if (!watches || watches.length === 0) {
    return null;
  }

  return (
    <section className="mt-12 mb-14">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-[22px] font-extrabold text-[var(--text-primary)] m-0">
            {t('similar.title')}
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] m-0">{t('similar.subtitle')}</p>
        </div>

        <Link
          to="/search?floor=Live+Auction+Floor"
          className="inline-flex min-h-11 sm:min-h-8 items-center gap-1 text-[13px] font-bold text-[var(--color-primary)] no-underline transition-all hover:gap-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] rounded-md"
        >
          <span className="tabular-nums">{t('similar.viewAll', { count: watches.length })}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {watches.map((item) => {
          const liked = likedSimilar[item.id] || false;
          const hasImage = Boolean(item.image && item.image.trim().length > 0);

          return (
            <Link
              key={item.id}
              to={`/auction/${item.id}`}
              className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-2xl overflow-hidden flex flex-col transition relative shadow-xs hover:-translate-y-1 hover:border-[var(--border-strong)] hover:shadow-lg no-underline group motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              {/* Top Badge */}
              <Badge
                variant={
                  item.badge.type === 'live'
                    ? 'danger'
                    : item.badge.type === 'upcoming'
                      ? 'primary'
                      : 'secondary'
                }
                size="sm"
                className="absolute top-2.5 left-2.5 z-10 shadow-xs font-extrabold tracking-wide"
              >
                {item.badge.text}
              </Badge>

              {/* Favorite Button */}
              <button
                type="button"
                aria-pressed={liked}
                aria-label={liked ? t('similar.favoritedAria') : t('similar.favoriteAria')}
                className={`absolute top-2 right-2 w-11 h-11 sm:w-8 sm:h-8 rounded-full bg-[var(--bg-surface)]/90 backdrop-blur-xs border border-[var(--border-default)] flex items-center justify-center cursor-pointer z-10 transition hover:text-[var(--color-danger)] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                  liked ? 'text-[var(--color-danger)]' : 'text-[var(--text-muted)]'
                }`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleLike(item.id);
                }}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${liked ? 'fill-current text-[var(--color-danger)]' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {/* Card Image Area: Real image or Waiting Stage Placeholder */}
              <div className="relative w-full aspect-square bg-[var(--bg-elevated)] overflow-hidden flex items-center justify-center">
                {hasImage ? (
                  <SafeImage
                    src={item.image}
                    fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                    alt={item.title}
                    loading="lazy"
                    aspectRatio="square"
                    containerClassName="w-full h-full"
                    className="w-full h-full object-cover transition duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-radial from-slate-800 via-slate-900 to-slate-950 text-slate-400">
                    <Package
                      className="w-9 h-9 text-amber-400 mb-1.5 animate-pulse motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                    <span className="text-[11px] font-bold text-slate-200">
                      {t('similar.awaitingConsignment')}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      {t('similar.noItemsYet')}
                    </span>
                  </div>
                )}

                {/* Video Indicator if present */}
                {item.hasVideo && (
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 bg-black/80 text-white backdrop-blur-xs border border-white/20 px-2 py-0.5 rounded text-[10px] font-bold shadow-xs">
                    <Film className="w-3 h-3 text-rose-400" aria-hidden="true" />
                    <span>{t('similar.videoBadge')}</span>
                  </span>
                )}
              </div>

              {/* Info Area */}
              <div className="p-3.5 flex flex-col flex-1 justify-between gap-3">
                <div>
                  <p className="text-[10.5px] font-extrabold text-[var(--text-muted)] uppercase tracking-wider m-0">
                    {item.brand}
                  </p>
                  <h4 className="text-[13.5px] font-bold text-[var(--text-primary)] line-clamp-2 mt-1 m-0">
                    {item.title}
                  </h4>
                </div>

                <div className="flex items-end justify-between gap-2 pt-2 border-t border-[var(--border-default)]">
                  {item.hasItems ? (
                    <div className="flex flex-col">
                      <span className="text-[10.5px] text-[var(--text-secondary)] m-0">
                        {item.priceLabel}
                      </span>
                      <p
                        className={`text-[17px] font-black m-0 tabular-nums ${
                          item.badge.type === 'upcoming'
                            ? 'text-[var(--text-primary)]'
                            : 'text-[var(--color-danger)]'
                        }`}
                      >
                        {item.price}
                      </p>
                      <span className="text-[10.5px] font-semibold text-[var(--color-primary)] m-0 tabular-nums">
                        {item.usdPrice}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col">
                      <Badge variant="warning" size="sm" className="w-fit mb-1">
                        {t('similar.pendingListing')}
                      </Badge>
                      <span className="text-xs font-bold text-[var(--text-secondary)]">
                        {t('similar.acceptingItems')}
                      </span>
                    </div>
                  )}

                  <div
                    className={`px-2 py-1 rounded-md text-[11px] font-bold text-center flex flex-col items-center justify-center min-w-[60px] ${
                      item.statusType === 'blue'
                        ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                        : 'bg-emerald-500/12 text-[var(--color-success)]'
                    }`}
                  >
                    <span className="text-[9px] font-medium opacity-80">{item.statusLabel}</span>
                    <span>{item.statusVal}</span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default SimilarAuctionsSection;
