import type { PaginatedResponse } from '@nexus/contracts';
import type { AdminOverviewAnalytics } from '@/features/admin/types/admin-analytics.types';
import type {
  AdminOrderAfterSales,
  AdminOrderDetail,
  AdminOrderPage,
  QueryAdminOrders,
} from '@/features/admin/types/admin-order.types';
import type {
  AdminDisputePage,
  QueryAdminDisputes,
} from '@/features/admin/types/admin-dispute.types';
import type {
  AdminReport,
  AdminReportPage,
  AdminReportStatus,
  ReviewAdminReport,
} from '@/features/admin/types/admin-report.types';
import type {
  SystemSettings,
  UpdateSystemSettingsDto,
  UpdateSystemSettingsResult,
} from '@/features/admin/types/admin-settings.types';
import type {
  AdminUser,
  AdminUserDetail,
  QueryUsersParams,
  SellerUpgradeRequest,
  UserStatusResult,
} from '@/features/account/types/user.types';
import type {
  CreateStaffDto,
  CreateStaffResult,
  InviteStaffDto,
  PaginatedResult,
  QuerySellerRequestsParams,
  QueryStaffParams,
  SellerRequestReviewResult,
  StaffInvitationResult,
  StaffUser,
} from '@/features/admin/types/admin.types';
import { adminRequest } from '@/features/admin/services/adminRequest';
import { normalizePaginatedResponse } from '@/lib/pagination';
import { refreshAdminPendingCounts } from './adminPendingCounts';
import { HOME_TRENDING_LIMIT } from '@/constants/trending';
import type {
  AdminTrendingProductsResult,
  RemoveAdminProductTrendingResult,
} from '@/features/admin/types/admin-product.types';

export async function listAdminTrendingProducts(
  signal?: AbortSignal,
): Promise<AdminTrendingProductsResult> {
  const result = await adminRequest<AdminTrendingProductsResult>({
    url: '/admin/products/trending',
    method: 'GET',
    params: { limit: HOME_TRENDING_LIMIT },
    signal,
  });
  return normalizePaginatedResponse<AdminTrendingProductsResult['items'][number]>(result);
}

export function removeAdminProductFromTrending(
  id: string,
  reason?: string,
): Promise<RemoveAdminProductTrendingResult> {
  return adminRequest({
    url: `/admin/products/${encodeURIComponent(id)}/trending`,
    method: 'DELETE',
    data: reason?.trim() ? { reason: reason.trim() } : {},
  });
}

export async function listAdminOrders(
  params: QueryAdminOrders,
  signal?: AbortSignal,
): Promise<AdminOrderPage> {
  const result = await adminRequest<AdminOrderPage>({
    url: '/admin/orders',
    method: 'GET',
    params,
    signal,
  });
  return normalizePaginatedResponse<AdminOrderPage['items'][number]>(result);
}

export function getAdminOrderById(id: string, signal?: AbortSignal): Promise<AdminOrderDetail> {
  return adminRequest({ url: `/admin/orders/${encodeURIComponent(id)}`, method: 'GET', signal });
}

export function cancelAdminOrder(id: string, reason: string): Promise<AdminOrderAfterSales> {
  return adminRequest({
    url: `/commerce/orders/${encodeURIComponent(id)}/cancel`,
    method: 'POST',
    data: { reason },
  });
}

export function getAdminOverviewAnalytics(signal?: AbortSignal): Promise<AdminOverviewAnalytics> {
  return adminRequest({ url: '/admin/analytics/overview', method: 'GET', signal });
}

export function getAdminFinanceAnalytics(signal?: AbortSignal): Promise<AdminOverviewAnalytics> {
  return adminRequest({ url: '/admin/finance/analytics', method: 'GET', signal });
}

export type AdminWithdrawalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';

