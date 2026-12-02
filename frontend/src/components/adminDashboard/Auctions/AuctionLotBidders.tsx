import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../../i18n/config';
import { formatCurrency } from '../../../i18n/formatters';
import type { AuctionBidItem } from '@/features/auction/services/auction.service';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Badge, EmptyState } from '../shared/AdminUI';

type Props = {
  id: string;
  bids: AuctionBidItem[];
  leadingBidderId: string | null;
};

const KNOWN_BID_STATUSES = ['ACCEPTED', 'SUPERSEDED', 'WINNING', 'REJECTED'] as const;

export default function AuctionLotBidders({ id, bids, leadingBidderId }: Props) {
  const { t, i18n } = useTranslation('admin');
  const locale = getIntlLocale(i18n.language);
  const rows = bids;
  const count = new Set(rows.map((bid) => bid.bidder.id)).size;

  return (
    <section
      id={id}
      aria-label={t('auctions.lotBidders.sectionAria')}
      className="space-y-3 rounded-xl border border-[var(--border-default)] p-4"
    >
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
        {t('auctions.lotBidders.heading')}
      </h3>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs tabular-nums text-[var(--text-secondary)]">
          {t('auctions.lotBidders.summary', { bidders: count, bids: rows.length })}
        </p>
      </div>
      <p className="text-xs text-[var(--text-muted)]">{t('auctions.lotBidders.captionHint')}</p>
      {!rows.length ? (
        <EmptyState text={t('auctions.lotBidders.empty')} />
      ) : (
        <Table className="text-left text-xs">
          <caption className="sr-only">{t('auctions.lotBidders.tableCaption')}</caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]">
                {t('auctions.lotBidders.columns.bidder')}
              </TableHead>
              <TableHead className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]">
                {t('auctions.lotBidders.columns.amount')}
              </TableHead>
              <TableHead className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]">
                {t('auctions.lotBidders.columns.time')}
              </TableHead>
              <TableHead className="h-auto p-3 text-xs font-semibold normal-case tracking-normal text-[var(--text-secondary)]">
                {t('auctions.lotBidders.columns.status')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((bid, index) => {
              const leading =
                index === 0 && bid.bidder.id === leadingBidderId && bid.status !== 'REJECTED';
              const statusLabel = (KNOWN_BID_STATUSES as readonly string[]).includes(bid.status)
                ? t(`auctions.bidStates.${bid.status as (typeof KNOWN_BID_STATUSES)[number]}`)
                : bid.status;
              return (
                <TableRow
                  key={bid.id}
                  className={leading ? 'bg-[var(--color-primary)]/8' : undefined}
                >
                  <TableCell className="min-w-36 p-3">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {bid.bidder.fullName}
                    </p>
                    {leading && (
                      <span className="mt-1 block text-[var(--color-primary)]">
                        {t('auctions.lotBidders.leadingTag')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap p-3 font-semibold tabular-nums text-[var(--color-primary)]">
                    {formatCurrency(Number(bid.bidAmount), i18n.language)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap p-3 tabular-nums text-[var(--text-muted)]">
                    {new Date(bid.placedAt).toLocaleString(locale)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap p-3">
                    <Badge
                      tone={
                        bid.status === 'REJECTED'
                          ? 'red'
                          : bid.status === 'SUPERSEDED'
                            ? 'gray'
                            : 'green'
                      }
                    >
                      {statusLabel}
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
