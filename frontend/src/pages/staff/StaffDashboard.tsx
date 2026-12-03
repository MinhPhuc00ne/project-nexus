import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Headphones, Inbox, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { sectionContent, type StaffSection } from './staffNavigationData';
import StaffSidebar from './StaffSidebar';
import StaffHeader from './StaffHeader';
import StaffTeamManagementPanel from './StaffTeamManagementPanel';
import StaffTicketChatPanel from './StaffTicketChatPanel';
import StaffDisputesPanel from './StaffDisputesPanel';
import StaffOrdersPanel from './StaffOrdersPanel';
import StaffBannersPanel from './StaffBannersPanel';
import StaffAuctionSupportPanel from './StaffAuctionSupportPanel';
import StaffReviewsPanel from './StaffReviewsPanel';
import StaffAdminRequestsPanel from './StaffAdminRequestsPanel';

export type { StaffSection };

export default function StaffDashboard({
  initialSection = 'inbox',
}: {
  initialSection?: StaffSection;
}) {
  const { t } = useTranslation('staff');
  const navigate = useNavigate();
  const { user, storedUser, isAdmin, isLoading } = useAuth();
  const account = user || storedUser;
  const managementAccess = isLoading ? 'loading' : isAdmin ? 'allowed' : 'denied';

  const [activeNavigation, setActiveNavigation] = useState<StaffSection>(initialSection);
  const [searchText, setSearchText] = useState('');
  const [toast, setToast] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    setActiveNavigation(initialSection);
  }, [initialSection]);

  const notify = (message: string): void => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2800);
  };

  const sectionKey = activeNavigation;
  const fallbackContent = sectionContent[activeNavigation];
  const sectionTitle = t(`sections.${sectionKey}.title`, { defaultValue: fallbackContent.title });
  const sectionDescription = t(`sections.${sectionKey}.description`, {
    defaultValue: fallbackContent.description,
  });
  const sectionTopics: string[] =
    sectionKey === 'auctionSupport'
      ? (t(`sections.${sectionKey}.topics`, { returnObjects: true }) as string[])
      : [];

  if (activeNavigation === 'team' && managementAccess !== 'allowed') {
    return (
      <main className="min-h-dvh bg-[var(--bg-canvas)] p-8 text-[var(--text-primary)]">
        <p role="status" className="text-sm text-[var(--text-secondary)]">
          {managementAccess === 'loading'
            ? t('dashboard.checkingPermission')
            : t('dashboard.adminOnlyNotice')}
        </p>
        {managementAccess === 'denied' && (
          <button
            type="button"
            onClick={() => navigate('/staff/inbox')}
            className="mt-4 min-h-11 cursor-pointer text-sm font-semibold text-[var(--color-primary)] hover:underline sm:min-h-9"
          >
            {t('dashboard.backToInbox')}
          </button>
        )}
      </main>
    );
  }

  return (
    <div
      data-staff="shell"
      className="nexus-shell nexus-dashboard [--staff-ink:var(--text-primary)] [--staff-line:var(--border-default)] [--staff-primary:var(--color-primary)] [--staff-primary-soft:rgba(59,91,219,0.12)] [--staff-primary-strong:var(--color-primary-hover)] [--staff-accent:var(--color-primary)] [--staff-accent-strong:var(--color-primary-hover)] grid [grid-template-columns:256px_minmax(0,_1fr)] max-[1023px]:block h-screen overflow-hidden bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
    >
      <StaffSidebar
        activeNavigation={activeNavigation}
        onSelectNavigation={setActiveNavigation}
        managementAccess={managementAccess}
        isSidebarOpen={isSidebarOpen}
        onCloseSidebar={() => setIsSidebarOpen(false)}
      />

      <div className="[grid-column:2] min-w-0 flex flex-col h-screen overflow-hidden max-[768px]:[grid-column:auto] max-[768px]:h-auto max-[768px]:overflow-visible">
        <StaffHeader account={account} onOpenSidebar={() => setIsSidebarOpen(true)} />

        <main
          className={`w-full min-w-0 flex-1 min-h-0 flex flex-col ${
            activeNavigation === 'inbox'
              ? 'overflow-hidden max-[768px]:overflow-visible px-3 pt-2 pb-3 lg:px-4 lg:pt-2.5 lg:pb-3.5 max-w-full'
              : 'overflow-y-auto px-5 pb-6 pt-4 max-w-[1800px] mx-auto custom-scrollbar'
          }`}
        >
          {activeNavigation === 'inbox' ? (
            <div className="flex items-center justify-between pb-2 shrink-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                <span>{t('dashboard.channelBreadcrumb')}</span>
                <ChevronRight size={12} aria-hidden="true" />
                <b className="font-semibold text-[var(--text-primary)]">{sectionTitle}</b>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] shadow-xs">
                  <Headphones
                    size={13}
                    className="text-[var(--color-primary)]"
                    aria-hidden="true"
                  />
                  <span>{t('dashboard.staffSession')}</span>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="staff-breadcrumb flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                <span>{t('dashboard.channelBreadcrumb')}</span>
                <ChevronRight size={13} aria-hidden="true" />
                <b className="font-semibold text-[var(--text-secondary)]">{sectionTitle}</b>
              </div>
              <div className="[&_h1]:[max-width:500px] [&_h1]:[line-height:1.16] [&_p]:mb-0 max-[760px]:flex-col mt-2.5 flex items-start justify-between gap-4">
                <div>
                  <h1 className="m-0 text-[clamp(20px,2vw,27px)] font-black tracking-[-0.035em] text-[var(--text-primary)]">
                    {sectionTitle}
                  </h1>
                  <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                    {sectionDescription}
                  </p>
                </div>
                <div className="max-[760px]:w-full max-[760px]:flex-wrap max-[420px]:[&_>_*]:[flex:1_1_auto] flex items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[10px] font-medium leading-tight text-[var(--text-secondary)] shadow-xs">
                    <Headphones
                      size={16}
                      className="text-[var(--color-primary)]"
                      aria-hidden="true"
                    />
                    <span>{t('dashboard.workSession')}</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeNavigation === 'team' ? (
            <StaffTeamManagementPanel notify={notify} />
          ) : activeNavigation === 'disputes' ? (
            <StaffDisputesPanel />
          ) : activeNavigation === 'orders' ? (
            <StaffOrdersPanel />
          ) : activeNavigation === 'banners' ? (
            <StaffBannersPanel />
          ) : activeNavigation === 'reviews' ? (
            <StaffReviewsPanel />
          ) : activeNavigation === 'requests' ? (
            <StaffAdminRequestsPanel notify={notify} />
          ) : activeNavigation === 'auctionSupport' ? (
            <StaffAuctionSupportPanel />
          ) : activeNavigation !== 'inbox' ? (
            <section
              className="mt-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-sm"
              aria-label={sectionTitle}
            >
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {t('dashboard.trackingScopeTitle')}
              </h2>
              <ul className="mt-4 grid gap-3 md:grid-cols-3">
                {sectionTopics.map((topic) => (
                  <li
                    key={topic}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 text-sm leading-6 text-[var(--text-secondary)]"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
              <div
                role="status"
                className="mt-6 rounded-xl border border-dashed border-[var(--border-default)] px-6 py-12 text-center"
              >
                <Inbox
                  className="mx-auto mb-3 text-[var(--text-muted)]"
                  size={28}
                  aria-hidden="true"
                />
                <h3 className="font-semibold text-[var(--text-primary)]">
                  {t('dashboard.noDataTitle')}
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  {t('dashboard.noDataFallback', { title: sectionTitle.toLowerCase() })}
                </p>
              </div>
            </section>
          ) : (
            <StaffTicketChatPanel
              searchText={searchText}
              onSearchChange={setSearchText}
              notify={notify}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-[80] flex max-w-[min(420px,calc(100vw-32px))] items-center gap-2 rounded-lg border border-emerald-200 bg-[var(--bg-surface)] px-4 py-3 text-xs font-bold text-emerald-700 shadow-lg dark:border-emerald-900/60 dark:text-emerald-300 [&_svg]:shrink-0"
        >
          <Check size={16} aria-hidden="true" />
          {toast}
        </div>
      )}
    </div>
  );
}