export interface AdminWithdrawalRequest {
  id: string;
  userId: string;
  sellerName: string;
  sellerEmail: string;
  sellerPhone: string | null;
  amount: number;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  status: AdminWithdrawalStatus;
  rejectionReason: string | null;
  adminNote: string | null;
  reviewedBy: { id: string; fullName: string; email: string } | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface AdminWithdrawalPage {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  items: AdminWithdrawalRequest[];
}

export async function listAdminWithdrawals(
  params: { status?: AdminWithdrawalStatus; page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<AdminWithdrawalPage> {
  const result = await adminRequest<AdminWithdrawalPage>({
    url: '/admin/withdrawals',
    method: 'GET',
    params,
    signal,
  });
  return normalizePaginatedResponse<AdminWithdrawalRequest>(result);
}

export function reviewAdminWithdrawal(
  id: string,
  dto: { status: 'APPROVED' | 'REJECTED'; rejectionReason?: string; adminNote?: string },
): Promise<{ success: boolean; message: string }> {
  return adminRequest({
    url: `/admin/withdrawals/${encodeURIComponent(id)}/review`,
    method: 'PATCH',
    data: dto,
  });
}

// Never send a password: staff set their own password via the activation link sent to their email.
export function inviteStaff(dto: InviteStaffDto): Promise<StaffInvitationResult> {
  return adminRequest<StaffInvitationResult>({
    url: '/admin/staff/invite',
    method: 'POST',
    data: dto,
  });
}

export async function listAdminDisputes(
  params: QueryAdminDisputes,
  signal?: AbortSignal,
): Promise<AdminDisputePage> {
  const result = await adminRequest<
    PaginatedResponse<AdminDisputePage['items'][number]> & Pick<AdminDisputePage, 'counters'>
  >({ url: '/admin/disputes', method: 'GET', params, signal });
  return {
    ...result,
    ...normalizePaginatedResponse<AdminDisputePage['items'][number]>(result),
  };
}

export async function resolveAdminDispute(
  orderId: string,
  verdict: 'BUYER' | 'SELLER',
  reason: string,
) {
  const result = await adminRequest<{ success: boolean; alreadyProcessed?: boolean }>({
    url: `/commerce/orders/${encodeURIComponent(orderId)}/resolve-dispute`,
    method: 'POST',
    data: { verdict, reason },
  });
  refreshAdminPendingCounts();
  return result;
}

export async function listAdminReports(
  params: { page?: number; limit?: number; status?: AdminReportStatus },
  signal?: AbortSignal,
): Promise<AdminReportPage> {
  const result = await adminRequest<PaginatedResponse<AdminReport>>({
    url: '/admin/reports',
    method: 'GET',
    params,
    signal,
  });
  return normalizePaginatedResponse<AdminReport>(result);
}

export async function reviewAdminReport(id: string, data: ReviewAdminReport): Promise<AdminReport> {
  const result = await adminRequest<AdminReport>({
    url: `/admin/reports/${encodeURIComponent(id)}/review`,
    method: 'PATCH',
    data,
  });
  refreshAdminPendingCounts();
  return result;
}

export function getAdminSettings(signal?: AbortSignal): Promise<SystemSettings> {
  return adminRequest<SystemSettings>({ url: '/admin/settings', method: 'GET', signal });
}

export function updateAdminSettings(
  dto: UpdateSystemSettingsDto,
  signal?: AbortSignal,
): Promise<UpdateSystemSettingsResult> {
  return adminRequest<UpdateSystemSettingsResult>({
    url: '/admin/settings',
    method: 'PATCH',
    data: dto,
    signal,
  });
}

export async function listUsers(
  params: QueryUsersParams,
  signal?: AbortSignal,
): Promise<PaginatedResult<AdminUser>> {
  const result = await adminRequest<PaginatedResponse<AdminUser>>({
    url: '/admin/users',
    method: 'GET',
    params,
    signal,
  });
  const { items, total, page, limit, totalPages } = normalizePaginatedResponse<AdminUser>(result);
  return { items, total, page, limit, totalPages };
}

export function getUserById(id: string, signal?: AbortSignal): Promise<AdminUserDetail> {
  return adminRequest<AdminUserDetail>({
    url: `/admin/users/${encodeURIComponent(id)}`,
    method: 'GET',
    signal,
  });
}

export function lockUser(id: string, reason?: string) {
  return adminRequest<UserStatusResult>({
    url: `/admin/users/${encodeURIComponent(id)}/lock`,
    method: 'PATCH',
    data: { reason },
  });
}

export function unlockUser(id: string, reason?: string) {
  return adminRequest<UserStatusResult>({
    url: `/admin/users/${encodeURIComponent(id)}/unlock`,
    method: 'PATCH',
    data: { reason },
  });
}

/**
 * 1. Admin creates a Support Staff account
 */
export function createStaff(dto: CreateStaffDto): Promise<CreateStaffResult> {
  return adminRequest<CreateStaffResult>({
    url: '/admin/staff',
    method: 'POST',
    data: dto,
  });
}

/**
 * 2. Fetch the list of Support Staff accounts
 */
export async function listStaff(params?: QueryStaffParams): Promise<PaginatedResult<StaffUser>> {
  const result = await adminRequest<PaginatedResult<StaffUser>>({
    url: '/admin/staff',
    method: 'GET',
    params,
  });
  return normalizePaginatedResponse<StaffUser>(result);
}

/**
 * 3. List Seller upgrade requests (supports filtering by PENDING, APPROVED, REJECTED)
 */
export async function getSellerRequests(
  params?: QuerySellerRequestsParams,
): Promise<PaginatedResult<SellerUpgradeRequest>> {
  const result = await adminRequest<PaginatedResponse<SellerUpgradeRequest>>({
    url: '/admin/seller-requests',
    method: 'GET',
    params,
  });
  return normalizePaginatedResponse<SellerUpgradeRequest>(result);
}

/**
 * 4. View details of a Seller upgrade request
 */
export function getSellerRequestById(id: string): Promise<SellerUpgradeRequest> {
  return adminRequest<SellerUpgradeRequest>({
    url: `/admin/seller-requests/${id}`,
    method: 'GET',
  });
}

/**
 * 5. Admin approves a Seller upgrade request
 */
export function approveSellerRequest(id: string): Promise<SellerRequestReviewResult> {
  return adminRequest<SellerRequestReviewResult>({
    url: `/admin/seller-requests/${id}/approve`,
    method: 'PATCH',
  });
}

/**
 * 6. Admin rejects a Seller upgrade request with a reason
 */
export function rejectSellerRequest(
  id: string,
  rejectionReason: string,
): Promise<SellerRequestReviewResult> {
  return adminRequest<SellerRequestReviewResult>({
    url: `/admin/seller-requests/${id}/reject`,
    method: 'PATCH',
    data: { rejectionReason },
  });
}

export * from '@/features/admin/services/adminCommerce';
