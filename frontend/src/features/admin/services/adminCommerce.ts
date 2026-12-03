import type {
  AdminProduct,
  AdminProductDetail,
  AdminProductMutationResult,
  QueryAdminProductsParams,
  UpdateProductStatusDto,
  UpdateProductStatusResult,
} from '@/features/admin/types/admin-product.types';
import type {
  CategoryTreeItem,
  CreateCategoryDto,
  DeleteCategoryResult,
  UpdateCategoryDto,
} from '@/features/catalog/types/category.types';
import type {
  PaginatedResult,
  AdminShop,
  AdminShopDetail,
  QueryAdminShopsParams,
  UpdateShopStatusDto,
  UpdateShopStatusResult,
  WarnAdminShopDto,
  WarnAdminShopResult,
  AdminShopOrderPage,
  AdminShopViolation,
  AdminShopActionLog,
  CreateAdminShopViolationDto,
  ResolveAdminShopAppealDto,
} from '@/features/admin/types/admin.types';
import type {
  AdminWalletSummary,
  AdminWalletTransactionPage,
  AdminWalletTransactionQueryDto,
  DepositAdminWalletDto,
  DepositAdminWalletResult,
} from '@/features/admin/types/admin-wallet.types';
import { adminRequest } from '@/features/admin/services/adminRequest';
import { normalizePaginatedResponse } from '@/lib/pagination';
import type {
  UpdateProductCategoryDto,
  UpdateProductCategoryResult,
} from '@/features/admin/types/admin-product.types';

export function getCategoryTree(signal?: AbortSignal): Promise<CategoryTreeItem[]> {
  return adminRequest<CategoryTreeItem[]>({
    url: '/catalog/categories',
    method: 'GET',
    signal,
  });
}

export function createCategory(dto: CreateCategoryDto): Promise<CategoryTreeItem> {
  return adminRequest<CategoryTreeItem>({
    url: '/admin/categories',
    method: 'POST',
    data: dto,
  });
}

export function updateCategory(id: string, dto: UpdateCategoryDto): Promise<CategoryTreeItem> {
  return adminRequest<CategoryTreeItem>({
    url: `/admin/categories/${encodeURIComponent(id)}`,
    method: 'PATCH',
    data: dto,
  });
}

export function deleteCategory(id: string): Promise<DeleteCategoryResult> {
  return adminRequest<DeleteCategoryResult>({
    url: `/admin/categories/${encodeURIComponent(id)}`,
    method: 'DELETE',
  });
}

export async function listAdminProducts(
  params: QueryAdminProductsParams,
  signal?: AbortSignal,
): Promise<PaginatedResult<AdminProduct>> {
  const result = await adminRequest<PaginatedResult<AdminProduct>>({
    url: '/admin/products',
    method: 'GET',
    params,
    signal,
  });
  return normalizePaginatedResponse<AdminProduct>(result);
}

export function getAdminProductById(id: string, signal?: AbortSignal): Promise<AdminProductDetail> {
  return adminRequest<AdminProductDetail>({
    url: `/admin/products/${encodeURIComponent(id)}`,
    method: 'GET',
    signal,
  });
}

export function updateAdminProductStatus(
  id: string,
  dto: UpdateProductStatusDto,
): Promise<UpdateProductStatusResult> {
  return adminRequest<UpdateProductStatusResult>({
    url: `/admin/products/${encodeURIComponent(id)}/status`,
    method: 'PATCH',
    data: dto,
  });
}

export function deleteAdminProduct(id: string): Promise<AdminProductMutationResult> {
  return adminRequest<AdminProductMutationResult>({
    url: `/admin/products/${encodeURIComponent(id)}`,
    method: 'DELETE',
  });
}

export function updateAdminProductCategory(
  id: string,
  dto: UpdateProductCategoryDto,
): Promise<UpdateProductCategoryResult> {
  return adminRequest({
    url: `/admin/products/${encodeURIComponent(id)}/category`,
    method: 'PATCH',
    data: dto,
  });
}

export async function listAdminShops(
  params: QueryAdminShopsParams,
  signal?: AbortSignal,
): Promise<PaginatedResult<AdminShop>> {
  const result = await adminRequest<PaginatedResult<AdminShop>>({
    url: '/admin/shops',
    method: 'GET',
    params,
    signal,
  });
  return normalizePaginatedResponse<AdminShop>(result);
}

export function updateAdminShopStatus(
  sellerId: string,
  dto: UpdateShopStatusDto,
): Promise<UpdateShopStatusResult> {
  return adminRequest<UpdateShopStatusResult>({
    url: `/admin/shops/${encodeURIComponent(sellerId)}/status`,
    method: 'PATCH',
    data: dto,
  });
}

