import i18n from '@/i18n';
import { UserFacingError } from '@/lib/apiErrors';
import { normalizePaginatedResponse } from '@/lib/pagination';
import { apiRequest, ApiRequestError } from '@/services/api';
import { getStoredUser } from '@/features/auth/services/auth';
import { getSellerResource } from '@/services/sellerResources';
import type {
  DispatchGhnRequest,
  GhnDiagnostic,
  SellerOrderDetail,
  SellerOrdersPage,
  SellerOrdersQuery,
  SellerShipment,
  SellerWaybill,
} from '@/features/orders/types/order.types';

const base = '/seller/orders';
export async function getSellerOrders(query: SellerOrdersQuery): Promise<SellerOrdersPage> {
  const params = new URLSearchParams({ page: String(query.page), limit: String(query.limit) });
  if (query.status) params.set('status', query.status);
  if (query.search?.trim()) params.set('search', query.search.trim());
  const result = await getSellerResource<SellerOrdersPage>(`${base}?${params}`);
  return {
    ...result,
    ...normalizePaginatedResponse<SellerOrdersPage['items'][number]>(result),
  };
}
export async function getSellerOrderDetail(
  id: string,
  sellerId: string,
): Promise<SellerOrderDetail> {
  if (!id.trim()) throw new UserFacingError(i18n.t('errors:services.missingOrderId'));
  if (getStoredUser()?.id !== sellerId)
    throw new UserFacingError(i18n.t('errors:services.sellerSessionChanged'));
  const order = await getSellerResource<SellerOrderDetail>(`${base}/${encodeURIComponent(id)}`);
  if (order.id !== id) throw new UserFacingError(i18n.t('errors:services.invalidOrderInfo'));
  return order;
}
export async function confirmSellerOrder(
  id: string,
): Promise<{ success: boolean; message: string }> {
  const result = await apiRequest<{ success: boolean; message: string }>(
    `${base}/${encodeURIComponent(id)}/confirm`,
    { method: 'POST', requireAuth: true },
  );
  if (!result.success) throw new UserFacingError(i18n.t('errors:services.orderConfirmFailed'));
  return result;
}
export function getGhnDiagnostic(): Promise<GhnDiagnostic> {
  return getSellerResource('/fulfillment/shipping/diagnostic');
}
export function isVerifiedGhnShipment(shipment: SellerShipment | null): boolean {
  if (!shipment?.waybillCode || shipment.carrier !== 'GHN') return false;
  const meta = shipment.metadata;
  if (
    !meta ||
    typeof meta !== 'object' ||
    !('code' in meta) ||
    meta.code !== 200 ||
    ('fallback' in meta && meta.fallback)
  )
    return false;
  const data = 'data' in meta ? meta.data : null;
  return (
    !!data &&
    typeof data === 'object' &&
    'order_code' in data &&
    data.order_code === shipment.waybillCode
  );
}
export class GhnDispatchUnverifiedError extends Error {
  constructor() {
    super(i18n.t('errors:services.ghnWaybillUnverified'));
    this.name = 'GhnDispatchUnverifiedError';
  }
}
export async function dispatchSellerOrder(
  id: string,
  sellerId: string,
  body: DispatchGhnRequest,
): Promise<SellerOrderDetail> {
  const current = await getSellerOrderDetail(id, sellerId);
  if (!['PAID', 'PREPARING'].includes(current.status))
    throw new UserFacingError(i18n.t('errors:services.orderHandoverStatus'));
  const diagnostic = await getGhnDiagnostic();
  if (
    !diagnostic.tokenConfigured ||
    !diagnostic.shopIdConfigured ||
    diagnostic.ping.status !== 'CONNECTED'
  )
    throw new UserFacingError(i18n.t('errors:services.ghnNotReady'));
  if (getStoredUser()?.id !== sellerId)
    throw new UserFacingError(i18n.t('errors:services.sellerSessionChanged'));
  // Once the mutation is sent, an uncertain outcome must never be retried automatically.
  try {
    const result = await apiRequest<{ success: boolean; message: string }>(
      `${base}/${encodeURIComponent(id)}/dispatch-ghn`,
      { method: 'POST', body, requireAuth: true },
    );
    if (!result.success) throw new UserFacingError(i18n.t('errors:services.orderHandoverFailed'));
    const order = await getSellerOrderDetail(id, sellerId);
    if (!['PREPARING', 'SHIPPING'].includes(order.status) || !isVerifiedGhnShipment(order.shipment))
      throw new GhnDispatchUnverifiedError();
    return order;
  } catch (cause) {
    if (cause instanceof ApiRequestError) {
      if (cause.message) throw cause;
    }
    throw new GhnDispatchUnverifiedError();
  }
}
export async function getSellerWaybill(id: string, sellerId: string): Promise<SellerWaybill> {
  const order = await getSellerOrderDetail(id, sellerId);
  if (!isVerifiedGhnShipment(order.shipment))
    throw new UserFacingError(i18n.t('errors:services.waybillMissingForPrint'));
  if (getStoredUser()?.id !== sellerId)
    throw new UserFacingError(i18n.t('errors:services.sellerSessionChanged'));
  const bill = await getSellerResource<SellerWaybill>(
    `${base}/${encodeURIComponent(id)}/print-waybill`,
  );
  if (bill.orderId !== id || bill.waybillCode !== order.shipment?.waybillCode)
    throw new UserFacingError(i18n.t('errors:services.waybillMismatch'));
  return bill;
}

/**
 * Response payload describing printable shipping label URLs returned by GHN carrier.
 */
export interface SellerGhnLabel {
  url?: string;
  labelUrl?: string;
  printUrl?: string;
  [key: string]: unknown;
}

/**
 * Retrieves official carrier printable waybill label metadata for a confirmed seller order.
 *
 * @param id - Unique order identifier.
 * @returns Resolves with printable label URLs from GHN.
 */
export function getOfficialGhnLabel(id: string): Promise<SellerGhnLabel> {
  return getSellerResource(`${base}/${encodeURIComponent(id)}/ghn-label`);
}

/**
 * Calculates a live shipping price quotation for dispatching a seller order via GHN.
 *
 * @param id - Unique order identifier.
 * @param body - Parcel dimensions, weight, and dispatch options.
 * @returns Resolves with carrier shipping quotation and seller fee calculation.
 */
export function getSellerOrderShippingQuote(
  id: string,
  body: DispatchGhnRequest,
): Promise<{ shippingFee?: number; sellerFee?: number; [key: string]: unknown }> {
  return apiRequest(`${base}/${encodeURIComponent(id)}/shipping-quote`, {
    method: 'POST',
    body,
    requireAuth: true,
  });
}

/**
 * Reconciles carrier tracking state, weight, and delivery status with official GHN records.
 *
 * @param id - Unique order identifier.
 * @returns Resolves with updated seller order detail after carrier reconciliation.
 */
export function reconcileSellerGhnOrder(id: string): Promise<SellerOrderDetail> {
  return apiRequest(`${base}/${encodeURIComponent(id)}/reconcile-ghn`, {
    method: 'POST',
    requireAuth: true,
  });
}
