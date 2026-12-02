import { describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import api, { ApiRequestError } from '@/services/api';
import { createBannerFromAuction, saveBanner } from '@/features/catalog/services/banners.service';

vi.mock('@/services/api', () => {
  class MockApiRequestError extends Error {
    readonly messages: string[];
    constructor(
      message: string,
      public readonly status: number,
      messages?: string[],
    ) {
      super(message);
      this.name = 'ApiRequestError';
      this.messages = messages?.length ? messages : [message];
    }
  }
  return {
    ApiRequestError: MockApiRequestError,
    default: {
      post: vi.fn(),
      get: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
  };
});

describe('banners.service', () => {
  it('calls the backend endpoint without a request body when promoting an auction banner', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { data: { id: 'banner-1' } } } as never);

    const result = await createBannerFromAuction('room/1');
    expect(api.post).toHaveBeenCalledWith('/staff/banners/from-auction/room%2F1');
    expect(vi.mocked(api.post).mock.calls[0]).toHaveLength(1);
    expect(result.id).toBe('banner-1');
  });

  it('throws localized ApiRequestError instead of raw TypeError when banner imageUrl is invalid', async () => {
    await i18n.changeLanguage('en');

    expect(() =>
      saveBanner({
        title: 'Holiday Sale',
        imageUrl: 'not-a-valid-url',
        targetUrl: null,
        startsAt: null,
        endsAt: null,
        isActive: true,
        priority: 1,
      }),
    ).toThrow(ApiRequestError);

    expect(() =>
      saveBanner({
        title: 'Holiday Sale',
        imageUrl: 'not-a-valid-url',
        targetUrl: null,
        startsAt: null,
        endsAt: null,
        isActive: true,
        priority: 1,
      }),
    ).toThrow(i18n.t('errors:services.invalidBannerImageUrl'));
  });
});
