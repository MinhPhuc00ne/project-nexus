import { normalizePaginatedResponse } from '@/lib/pagination';
import { apiRequest } from '@/services/api';

export type ReputationTrustLevel = 'EXCELLENT' | 'GOOD' | 'STANDARD' | 'PROBATION' | 'SUSPENDED';

export interface ReputationSummary {
  userId: string;
  score: number;
  trustLevel: ReputationTrustLevel;
  isSuspended: boolean;
  canSell: boolean;
  isVerifiedShop: boolean;
}

export interface ReputationLogItem {
  id: string;
  userId: string;
  deltaPoints: number;
  balanceAfter: number;
  reason: string;
  penaltyType: string | null;
  referenceId: string | null;
  createdAt: string;
}

export interface ReputationLogsResponse {
  items: ReputationLogItem[];
  total: number;
  page: number;
  limit: number;
}

export async function getReputationSummaryApi(): Promise<ReputationSummary> {
  return apiRequest<ReputationSummary>('/users/reputation/summary', { requireAuth: true });
}

export async function getReputationLogsApi(page = 1, limit = 20): Promise<ReputationLogsResponse> {
  const result = await apiRequest<ReputationLogsResponse>(
    `/users/reputation/logs?page=${encodeURIComponent(String(page))}&limit=${encodeURIComponent(String(limit))}`,
    { requireAuth: true },
  );
  return normalizePaginatedResponse<ReputationLogItem>(result);
}
