import {
  normalizePaginatedResponse,
  type NormalizedPaginatedResponse,
  type RawPaginatedPayload,
} from '@/lib/pagination';
import { request } from '@/services/api';

export type StaffRequestStatus = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED';
export type StaffRequestPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export interface StaffRequestUserSummary {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string | null;
}

export interface StaffRequestItem {
  id: string;
  staffId: string;
  title: string;
  category: string;
  priority: StaffRequestPriority;
  content: string;
  status: StaffRequestStatus;
  adminReply: string | null;
  repliedById: string | null;
  repliedAt: string | null;
  createdAt: string;
  updatedAt: string;
  staff?: StaffRequestUserSummary;
  repliedBy?: StaffRequestUserSummary | null;
}

export interface CreateStaffRequestPayload {
  title: string;
  category: string;
  priority: StaffRequestPriority;
  content: string;
}

export interface ReplyStaffRequestPayload {
  status: StaffRequestStatus;
  adminReply: string;
}

export interface QueryStaffRequestsParams {
  status?: StaffRequestStatus | '';
  priority?: StaffRequestPriority | '';
  search?: string;
  page?: number;
  limit?: number;
}

function buildQueryParams(params: QueryStaffRequestsParams = {}) {
  const query: Record<string, string | number> = {};
  if (params.status) query.status = params.status;
  if (params.priority) query.priority = params.priority;
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return query;
}

export async function createStaffRequest(
  payload: CreateStaffRequestPayload,
): Promise<StaffRequestItem> {
  return request<StaffRequestItem>({
    method: 'POST',
    url: '/staff/requests',
    data: payload,
  });
}

export async function listMyStaffRequests(
  params: QueryStaffRequestsParams = {},
): Promise<NormalizedPaginatedResponse<StaffRequestItem>> {
  const raw = await request<RawPaginatedPayload<StaffRequestItem>>({
    method: 'GET',
    url: '/staff/requests',
    params: buildQueryParams(params),
  });
  return normalizePaginatedResponse<StaffRequestItem>(raw);
}

export async function listAdminStaffRequests(
  params: QueryStaffRequestsParams = {},
): Promise<NormalizedPaginatedResponse<StaffRequestItem>> {
  const raw = await request<RawPaginatedPayload<StaffRequestItem>>({
    method: 'GET',
    url: '/admin/staff-requests',
    params: buildQueryParams(params),
  });
  return normalizePaginatedResponse<StaffRequestItem>(raw);
}

export async function replyToStaffRequest(
  id: string,
  payload: ReplyStaffRequestPayload,
): Promise<StaffRequestItem> {
  return request<StaffRequestItem>({
    method: 'PATCH',
    url: `/admin/staff-requests/${id}/reply`,
    data: payload,
  });
}
