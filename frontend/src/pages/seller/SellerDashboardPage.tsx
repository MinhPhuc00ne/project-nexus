import { Link } from 'react-router-dom';
import { ArrowRight as ArrowRightOutlined } from 'lucide-react';
import {
  ExternalLink as ExportOutlined,
  Box as CodeSandboxOutlined,
  Calendar as CalendarOutlined,
  Clock as ClockCircleOutlined,
  ShieldCheck as SafetyCertificateOutlined,
  Store as ShopOutlined,
  Truck as TruckOutlined,
  WalletCards as WalletOutlined,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getIntlLocale } from '../../i18n/config';
import { ModuleNotice, Panel, PolicyCards } from '../../components/seller/SellerUI';
import {
  StoreIdentity,
  SellerStats,
  RevenuePanels,
  OrdersPreview,
  AuctionsPreview,
  WalletPanel,
} from '../../components/seller/SellerOverviewPanels';

export default function SellerDashboardPage({ home = false }: { home?: boolean }) {
  const { t, i18n } = useTranslation('seller');
  return (
    <div
      className="flex flex-col gap-5.5 min-w-0 [&>[data-seller~=page-stack]]:gap-4 [&_h1]:mt-0 [&_h2]:mt-0 [&_h3]:mt-0 max-[540px]:gap-[17px]"
      data-seller="page-stack"
    >
      <div
        className="mb-0.5 flex items-center justify-between gap-4.5 [&_h1]:[margin:5px_0_4px] [&_h1]:text-[26px] [&_h1]:leading-[1.4] [&_h1]:font-bold [&_h1]:tracking-[-0.9px] [&_h1]:text-[var(--text-primary)] [&_p]:m-0 [&_p]:text-[12px] [&_p]:text-[var(--text-muted)] max-[1050px]:[&_h1]:text-[23px] max-[760px]:items-start max-[760px]:[&_h1]:text-[23px] max-[540px]:[&_h1]:max-w-[260px] max-[540px]:[&_h1]:text-[21px] max-[540px]:[&_p]:text-[10px]"
        data-seller="overview-intro"
      >
        <div>
          <span
            className="text-[9px] font-bold tracking-[1.7px] text-[var(--color-primary)] max-[540px]:text-[8px]"
            data-seller="eyebrow"
          >
            {t('dashboard.eyebrow')}
          </span>
          <h1>{home ? t('dashboard.homeTitle') : t('dashboard.overviewTitle')}</h1>
          <p>{home ? t('dashboard.homeSubtitle') : t('dashboard.overviewSubtitle')}</p>
        </div>
        <span
          className="flex items-center gap-2 whitespace-nowrap rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] tabular-nums text-[var(--text-secondary)] max-[760px]:p-[7px] max-[760px]:text-[9px] max-[540px]:hidden"
          data-seller="date"
        >
          <CalendarOutlined className="text-[15px]" aria-hidden="true" />
          {new Date().toLocaleDateString(getIntlLocale(i18n.language))}
        </span>
      </div>
      <StoreIdentity />
      {home && (
        <div
          className="grid [grid-template-columns:repeat(4,_minmax(0,_1fr))] gap-[13px] [&>a]:flex [&>a]:min-h-11 [&>a]:items-center [&>a]:gap-3 [&>a]:rounded-[10px] [&>a]:border [&>a]:border-[var(--border-default)] [&>a]:bg-[var(--bg-surface)] [&>a]:px-3.5 [&>a]:py-4 [&>a]:text-inherit [&>a]:transition-[box-shadow,transform,border-color] [&>a:hover]:-translate-y-0.5 [&>a:hover]:border-[var(--color-primary)]/40 [&>a:hover]:shadow-sm [&_i]:grid [&_i]:h-9.5 [&_i]:w-9.5 [&_i]:shrink-0 [&_i]:place-items-center [&_i]:rounded-[9px] [&_i]:bg-blue-50 [&_i]:text-[var(--color-primary)] dark:[&_i]:bg-blue-950/50 [&_strong]:block [&_strong]:text-[11px] [&_strong]:font-semibold [&_strong]:text-[var(--text-primary)] [&_small]:text-[9px] [&_small]:text-[var(--text-muted)] [&>a>svg]:ml-auto [&>a>svg]:shrink-0 [&>a>svg]:text-[var(--text-muted)]! max-[1250px]:gap-2.5 max-[1250px]:[&>a]:gap-[9px] max-[1250px]:[&>a]:px-2.5 max-[1250px]:[&>a]:py-[13px] max-[1250px]:[&_i]:h-8.5 max-[1250px]:[&_i]:w-[31px] max-[1250px]:[&_small]:text-[8px] max-[1250px]:[&>a>svg]:hidden max-[1050px]:[grid-template-columns:repeat(2,_minmax(0,_1fr))] max-[540px]:gap-[9px] max-[540px]:[&>a]:gap-[9px] max-[540px]:[&>a]:p-3 [&_strong]:max-[540px]:text-[10px] [&_small]:max-[540px]:text-[8px] max-[540px]:[&_i]:h-8 max-[540px]:[&_i]:w-[29px] max-[540px]:[&_svg]:w-4.5"
          data-seller="quick-links"
        >
          {[
            [
              '/seller/orders',
              TruckOutlined,
              t('dashboard.quickLinks.ordersTitle'),
              t('dashboard.quickLinks.ordersDesc'),
            ],
            [
              '/seller/auctions',
              CodeSandboxOutlined,
              t('dashboard.quickLinks.auctionsTitle'),
              t('dashboard.quickLinks.auctionsDesc'),
            ],
            [
              '/seller/products',
              ShopOutlined,
              t('dashboard.quickLinks.productsTitle'),
              t('dashboard.quickLinks.productsDesc'),
            ],
            [
              '/seller/finance',
              WalletOutlined,
              t('dashboard.quickLinks.financeTitle'),
              t('dashboard.quickLinks.financeDesc'),
            ],
          ].map(([to, Icon, title, text]) => {
            const ItemIcon = Icon as typeof TruckOutlined;
            return (
              <Link key={String(to)} to={String(to)}>
                <i>
                  <ItemIcon className="text-[21px]" aria-hidden="true" />
                </i>
                <span>
                  <strong>{String(title)}</strong>
                  <small>{String(text)}</small>
                </span>
                <ExportOutlined className="text-[17px]" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      )}
      <ModuleNotice label={t('dashboard.moduleNoticeLabel')} />
      <SellerStats />
      <RevenuePanels compact={home} />
      <div
        className="grid [grid-template-columns:repeat(2,_minmax(0,_1fr))] gap-5 max-[1050px]:[grid-template-columns:1fr]"
        data-seller="two-columns"
      >
        <OrdersPreview />
        <AuctionsPreview />
      </div>
      {home && <AuctionsPreview full />}
      <div
        className="grid [grid-template-columns:repeat(2,_minmax(0,_1fr))] gap-5 max-[1050px]:[grid-template-columns:1fr]"
        data-seller="two-columns"
      >
        <WalletPanel />
        <Panel
          title={t('dashboard.partnerTitle')}
          subtitle={t('dashboard.partnerSubtitle')}
          action={<SafetyCertificateOutlined className="text-[19px]" aria-hidden="true" />}
        >
          <div
            className="flex flex-col gap-3.5 [&>div]:flex [&>div]:items-start [&>div]:gap-2.5 [&>div]:rounded-[9px] [&>div]:border [&>div]:border-[var(--border-default)] [&>div]:bg-[var(--bg-elevated)] [&>div]:p-[13px] [&_svg]:mt-[1px] [&_svg]:w-4.5 [&_svg]:shrink-0 [&_svg]:text-[var(--color-primary)]! [&_strong]:text-[11px] [&_strong]:font-[550] [&_strong]:text-[var(--text-primary)] [&_p]:[margin:4px_0_0] [&_p]:text-[10px] [&_p]:leading-[1.8] [&_p]:text-[var(--text-secondary)]"
            data-seller="checklist"
          >
            <div>
              <SafetyCertificateOutlined className="text-[18px]" aria-hidden="true" />
              <span>
                <strong>{t('dashboard.partner.infoTitle')}</strong>
                <p>{t('dashboard.partner.infoDesc')}</p>
              </span>
            </div>
            <div>
              <TruckOutlined className="text-[18px]" aria-hidden="true" />
              <span>
                <strong>{t('dashboard.partner.shippingTitle')}</strong>
                <p>{t('dashboard.partner.shippingDesc')}</p>
              </span>
            </div>
            <div>
              <ClockCircleOutlined className="text-[18px]" aria-hidden="true" />
              <span>
                <strong>{t('dashboard.partner.supportTitle')}</strong>
                <p>{t('dashboard.partner.supportDesc')}</p>
              </span>
            </div>
          </div>
          <Link
            className="inline-flex min-h-11 items-center gap-1.5 border-0 bg-transparent p-0 text-[10px] font-[550] text-[var(--color-primary)] hover:underline sm:min-h-8"
            data-seller="text-button"
            to="/seller/settings"
          >
            {t('dashboard.completeShop')}{' '}
            <ArrowRightOutlined className="text-[14px]" aria-hidden="true" />
          </Link>
        </Panel>
      </div>
      {!home && <PolicyCards />}
      <div
        className="flex items-center gap-2 px-0 py-[5px] text-[10px] text-[var(--text-muted)] [&>svg]:shrink-0 [&>[data-seller~=button]]:ml-auto max-[760px]:flex-wrap max-[760px]:items-start max-[760px]:leading-[1.8] max-[760px]:[&>span]:flex-1 max-[760px]:[&>[data-seller~=button]]:ml-[23px] max-[540px]:[&_[data-seller~=button]]:text-[9px]!"
        data-seller="bottom-note"
      >
        <SafetyCertificateOutlined className="text-[15px]" aria-hidden="true" />
        <span>{t('dashboard.bottomNoteApi')}</span>
      </div>
    </div>
  );
}
