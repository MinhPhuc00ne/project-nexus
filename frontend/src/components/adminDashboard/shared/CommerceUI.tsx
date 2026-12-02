import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from '../../ui/dialog';
import { FormField } from '../../ui/form-field';
import { Select } from '../../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Textarea } from '../../ui/textarea';
import { Badge, Button, EmptyState, SearchInput } from './AdminUI';

export function StatusBadge({ status, label }: { status: string; label: string }) {
  const tone = ['active', 'delivered', 'resolved', 'reconciled', 'paid'].includes(status)
    ? 'green'
    : ['rejected', 'hidden', 'suspended', 'cancelled', 'dismissed'].includes(status)
      ? 'red'
      : ['pending', 'open', 'unpaid'].includes(status)
        ? 'amber'
        : 'blue';
  return <Badge tone={tone}>{label}</Badge>;
}

export function DetailFields({ fields }: { fields: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-4 text-sm sm:grid-cols-2">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="mb-1 text-xs text-[var(--text-muted)]">{label}</dt>
          <dd className="break-words whitespace-pre-line tabular-nums text-[var(--text-primary)]">
            {value || '—'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface TableColumn<T> {
  title: string;
  render: (row: T) => ReactNode;
}

export function ManagementTable<T extends { id: string }>({
  rows,
  columns,
  searchText,
  filters = [],
  searchPlaceholder,
  onExport,
  paginate = true,
}: {
  rows: T[];
  columns: TableColumn<T>[];
  searchText: (row: T) => string;
  searchPlaceholder?: string;
  onExport?: (rows: T[]) => void;
  paginate?: boolean;
  filters?: { key: keyof T; label: string; options: { value: string; label: string }[] }[];
}) {
  const { t } = useTranslation('admin');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const visible = rows.filter(
    (row) =>
      searchText(row).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()) &&
      filters.every(
        (filter) =>
          !selected[String(filter.key)] || String(row[filter.key]) === selected[String(filter.key)],
      ),
  );
  const pages = Math.max(1, Math.ceil(visible.length / 8));
  const currentPage = Math.min(page, pages);
  const currentRows = paginate ? visible.slice((currentPage - 1) * 8, currentPage * 8) : visible;
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="min-w-48 flex-1">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder={searchPlaceholder ?? t('shared.searchCodeOrName')}
          />
        </div>
        {filters.map((filter) => (
          <Select
            key={String(filter.key)}
            aria-label={filter.label}
            containerClassName="w-auto min-w-36"
            className="text-xs"
            value={selected[String(filter.key)] ?? ''}
            onChange={(event) => {
              setSelected((previous) => ({ ...previous, [filter.key]: event.target.value }));
              setPage(1);
            }}
          >
            <option value="">{filter.label}</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        ))}
        {onExport && (
          <Button variant="secondary" disabled={!visible.length} onClick={() => onExport(visible)}>
            {t('shared.exportCsv')}
          </Button>
        )}
      </div>
      {currentRows.length ? (
        <Table className="min-w-[720px] text-left text-xs">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((column) => (
                <TableHead
                  key={column.title}
                  className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]"
                >
                  {column.title}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentRows.map((row) => (
              <TableRow key={row.id} className="align-top">
                {columns.map((column) => (
                  <TableCell key={column.title} className="p-3 leading-5">
                    {column.render(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState text={t('shared.emptyFiltered')} />
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums text-[var(--text-muted)]">
        <span>
          {t('shared.resultsCount', { count: visible.length })}
          {paginate ? t('shared.pageOf', { page: currentPage, pages }) : t('shared.inCurrentPage')}
        </span>
        {paginate && (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              {t('shared.prev')}
            </Button>
            <Button
              variant="secondary"
              disabled={currentPage === pages}
              onClick={() => setPage(currentPage + 1)}
            >
              {t('shared.next')}
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

export function labelOptions(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}

export function DecisionDialog({
  title,
  description,
  onClose,
  onConfirm,
  requireReason = true,
}: {
  title: string;
  description: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  requireReason?: boolean;
}) {
  const { t } = useTranslation('admin');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      size="md"
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (requireReason && !reason.trim()) {
            setError(t('shared.reasonRequiredErr'));
            return;
          }
          onConfirm(reason.trim());
        }}
      >
        <div className="space-y-4 px-6 py-4">
          <p className="text-sm leading-6 text-[var(--text-secondary)]">{description}</p>
          <FormField
            label={requireReason ? t('shared.reasonLabel') : t('shared.reconcileNoteLabel')}
            error={error || undefined}
          >
            <Textarea
              value={reason}
              rows={3}
              maxLength={1000}
              error={!!error}
              onChange={(event) => {
                setReason(event.target.value);
                setError('');
              }}
            />
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            {t('shared.cancel')}
          </Button>
          <Button type="submit">{t('shared.confirm')}</Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
