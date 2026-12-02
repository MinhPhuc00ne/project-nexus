import * as React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export const DEFAULT_IMAGE_FALLBACK = '/images/NEXUS.png';

export type SafeImageAspectRatio = 'square' | '4/3' | '16/9' | 'auto';

export interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  aspectRatio?: SafeImageAspectRatio;
  containerClassName?: string;
}

const ASPECT_RATIO_CLASSES: Record<SafeImageAspectRatio, string> = {
  square: 'aspect-square',
  '4/3': 'aspect-[4/3]',
  '16/9': 'aspect-[16/9]',
  auto: '',
};

export function SafeImage({
  src,
  alt,
  fallbackSrc,
  aspectRatio,
  containerClassName,
  className,
  onError,
  ...rest
}: SafeImageProps) {
  const { t } = useTranslation('common');
  const resolvedFallback = fallbackSrc || DEFAULT_IMAGE_FALLBACK;
  const sourceKey = `${src ?? ''}\0${resolvedFallback}`;
  const [prevSourceKey, setPrevSourceKey] = useState(sourceKey);
  const [failedState, setFailedState] = useState<'fallback' | 'default' | null>(null);

  if (prevSourceKey !== sourceKey) {
    setPrevSourceKey(sourceKey);
    if (failedState !== null) {
      setFailedState(null);
    }
  }

  const activeStage = failedState ?? undefined;

  let displaySrc: string;
  if (!src) {
    displaySrc = activeStage === 'default' ? DEFAULT_IMAGE_FALLBACK : resolvedFallback;
  } else if (activeStage === 'default') {
    displaySrc = DEFAULT_IMAGE_FALLBACK;
  } else if (activeStage === 'fallback') {
    displaySrc = resolvedFallback;
  } else {
    displaySrc = src;
  }

  const handleError = (event: React.SyntheticEvent<HTMLImageElement>) => {
    onError?.(event);

    if (activeStage === undefined && src && src !== resolvedFallback) {
      setFailedState('fallback');
      return;
    }

    if (activeStage !== 'default' && resolvedFallback !== DEFAULT_IMAGE_FALLBACK) {
      setFailedState('default');
    }
  };

  const resolvedAlt = alt ?? t('states.imageFallbackAlt');
  const shouldWrap = Boolean((aspectRatio && aspectRatio !== 'auto') || containerClassName);

  const imageNode = (
    <img
      src={displaySrc}
      alt={resolvedAlt}
      onError={handleError}
      className={cn(shouldWrap && 'h-full w-full object-cover', className)}
      {...rest}
    />
  );

  if (!shouldWrap) {
    return imageNode;
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-[var(--bg-muted)]',
        aspectRatio ? ASPECT_RATIO_CLASSES[aspectRatio] : '',
        containerClassName,
      )}
    >
      {imageNode}
    </div>
  );
}

export default SafeImage;
