import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Store } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import {
  listAdminShops,
  updateAdminShopStatus,
  warnAdminShop,
} from '@/features/admin/services/admin';
import type {
  AdminShop,
  PaginatedResult,
  QueryAdminShopsParams,
} from '@/features/admin/types/admin.types';
import Popup from '../../Popup';
import { useToast } from '../../ToastNotification';
import { Input } from '../../ui/input';
import { Select } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Textarea } from '../../ui/textarea';
import { Badge, Button, EmptyState, Panel, SearchInput } from '../shared/AdminUI';
import { toUserErrorMessage } from '../../../lib/apiErrors';
import { formatShortCode } from '../../../lib/formatters';
import ShopDetail from './ShopDetail';

export default function SellerStoreManagement() {
  const { t } = useTranslation('admin');
  const { token } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState<QueryAdminShopsParams>({ page: 1, limit: 10 });
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<PaginatedResult<AdminShop> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [target, setTarget] = useState<AdminShop | null>(null);
  const [warningTarget, setWarningTarget] = useState<AdminShop | null>(null);
  const refresh = () => setRevision((value) => value + 1);

  useEffect(() => {
    const timer = setTimeout(() => {
      const value = search.trim() || undefined;
      setQuery((current) =>
        current.search === value ? current : { ...current, search: value, page: 1 },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setResult(null);
    void listAdminShops(query, controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, value.totalPages);
        if ((query.page ?? 1) > lastPage) {
          setQuery((current) => ({ ...current, page: lastPage }));
          return;
        }
        setResult(value);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(toUserErrorMessage(cause, t('stores.loadErr')));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, revision, token, t]);

  return (
    <Panel
      title={t('stores.title')}
      subtitle={t('stores.subtitle')}
      icon={<Store size={19} />}
      action={
        <Button variant="secondary" disabled={loading} onClick={refresh}>
          <RefreshCw size={14} aria-hidden="true" /> {t('stores.refresh')}
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="min-w-48 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('stores.searchPlaceholder')}
          />
        </div>
        <Select
          aria-label={t('stores.statusAria')}
          value={query.status ?? ''}
          onChange={(event) =>
            setQuery((current) => ({
              ...current,
              page: 1,
              status: (event.target.value || undefined) as AdminShop['status'] | undefined,
            }))
          }
          containerClassName="w-auto min-w-40"
          className="text-xs"
        >
          <option value="">{t('stores.allStatuses')}</option>
          <option value="ACTIVE">{t('stores.statusActive')}</option>
          <option value="SUSPENDED">{t('stores.statusSuspended')}</option>
        </Select>
      </div>
      {loading ? (
        <p role="status" className="py-10 text-center text-sm text-[var(--text-muted)]">
          {t('stores.loading')}
        </p>
      ) : error ? (
        <div
          role="alert"
          className="space-y-3 rounded-lg bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <p>{error}</p>
          <Button variant="secondary" onClick={refresh}>
            {t('stores.retry')}
          </Button>
        </div>
      ) : (
        result && (
          <>
            {result.items.length ? (
              <Table className="min-w-[900px] text-left text-xs">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    {[
                      t('stores.cols.store'),
                      t('stores.cols.owner'),
                      t('stores.cols.address'),
                      t('stores.cols.products'),
                      t('stores.cols.status'),
                      t('stores.cols.actions'),
                    ].map((title) => (
                      <TableHead
                        key={title}
                        className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]"
                      >
                        {title}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.items.map((shop) => (
                    <TableRow key={shop.id} className="align-top">
                      <TableCell className="max-w-60 break-words p-3">
                        <p className="font-semibold text-[var(--text-primary)]">{shop.storeName}</p>
                        <p className="mt-1 break-all text-[10px] tabular-nums text-[var(--text-muted)]">
                          {formatShortCode(shop.id, 'SHP')}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-56 break-words p-3">
                        <p className="text-[var(--text-primary)]">{shop.sellerFullName}</p>
                        <p className="mt-1 break-all text-[var(--text-muted)]">
                          {shop.sellerEmail}
                        </p>
                        <p className="mt-1 tabular-nums text-[var(--text-muted)]">
                          {shop.sellerPhone || t('stores.noPhone')}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-60 break-words p-3">
                        {shop.address
                          ? shop.address.formattedAddress ||
                            [
                              shop.address.street,
                              shop.address.ward,
                              shop.address.district,
                              shop.address.city,
                            ]
                              .filter(Boolean)
                              .join(', ')
                          : t('stores.noAddress')}
                      </TableCell>
                      <TableCell className="p-3 tabular-nums">{shop.totalProducts}</TableCell>
                      <TableCell className="p-3">
                        <Badge tone={shop.isSellerActive ? 'green' : 'red'}>
                          {shop.isSellerActive
                            ? t('stores.statusActive')
                            : t('stores.statusSuspended')}
                        </Badge>
                      </TableCell>
                      <TableCell className="p-3">
                        <div className="flex flex-wrap gap-2">
                          <Button variant="secondary" onClick={() => setDetailId(shop.id)}>
                            {t('stores.viewDetails')}
                          </Button>
                          <Button variant="danger" onClick={() => setWarningTarget(shop)}>
                            {t('stores.warnBtn')}
                          </Button>
                          <Button
                            variant={shop.isSellerActive ? 'danger' : 'primary'}
                            onClick={() => setTarget(shop)}
                          >
                            {shop.isSellerActive ? t('stores.suspendBtn') : t('stores.restoreBtn')}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState text={t('stores.empty')} />
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
              <span>
                {t('stores.pagination', {
                  total: result.total,
                  page: result.page,
                  totalPages: Math.max(1, result.totalPages),
                })}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={result.page <= 1}
                  onClick={() => setQuery((current) => ({ ...current, page: result.page - 1 }))}
                >
                  {t('stores.prev')}
                </Button>
                <Button
                  variant="secondary"
                  disabled={result.page >= result.totalPages}
                  onClick={() => setQuery((current) => ({ ...current, page: result.page + 1 }))}
                >
                  {t('stores.next')}
                </Button>
              </div>
            </div>
          </>
        )
      )}
      {detailId && (
        <ShopDetail
          key={detailId}
          shopId={detailId}
          onClose={() => setDetailId(null)}
          onMutation={refresh}
        />
      )}
      {target && (
        <ShopStatusDialog
          key={target.id}
          shop={target}
          onClose={() => setTarget(null)}
          onSuccess={(message) => {
            setTarget(null);
            toast.success(message);
            refresh();
          }}
        />
      )}
      {warningTarget && (
        <ShopWarningDialog
          key={warningTarget.id}
          shop={warningTarget}
          onClose={() => setWarningTarget(null)}
          onSuccess={(message) => {
            setWarningTarget(null);
            toast.success(message);
            refresh();
          }}
        />
      )}
    </Panel>
  );
}

function ShopWarningDialog({
  shop,
  onClose,
  onSuccess,
}: {
  shop: AdminShop;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const { t } = useTranslation('admin');
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [penaltyPoints, setPenaltyPoints] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);

  const close = () => {
    if (!inFlight.current) onClose();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    if (!reason.trim()) {
      setError(t('stores.warningDialog.reasonRequiredErr'));
      return;
    }

    const points = penaltyPoints.trim() ? Number(penaltyPoints) : 0;
    if (!Number.isInteger(points) || points < 0) {
      setError(t('stores.warningDialog.invalidPointsErr'));
      return;
    }

    inFlight.current = true;
    setPending(true);
    setError('');
    try {
      const result = await warnAdminShop(shop.id, {
        reason: reason.trim(),
        ...(points > 0 ? { penaltyPoints: points } : {}),
      });
      onSuccess(result.message);
    } catch (cause) {
      const message = toUserErrorMessage(cause, t('stores.warningDialog.sendErr'));
      setError(message);
      toast.error(message);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  return (
    <Popup
      isOpen
      title={t('stores.warningDialog.title')}
      onClose={close}
      closeOnEsc={!pending}
      closeOnOverlay={!pending}
    >
      <form onSubmit={submit} className="space-y-4">
        <p className="break-words text-sm text-[var(--text-secondary)]">
          {t('stores.warningDialog.confirmPrefix')}
          <strong className="text-[var(--text-primary)]">{shop.storeName}</strong>?
        </p>
        <label className="block text-sm font-medium text-[var(--text-primary)]">
          {t('stores.warningDialog.reasonLabel')}
          <Textarea
            autoFocus
            required
            maxLength={1000}
            rows={4}
            value={reason}
            disabled={pending}
            onChange={(event) => setReason(event.target.value)}
            className="mt-2"
            placeholder={t('stores.warningDialog.reasonPlaceholder')}
          />
        </label>
        <label className="block text-sm font-medium text-[var(--text-primary)]">
          {t('stores.warningDialog.penaltyLabel')}
          <Input
            type="number"
            min={0}
            step={1}
            value={penaltyPoints}
            disabled={pending}
            onChange={(event) => setPenaltyPoints(event.target.value)}
            className="mt-2 tabular-nums"
            placeholder="0"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={close} disabled={pending}>
            {t('stores.warningDialog.cancel')}
          </Button>
          <Button type="submit" variant="danger" disabled={pending}>
            {pending ? t('stores.warningDialog.sending') : t('stores.warningDialog.submit')}
          </Button>
        </div>
      </form>
    </Popup>
  );
}

function ShopStatusDialog({
  shop,
  onClose,
  onSuccess,
}: {
  shop: AdminShop;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const { t } = useTranslation('admin');
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const suspending = shop.isSellerActive;
  const title = suspending
    ? t('stores.statusDialog.suspendTitle')
    : t('stores.statusDialog.restoreTitle');
  const close = () => {
    if (!inFlight.current) onClose();
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    if (suspending && !reason.trim()) {
      setError(t('stores.statusDialog.reasonRequiredErr'));
      return;
    }
    inFlight.current = true;
    setPending(true);
    setError('');
    try {
      const result = await updateAdminShopStatus(shop.id, {
        isSellerActive: !suspending,
        reason: reason.trim() || undefined,
      });
      onSuccess(result.message);
    } catch (cause) {
      const message = toUserErrorMessage(cause, t('stores.statusDialog.updateErr'));
      setError(message);
      toast.error(message);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };
  return (
    <Popup isOpen title={title} onClose={close} closeOnEsc={!pending} closeOnOverlay={!pending}>
      <form onSubmit={submit} className="space-y-4">
        <p className="break-words text-sm text-[var(--text-secondary)]">
          {title}
          {t('stores.statusDialog.confirmSuffix')}
          <strong className="text-[var(--text-primary)]">{shop.storeName}</strong>?
        </p>
        <p className="rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/8 p-3 text-sm text-[var(--text-secondary)]">
          {suspending
            ? t('stores.statusDialog.suspendNotice')
            : t('stores.statusDialog.restoreNotice')}
        </p>
        <label className="block text-sm font-medium text-[var(--text-primary)]">
          {suspending
            ? t('stores.statusDialog.suspendReasonLabel')
            : t('stores.statusDialog.restoreNoteLabel')}
          <Textarea
            autoFocus
            required={suspending}
            maxLength={500}
            rows={3}
            value={reason}
            disabled={pending}
            onChange={(event) => setReason(event.target.value)}
            className="mt-2"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={close} disabled={pending}>
            {t('stores.statusDialog.cancel')}
          </Button>
          <Button type="submit" variant={suspending ? 'danger' : 'primary'} disabled={pending}>
            {pending ? t('stores.statusDialog.processing') : t('stores.statusDialog.confirm')}
          </Button>
        </div>
      </form>
    </Popup>
  );
}
