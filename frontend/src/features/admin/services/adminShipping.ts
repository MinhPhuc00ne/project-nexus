import { adminRequest } from './adminRequest';

export const SIMULATED_GHN_STATUSES = [
  'ready_to_pick',
  'picking',
  'picked',
  'storing',
  'transporting',
  'delivering',
  'delivered',
  'delivery_fail',
  'waiting_to_return',
  'returning',
  'returned',
  'cancel',
] as const;

export type SimulatedGhnStatus = (typeof SIMULATED_GHN_STATUSES)[number];
export type SimulatedShippingKind = 'FORWARD' | 'RETURN';

export interface SimulateShippingPayload {
  status: SimulatedGhnStatus;
  kind?: SimulatedShippingKind;
}

export interface SimulateShippingResult {
  orderId: string;
  orderStatus: string;
  carrierStatus?: string;
}

/**
 * Simulates a GHN carrier status update for an order in SANDBOX environment.
 */
export function simulateAdminOrderShipping(
  orderId: string,
  payload: SimulateShippingPayload,
): Promise<SimulateShippingResult> {
  return adminRequest<SimulateShippingResult>({
    method: 'POST',
    url: `/admin/orders/${encodeURIComponent(orderId)}/simulate-shipping`,
    data: payload,
  });
}
