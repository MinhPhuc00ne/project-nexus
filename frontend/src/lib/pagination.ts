export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RawPaginatedPayload<T> {
  items?: T[];
  meta?: Partial<PaginationMeta> | null;
  pagination?: Partial<PaginationMeta> | null;
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface NormalizedPaginatedResponse<T> extends PaginationMeta {
  items: T[];
  meta: PaginationMeta;
  pagination: PaginationMeta;
}

function toSafeNumber(value: unknown, fallback: number, min: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) && num >= min ? num : fallback;
}

/**
 * Normalizes paginated API responses across `{ items, meta }`, `{ items, pagination }`,
 * and flat `{ items, total, page, limit, totalPages }` shapes.
 *
 * @param raw - The raw paginated payload returned by the backend.
 * @returns Normalized items with both `meta`/`pagination` objects and flat counters.
 */
export function normalizePaginatedResponse<T>(
  raw: RawPaginatedPayload<T> | null | undefined,
): NormalizedPaginatedResponse<T>;
export function normalizePaginatedResponse<T>(raw: unknown): NormalizedPaginatedResponse<T>;
export function normalizePaginatedResponse<T>(raw: unknown): NormalizedPaginatedResponse<T> {
  const payload = raw && typeof raw === 'object' ? (raw as RawPaginatedPayload<T>) : undefined;
  const source = payload?.meta ?? payload?.pagination ?? payload;

  const total = toSafeNumber(source?.total, 0, 0);
  const page = toSafeNumber(source?.page, 1, 1);
  const limit = toSafeNumber(source?.limit, 20, 1);
  const totalPages = toSafeNumber(source?.totalPages, 1, 1);

  const meta: PaginationMeta = { total, page, limit, totalPages };
  const items = Array.isArray(payload?.items) ? payload.items : [];

  return {
    items,
    meta,
    pagination: meta,
    total,
    page,
    limit,
    totalPages,
  };
}
