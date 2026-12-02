import { Image as PictureOutlined } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ProductDetail } from '@/features/catalog/types/product.types';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../common/SafeImage';

interface Props {
  product: ProductDetail;
  selectedImgIdx: number;
  onSelectImage: (index: number) => void;
}
export default function ProductImageGallery({ product, selectedImgIdx, onSelectImage }: Props) {
  const { t } = useTranslation('guest');
  const image = product.images[selectedImgIdx] || product.images[0];
  return (
    <div className="flex flex-col gap-4 lg:col-span-5">
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]">
        {image ? (
          <SafeImage
            src={image}
            alt={product.name}
            aspectRatio="square"
            fetchPriority="high"
            fallbackSrc={DEFAULT_IMAGE_FALLBACK}
            containerClassName="h-full w-full bg-transparent"
            className="object-contain p-4 sm:p-6"
          />
        ) : (
          <div className="space-y-3 text-center text-[var(--text-muted)]">
            <PictureOutlined className="mx-auto" size={36} strokeWidth={1.5} aria-hidden="true" />
            <p className="text-sm">{t('product.noProductImages')}</p>
          </div>
        )}
      </div>
      <div className="flex gap-3 overflow-x-auto pb-1">
        {product.images.map((url, index) => (
          <button
            key={`${index}-${url}`}
            type="button"
            onClick={() => onSelectImage(index)}
            aria-label={t('product.viewImageAria', { index: index + 1 })}
            aria-pressed={selectedImgIdx === index}
            className={`size-20 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 bg-[var(--bg-surface)] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
              selectedImgIdx === index
                ? 'border-[var(--color-primary)]'
                : 'border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
          >
            <SafeImage
              src={url}
              alt={t('product.imageAlt', { name: product.name, index: index + 1 })}
              loading="lazy"
              aspectRatio="square"
              fallbackSrc={DEFAULT_IMAGE_FALLBACK}
              containerClassName="h-full w-full bg-transparent"
              className="object-contain p-1"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
