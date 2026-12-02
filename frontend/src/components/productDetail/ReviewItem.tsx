import React from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { getIntlLocale } from '../../i18n/config';
import { useAuth } from '../../contexts/AuthContext';
import type { ProductReviewItem } from '@/features/reviews/services/reviews.service';
import { SafeImage } from '../common/SafeImage';
import ReviewMediaAndReplies from '../reviews/ReviewMediaAndReplies';

export const ReviewItem: React.FC<{ rev: ProductReviewItem; sellerId?: string }> = ({
  rev,
  sellerId,
}) => {
  const { t, i18n } = useTranslation('guest');
  const { user } = useAuth();
  const formatDate = (value: string): string =>
    new Date(value).toLocaleDateString(getIntlLocale(i18n.language));
  const canReply = Boolean(
    user?.id && (user.id === rev.reviewer?.id || (sellerId && user.id === sellerId)),
  );

  return (
    <div className="space-y-2.5 py-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-secondary)]">
            {rev.reviewer?.avatarUrl ? (
              <SafeImage
                src={rev.reviewer.avatarUrl}
                alt={rev.reviewer.fullName || t('product.anonymousBuyer')}
                loading="lazy"
                aspectRatio="square"
                containerClassName="h-full w-full"
              />
            ) : (
              (rev.reviewer?.fullName || t('product.anonymousBuyer')).charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)]">
              {rev.reviewer?.fullName || t('product.anonymousBuyer')}
            </p>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={12}
                  aria-hidden="true"
                  className={
                    s <= (rev.rating ?? 0)
                      ? 'fill-amber-400 text-amber-400'
                      : 'fill-[var(--border-default)] text-[var(--border-default)]'
                  }
                />
              ))}
            </div>
          </div>
        </div>
        <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
          {rev.createdAt
            ? new Date(rev.createdAt).toLocaleDateString(getIntlLocale(i18n.language))
            : ''}
        </span>
      </div>

      <p className="pl-10.5 text-xs leading-relaxed text-[var(--text-secondary)]">{rev.comment}</p>
      <div className="pl-10.5">
        <ReviewMediaAndReplies
          reviewId={rev.id}
          kind="product"
          media={rev.media}
          mediaUrls={rev.mediaUrls}
          sellerReply={rev.sellerReply}
          canReply={canReply}
          formatDate={formatDate}
        />
      </div>
    </div>
  );
};

export default ReviewItem;
