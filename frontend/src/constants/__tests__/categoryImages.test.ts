import { describe, expect, it } from 'vitest';
import { CATEGORY_IMAGE_MAP, DEFAULT_CATEGORY_IMAGE, getCategoryImageUrl } from '../categoryImages';

describe('categoryImages Cloudinary mapping', () => {
  it('uses verified Cloudinary WebP URLs with zero external stock hosts', () => {
    expect(DEFAULT_CATEGORY_IMAGE).toMatch(
      /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.+\.webp$/,
    );
    expect(DEFAULT_CATEGORY_IMAGE).not.toContain('unsplash.com');
    expect(DEFAULT_CATEGORY_IMAGE).not.toContain('picsum.photos');

    for (const [slug, url] of Object.entries(CATEGORY_IMAGE_MAP)) {
      expect(url, `slug "${slug}" must point to Cloudinary`).toMatch(
        /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.+\.webp$/,
      );
      expect(url).not.toContain('unsplash.com');
      expect(url).not.toContain('picsum.photos');
    }
  });

  it('resolves exact root, child, legacy, and keyword-matched category images', () => {
    expect(
      getCategoryImageUrl({ name: 'Công nghệ và Điện tử', slug: 'cong-nghe-va-dien-tu' }),
    ).toBe(CATEGORY_IMAGE_MAP['cong-nghe-va-dien-tu']);
    expect(getCategoryImageUrl({ name: 'Đồng hồ cơ cao cấp', slug: 'dong-ho-co-cao-cap' })).toBe(
      CATEGORY_IMAGE_MAP['dong-ho-co-cao-cap'],
    );
    expect(getCategoryImageUrl({ name: 'Bàn phím cơ', slug: 'ban-phim-gear' })).toBe(
      CATEGORY_IMAGE_MAP['ban-phim-gear'],
    );
    expect(getCategoryImageUrl({ name: 'Máy ảnh kỹ thuật số' })).toBe(
      CATEGORY_IMAGE_MAP['may-anh-va-am-thanh'],
    );
    expect(getCategoryImageUrl({ name: 'Unmapped category' })).toBe(DEFAULT_CATEGORY_IMAGE);
  });
});
