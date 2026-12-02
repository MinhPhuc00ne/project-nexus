import { cn } from '../../lib/utils';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../i18n/config';
import i18n from '../../i18n/index';
import { toUserErrorMessage } from '@/lib/apiErrors';
import {
  Box as CodeSandboxOutlined,
  Clock as ClockCircleOutlined,
  Clock3 as FieldTimeOutlined,
  History as HistoryOutlined,
  Wrench as BuildOutlined,
  Plus as PlusOutlined,
  PlayCircle as PlayCircleOutlined,
  Search as SearchOutlined,
  ShieldCheck as SafetyCertificateOutlined,
} from 'lucide-react';
import { useSellerWorkspace } from '../../components/seller/SellerWorkspace';
import SellerAuctionCard from '../../components/seller/SellerAuctionCard';
import {
  Badge,
  EmptyState,
  ModuleNotice,
  PageHeading,
  Panel,
  SellerButton,
  SellerLink,
  StatCard,
} from '../../components/seller/SellerUI';
import { money, type SellerAuction } from '../../components/seller/sellerData';
import {
  getAuctionsApi,
  resolveAuctionImageUrl,
  type AuctionEntity,
} from '@/features/auction/services/auction.service';

function toSellerAuction(auction: AuctionEntity, locale: string): SellerAuction {
  const status: SellerAuction['status'] =
    auction.status === 'ACTIVE' || auction.status === 'EXTENDED'
      ? 'live'
      : auction.status === 'SCHEDULED'
        ? 'scheduled'
        : auction.status === 'DRAFT'
          ? 'pending'
          : 'ended';
  const image =
    ((auction.imageUrl ? resolveAuctionImageUrl(auction.imageUrl) : '') ||
      auction.product?.images?.find((item) => item.isThumbnail)?.imageUrl) ??
    auction.product?.images?.[0]?.imageUrl ??
    '';

  return {
    id: auction.id,
    title:
      auction.title ||
      auction.product?.title ||
      i18n.t('auctions.list.defaultTitle', { ns: 'seller' }),
    description:
      status === 'scheduled'
        ? i18n.t('auctions.list.startsAt', {
            ns: 'seller',
            date: new Date(auction.startTime).toLocaleString(locale),
          })
        : i18n.t('auctions.list.endsAt', {
            ns: 'seller',
            date: new Date(auction.endTime).toLocaleString(locale),
          }),
    image,
    price: Number(auction.currentHighestBid || auction.startingPrice || 0),
    bids: auction.totalBidsCount ?? 0,
    itemCount: auction.items?.length ?? (auction.product ? 1 : 0),
    status,
    model: i18n.t('auctions.list.productModel', { ns: 'seller' }),
    consignmentDeadline: auction.consignmentDeadline,
    isConsignmentLocked: auction.isConsignmentLocked,
  };
}