export function warnAdminShop(
  sellerId: string,
  dto: WarnAdminShopDto,
): Promise<WarnAdminShopResult> {
  return adminRequest<WarnAdminShopResult>({
    url: `/admin/shops/${encodeURIComponent(sellerId)}/warn`,
    method: 'POST',
    data: dto,
  });
}

export function getAdminShopById(id: string, signal?: AbortSignal): Promise<AdminShopDetail> {
  return adminRequest<AdminShopDetail>({
    url: `/admin/shops/${encodeURIComponent(id)}`,
    method: 'GET',
    signal,
  });
}

export async function getAdminShopOrders(
  shopId: string,
  params: { status?: string; page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<AdminShopOrderPage> {
  const result = await adminRequest<AdminShopOrderPage>({
    url: `/admin/shops/${encodeURIComponent(shopId)}/orders`,
    method: 'GET',
    params,
    signal,
  });
  return normalizePaginatedResponse<AdminShopOrderPage['items'][number]>(result);
}

export function createAdminShopViolation(
  shopId: string,
  dto: CreateAdminShopViolationDto,
): Promise<{ success: boolean; message: string; violation: AdminShopViolation }> {
  return adminRequest({
    url: `/admin/shops/${encodeURIComponent(shopId)}/violations`,
    method: 'POST',
    data: dto,
  });
}

export async function getAdminShopViolations(
  shopId: string,
  signal?: AbortSignal,
): Promise<{ total: number; items: AdminShopViolation[] }> {
  const result = await adminRequest<{ total: number; items: AdminShopViolation[] }>({
    url: `/admin/shops/${encodeURIComponent(shopId)}/violations`,
    method: 'GET',
    signal,
  });
  return normalizePaginatedResponse<AdminShopViolation>(result);
}

export async function getAdminShopActionLogs(
  shopId: string,
  signal?: AbortSignal,
): Promise<{ total: number; items: AdminShopActionLog[] }> {
  const result = await adminRequest<{ total: number; items: AdminShopActionLog[] }>({
    url: `/admin/shops/${encodeURIComponent(shopId)}/action-logs`,
    method: 'GET',
    signal,
  });
  return normalizePaginatedResponse<AdminShopActionLog>(result);
}

export function resolveAdminShopAppeal(
  shopId: string,
  dto: ResolveAdminShopAppealDto,
): Promise<{ success: boolean; message: string; shop: { id: string; storeName: string } }> {
  return adminRequest({
    url: `/admin/shops/${encodeURIComponent(shopId)}/resolve-appeal`,
    method: 'POST',
    data: dto,
  });
}

export function getAdminWallet(signal?: AbortSignal): Promise<AdminWalletSummary> {
  return adminRequest<AdminWalletSummary>({ url: '/admin/wallet', method: 'GET', signal });
}

export async function getAdminWalletTransactions(
  params: AdminWalletTransactionQueryDto,
  signal?: AbortSignal,
): Promise<AdminWalletTransactionPage> {
  const result = await adminRequest<AdminWalletTransactionPage>({
    url: '/admin/wallet/transactions',
    method: 'GET',
    params,
    signal,
  });
  return normalizePaginatedResponse<AdminWalletTransactionPage['items'][number]>(result);
}

export interface AdminTrendingProductItem {
  id: string;
  title: string;
  description: string;
  basePrice: number;
  availableQty: number;
  purchaseCount: number;
  images: { imageUrl: string }[];
  category: { id: string; name: string } | null;
  seller: { id: string; fullName: string; email: string } | null;
  shopName: string | null;
  trendingExcluded: boolean;
  trendingNotifiedAt: string | null;
}

export async function listAdminTrendingProducts(
  limit = 20,
  signal?: AbortSignal,
): Promise<{ items: AdminTrendingProductItem[]; total: number }> {
  const result = await adminRequest<{ items: AdminTrendingProductItem[]; total: number }>({
    url: '/admin/products/trending',
    method: 'GET',
    params: { limit },
    signal,
  });
  return normalizePaginatedResponse<AdminTrendingProductItem>(result);
}

export function removeAdminTrendingProduct(
  id: string,
  reason?: string,
): Promise<{
  success: boolean;
  message: string;
  product: { id: string; title: string; trendingExcluded: boolean };
}> {
  return adminRequest({
    url: `/admin/products/${encodeURIComponent(id)}/trending`,
    method: 'DELETE',
    data: { reason },
  });
}

export function depositToAdminWallet(
  dto: DepositAdminWalletDto,
): Promise<DepositAdminWalletResult> {
  return adminRequest<DepositAdminWalletResult>({
    url: '/commerce/wallet/deposit',
    method: 'POST',
    data: { ...dto, provider: 'PAYOS' },
  });
}
