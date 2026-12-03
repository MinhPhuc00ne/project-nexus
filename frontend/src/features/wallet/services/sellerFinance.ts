import i18n from '@/i18n';
import { UserFacingError } from '@/lib/apiErrors';
import { normalizePaginatedResponse } from '@/lib/pagination';
import { apiRequest } from '@/services/api';
import { getSellerResource } from '@/services/sellerResources';
import type {
  CreateWithdrawal,
  FinancePage,
  FinanceTransaction,
  SellerRevenue,
  SellerWithdrawal,
  TransactionQuery,
  WithdrawalResult,
} from '@/features/wallet/types/seller-finance.types';

const base = '/seller/finance';

export function getSellerRevenue(): Promise<SellerRevenue> {
  return getSellerResource(`${base}/revenue`);
}

export async function getSellerTransactions(
  query: TransactionQuery,
): Promise<FinancePage<FinanceTransaction>> {
  const params = new URLSearchParams({ page: String(query.page), limit: String(query.limit) });
  if (query.type) params.set('type', query.type);
  if (query.status) params.set('status', query.status);
  const result = await getSellerResource<FinancePage<FinanceTransaction>>(
    `${base}/transactions?${params}`,
  );
  return normalizePaginatedResponse<FinanceTransaction>(result);
}

export async function getSellerWithdrawals(
  page = 1,
  limit = 10,
): Promise<FinancePage<SellerWithdrawal>> {
  const result = await getSellerResource<FinancePage<SellerWithdrawal>>(
    `${base}/withdrawals?${new URLSearchParams({ page: String(page), limit: String(limit) })}`,
  );
  return normalizePaginatedResponse<SellerWithdrawal>(result);
}

export async function createSellerWithdrawal(body: CreateWithdrawal): Promise<WithdrawalResult> {
  const result = await apiRequest<WithdrawalResult>(`${base}/withdraw`, {
    method: 'POST',
    body,
    requireAuth: true,
  });
  if (!result.success) throw new UserFacingError(i18n.t('errors:services.withdrawSubmitFailed'));
  return result;
}
