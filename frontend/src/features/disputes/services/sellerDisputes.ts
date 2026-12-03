import i18n from '@/i18n';
import { UserFacingError } from '@/lib/apiErrors';
import { normalizePaginatedResponse } from '@/lib/pagination';
import { apiRequest } from '@/services/api';
import { getSellerResource } from '@/services/sellerResources';
import type {
  SellerDisputesPage,
  SellerDisputeStatus,
} from '@/features/disputes/types/seller-dispute.types';

export async function getSellerDisputes(
  page: number,
  status: SellerDisputeStatus | '',
): Promise<SellerDisputesPage> {
  const query = new URLSearchParams({ page: String(page), limit: '10' });
  if (status) query.set('status', status);
  const result = await getSellerResource<SellerDisputesPage>(`/seller/disputes?${query}`);
  return {
    ...result,
    ...normalizePaginatedResponse<SellerDisputesPage['items'][number]>(result),
  };
}
export async function respondSellerDispute(
  id: string,
  responseNotes: string,
  evidenceUrls: string[],
): Promise<{ success: boolean; message: string }> {
  if (!responseNotes.trim())
    throw new UserFacingError(i18n.t('errors:services.disputeResponseRequired'));
  const result = await apiRequest<{ success: boolean; message: string }>(
    `/seller/disputes/${encodeURIComponent(id)}/respond`,
    {
      method: 'POST',
      body: { responseNotes: responseNotes.trim(), evidenceUrls },
      requireAuth: true,
    },
  );
  if (!result.success) throw new UserFacingError(i18n.t('errors:services.disputeSubmitFailed'));
  return result;
}
export function safeEvidenceUrls(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((url): url is string => {
    if (typeof url !== 'string') return false;
    try {
      return ['http:', 'https:'].includes(new URL(url).protocol);
    } catch {
      return false;
    }
  });
}
export async function uploadDisputeEvidence(file: File): Promise<string> {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    !/\.(jpe?g|png|webp)$/i.test(file.name)
  )
    throw new UserFacingError(i18n.t('errors:services.imageJpgPngWebp'));
  if (!file.size || file.size > 25 * 1024 * 1024)
    throw new UserFacingError(i18n.t('errors:services.imageSize1To25'));
  const body = new FormData();
  body.append('file', file);
  const result = await apiRequest<{ url: string }>('/media/upload', {
    method: 'POST',
    body,
    isFormData: true,
    requireAuth: true,
  });
  const url = safeEvidenceUrls([result.url])[0];
  if (!url) throw new UserFacingError(i18n.t('errors:services.invalidImageUrl'));
  return url;
}