export default function SellerAuctionsPage() {
  const { t, i18n: i18nInstance } = useTranslation('seller');
  const locale = getIntlLocale(i18nInstance.language);
  const { drafts } = useSellerWorkspace();
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [auctions, setAuctions] = useState<SellerAuction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    void getAuctionsApi({ limit: 100 })
      .then((response) => {
        if (active) setAuctions(response.items.map((item) => toSellerAuction(item, locale)));
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(toUserErrorMessage(error, t('auctions.list.loadErr')));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale, t]);

  const rows = auctions.filter(
    (auction) =>
      (tab === 'all' || auction.status === tab) &&
      `${auction.title} ${auction.id}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  const auctionDrafts = drafts.filter((draft) => draft.kind === 'auction');
  const activeCount = auctions.filter((auction) => auction.status === 'live').length;
  const pendingCount = auctions.filter((auction) => auction.status === 'pending').length;
  const scheduledCount = auctions.filter((auction) => auction.status === 'scheduled').length;
  return (
    <div
      className="flex flex-col gap-5.5 min-w-0 [&>[data-seller~=page-stack]]:gap-4 [&_h1]:mt-0 [&_h2]:mt-0 [&_h3]:mt-0 max-[540px]:gap-[17px]"
      data-seller="page-stack"
    >
      <PageHeading
        title={t('auctions.list.pageTitle')}
        description={t('auctions.list.pageDesc')}
        actions={
          <>
            <SellerButton secondary onClick={() => setTab('ended')}>
              <HistoryOutlined className="text-[15px]" aria-hidden="true" />
              {t('auctions.list.historyBtn')}
            </SellerButton>
            <SellerLink to="/seller/auctions/new">
              <PlusOutlined className="text-[16px]" aria-hidden="true" />
              {t('auctions.list.submitBtn')}
            </SellerLink>
          </>
        }
      />
      <ModuleNotice label={t('auctions.list.noticeLabel')} />
      <div
        className="grid [grid-template-columns:repeat(4,_minmax(0,_1fr))] gap-4 min-[1600px]:gap-5 max-[1250px]:gap-3 max-[1050px]:[grid-template-columns:repeat(2,_minmax(0,_1fr))] max-[540px]:gap-2.5"
        data-seller="stats-grid"
      >
        <StatCard
          label={t('auctions.list.statLive')}
          value={isLoading ? '…' : activeCount.toString().padStart(2, '0')}
          detail={t('auctions.list.statLiveDetail')}
          icon={<PlayCircleOutlined className="text-[20px]" aria-hidden="true" />}
        />
        <StatCard
          label={t('auctions.list.statPending')}
          value={isLoading ? '…' : pendingCount.toString().padStart(2, '0')}
          detail={t('auctions.list.statPendingDetail')}
          icon={<BuildOutlined className="text-[20px]" aria-hidden="true" />}
        />
        <StatCard
          label={t('auctions.list.statScheduled')}
          value={isLoading ? '…' : scheduledCount.toString().padStart(2, '0')}
          detail={t('auctions.list.statScheduledDetail')}
          icon={<ClockCircleOutlined className="text-[20px]" aria-hidden="true" />}
        />
        <StatCard
          label={t('auctions.list.statDrafts')}
          value={auctionDrafts.length.toString().padStart(2, '0')}
          detail={t('auctions.list.statDraftsDetail')}
          icon={<CodeSandboxOutlined className="text-[20px]" aria-hidden="true" />}
        />
      </div>
      <div
        className="flex flex-wrap items-center gap-2.5 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-[13px] [&_select]:min-h-11 [&_select]:max-w-full [&_select]:rounded-[7px] [&_select]:border [&_select]:border-[var(--border-default)] [&_select]:bg-[var(--bg-elevated)] [&_select]:px-2.5 [&_select]:py-2 [&_select]:text-[10px] [&_select]:text-[var(--text-primary)] sm:[&_select]:min-h-8.5 max-[540px]:gap-2 max-[540px]:p-[11px] max-[540px]:[&>[data-seller~=search-field]]:min-w-full max-[540px]:[&>[data-seller~=search-field]]:max-w-[none] max-[540px]:[&>[data-seller~=button]]:flex-1 max-[540px]:[&>[data-seller~=button]]:px-2.5 max-[540px]:[&>[data-seller~=button]]:py-2 max-[540px]:[&_select]:flex-1"
        data-seller="toolbar"
      >
        <div
          className="flex flex-wrap items-center gap-1 [&_button]:flex [&_button]:min-h-11 [&_button]:items-center [&_button]:gap-[7px] [&_button]:rounded-[6px] [&_button]:border-0 [&_button]:bg-transparent [&_button]:px-3 [&_button]:py-2 [&_button]:text-[10px] [&_button]:whitespace-nowrap [&_button]:text-[var(--text-muted)] sm:[&_button]:min-h-8 [&_button.is-active]:bg-blue-50 [&_button.is-active]:font-[650] [&_button.is-active]:text-[var(--color-primary)] dark:[&_button.is-active]:bg-blue-950/50 [&_button>span]:rounded-[4px] [&_button>span]:bg-[var(--bg-elevated)] [&_button>span]:px-[5px] [&_button>span]:py-0 [&_button>span]:text-[9px] [&_button.is-active>span]:bg-[var(--color-primary)] [&_button.is-active>span]:text-white max-[540px]:[&_button]:px-2.5 max-[540px]:[&_button]:py-[7px] max-[540px]:[&_button]:text-[9px]"
          data-seller="tabs"
        >
          {(
            [
              ['all', t('auctions.list.tabAll')],
              ['live', t('auctions.statuses.live')],
              ['pending', t('auctions.statuses.pending')],
              ['scheduled', t('auctions.statuses.scheduled')],
              ['ended', t('auctions.statuses.ended')],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              className={cn(tab === key ? 'is-active' : '')}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <label
          className="flex min-h-11 min-w-[160px] max-w-[330px] flex-1 items-center gap-2 rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[var(--text-muted)] sm:min-h-9 [&_input]:w-full [&_input]:min-w-0 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-[10px] [&_input]:text-[var(--text-primary)] [&_input]:outline-none [&_input::placeholder]:text-[var(--text-muted)]"
          data-seller="search-field"
        >
          <SearchOutlined className="text-[16px]" aria-hidden="true" />
          <input
            aria-label={t('auctions.list.searchAria')}
            placeholder={t('auctions.list.searchPlaceholder')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className="ml-auto whitespace-nowrap">
          <SellerLink to="/seller/auctions/new">
            <PlusOutlined className="text-[15px]" aria-hidden="true" />
            {t('auctions.list.submitBtn')}
          </SellerLink>
        </div>
      </div>
      {isLoading ? (
        <Panel title={t('auctions.list.panelTitle')}>
          <p className="py-8 text-center text-sm text-[var(--text-muted)]">
            {t('auctions.list.loading')}
          </p>
        </Panel>
      ) : loadError ? (
        <Panel title={t('auctions.list.panelTitle')}>
          <div role="alert" className="py-8 text-center text-sm text-red-600 dark:text-red-400">
            {loadError}
          </div>
        </Panel>
      ) : rows.length ? (
        <div
          className="grid [grid-template-columns:repeat(2,_minmax(0,_1fr))] gap-5 max-[1050px]:[grid-template-columns:1fr]"
          data-seller="auction-grid"
        >
          {rows.map((auction) => (
            <SellerAuctionCard key={auction.id} auction={auction} />
          ))}
        </div>
      ) : (
        <Panel title={t('auctions.list.panelTitle')}>
          <EmptyState
            title={
              auctions.length ? t('auctions.list.emptyMatchTitle') : t('auctions.list.emptyTitle')
            }
            description={
              auctions.length ? t('auctions.list.emptyMatchDesc') : t('auctions.list.emptyDesc')
            }
            action={
              <SellerLink to="/seller/auctions/new">
                <PlusOutlined className="text-[15px]" aria-hidden="true" />
                {t('auctions.list.submitBtn')}
              </SellerLink>
            }
          />
        </Panel>
      )}
      {auctionDrafts.length > 0 && (
        <Panel title={t('auctions.list.draftsTitle')} subtitle={t('auctions.list.draftsSubtitle')}>
          <div className="flex flex-col gap-2.5" data-seller="mini-list">
            {auctionDrafts.map((draft) => (
              <div
                key={draft.id}
                className="flex items-center gap-[13px] rounded-[9px] border border-[var(--border-default)] p-[13px] [&>svg]:shrink-0 [&>svg]:text-[var(--color-primary)]! [&_strong]:block [&_strong]:text-[12px] [&_strong]:font-[550] [&_strong]:text-[var(--text-primary)] [&_small]:mt-1 [&_small]:block [&_small]:text-[10px] [&_small]:tabular-nums [&_small]:text-[var(--text-muted)] [&_[data-seller~=badge]]:ml-auto [&_button]:ml-2 max-[540px]:flex-wrap max-[540px]:[&>div]:min-w-[170px] max-[540px]:[&>div]:flex-1 max-[540px]:[&_small]:text-[9px] max-[540px]:[&_[data-seller~=text-button]]:ml-auto"
                data-seller="draft-row"
              >
                <CodeSandboxOutlined className="text-[22px]" aria-hidden="true" />
                <div>
                  <strong>{draft.title}</strong>
                  <small>
                    {money(draft.price)} ·{' '}
                    {t('auctions.list.draftIncrement', { amount: money(draft.increment) })}
                  </small>
                </div>
                <Badge tone="gray">{t('auctions.list.draftBadge')}</Badge>
              </div>
            ))}
          </div>
        </Panel>
      )}
      <div
        className="grid [grid-template-columns:repeat(3,_minmax(0,_1fr))] gap-4.5 max-[1050px]:gap-3 max-[540px]:[grid-template-columns:1fr]"
        data-seller="policy-grid"
      >
        <div
          className="rounded-[11px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-[21px] [&>svg]:mb-3 [&>svg]:text-[var(--color-primary)]! [&_h3]:mb-[9px] [&_h3]:text-[12px] [&_h3]:font-semibold [&_h3]:text-[var(--text-primary)] [&_p]:m-0 [&_p]:text-[11px] [&_p]:leading-[1.9] [&_p]:text-[var(--text-secondary)] max-[1050px]:p-[17px] max-[760px]:[&_h3]:text-[11px] max-[760px]:[&_p]:text-[10px] max-[540px]:grid max-[540px]:[grid-template-columns:24px_1fr] max-[540px]:gap-x-3 max-[540px]:p-4.5 max-[540px]:[&>svg]:[grid-row:1/3] max-[540px]:[&>svg]:m-0 max-[540px]:[&_h3]:[margin:0_0_7px] max-[540px]:[&_h3]:text-[12px] max-[540px]:[&_p]:text-[10px]"
          data-seller="policy"
        >
          <FieldTimeOutlined className="text-[22px]" aria-hidden="true" />
          <h3>{t('auctions.list.policy1Title')}</h3>
          <p>{t('auctions.list.policy1Body')}</p>
        </div>
        <div
          className="rounded-[11px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-[21px] [&>svg]:mb-3 [&>svg]:text-[var(--color-primary)]! [&_h3]:mb-[9px] [&_h3]:text-[12px] [&_h3]:font-semibold [&_h3]:text-[var(--text-primary)] [&_p]:m-0 [&_p]:text-[11px] [&_p]:leading-[1.9] [&_p]:text-[var(--text-secondary)] max-[1050px]:p-[17px] max-[760px]:[&_h3]:text-[11px] max-[760px]:[&_p]:text-[10px] max-[540px]:grid max-[540px]:[grid-template-columns:24px_1fr] max-[540px]:gap-x-3 max-[540px]:p-4.5 max-[540px]:[&>svg]:[grid-row:1/3] max-[540px]:[&>svg]:m-0 max-[540px]:[&_h3]:[margin:0_0_7px] max-[540px]:[&_h3]:text-[12px] max-[540px]:[&_p]:text-[10px]"
          data-seller="policy"
        >
          <SafetyCertificateOutlined className="text-[22px]" aria-hidden="true" />
          <h3>{t('auctions.list.policy2Title')}</h3>
          <p>{t('auctions.list.policy2Body')}</p>
        </div>
        <div
          className="rounded-[11px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-[21px] [&>svg]:mb-3 [&>svg]:text-[var(--color-primary)]! [&_h3]:mb-[9px] [&_h3]:text-[12px] [&_h3]:font-semibold [&_h3]:text-[var(--text-primary)] [&_p]:m-0 [&_p]:text-[11px] [&_p]:leading-[1.9] [&_p]:text-[var(--text-secondary)] max-[1050px]:p-[17px] max-[760px]:[&_h3]:text-[11px] max-[760px]:[&_p]:text-[10px] max-[540px]:grid max-[540px]:[grid-template-columns:24px_1fr] max-[540px]:gap-x-3 max-[540px]:p-4.5 max-[540px]:[&>svg]:[grid-row:1/3] max-[540px]:[&>svg]:m-0 max-[540px]:[&_h3]:[margin:0_0_7px] max-[540px]:[&_h3]:text-[12px] max-[540px]:[&_p]:text-[10px]"
          data-seller="policy"
        >
          <CodeSandboxOutlined className="text-[22px]" aria-hidden="true" />
          <h3>{t('auctions.list.policy3Title')}</h3>
          <p>{t('auctions.list.policy3Body')}</p>
        </div>
      </div>
    </div>
  );
}
