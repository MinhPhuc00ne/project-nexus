import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { dashboardChrome } from '../../components/dashboard/dashboardChrome';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../../components/common/SafeImage';
import { navigation, staffSectionPaths, type StaffSection } from './staffNavigationData';

interface StaffSidebarProps {
  activeNavigation: StaffSection;
  onSelectNavigation: (section: StaffSection) => void;
  managementAccess: 'loading' | 'allowed' | 'denied';
  isSidebarOpen: boolean;
  onCloseSidebar: () => void;
}

export default function StaffSidebar({
  activeNavigation,
  onSelectNavigation,
  managementAccess,
  isSidebarOpen,
  onCloseSidebar,
}: StaffSidebarProps) {
  const { t } = useTranslation('staff');
  const navigate = useNavigate();

  return (
    <>
      <aside
        className={`${dashboardChrome.sidebar} ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className={dashboardChrome.sidebarBrand}>
          <SafeImage
            src="/images/logo.png"
            fallbackSrc={DEFAULT_IMAGE_FALLBACK}
            alt="NEXUS"
            className="h-16 w-44 max-w-full object-contain"
          />
          <button
            type="button"
            className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] lg:hidden"
            aria-label={t('sidebar.closeMenu')}
            onClick={onCloseSidebar}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className={`${dashboardChrome.sidebarLabel} mt-6 px-6`}>
          {t('sidebar.sectionTitle')}
        </div>
        <nav
          className="flex-1 space-y-1 overflow-y-auto px-3 pb-6"
          aria-label={t('sidebarNavAria')}
        >
          {navigation
            .filter(({ key }) => key !== 'team' || managementAccess === 'allowed')
            .map(({ key, i18nKey, icon: Icon }) => (
              <button
                type="button"
                className={`${dashboardChrome.navItem} w-full cursor-pointer text-left ${activeNavigation === key ? dashboardChrome.navActive + ' is-active' : dashboardChrome.navIdle}`}
                key={key}
                aria-current={activeNavigation === key ? 'page' : undefined}
                onClick={() => {
                  onSelectNavigation(key);
                  navigate(staffSectionPaths[key]);
                  onCloseSidebar();
                }}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{t(i18nKey)}</span>
              </button>
            ))}
        </nav>
        <div className="mt-auto border-t border-[var(--border-default)] p-4">
          <div className="rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2.5 text-[10px] font-medium text-[var(--color-primary)] dark:border-blue-900/50 dark:bg-blue-950/35">
            <span>{t('sidebar.gatewayBadge')}</span>
          </div>
        </div>
      </aside>
      {isSidebarOpen && (
        <button
          type="button"
          className={dashboardChrome.sidebarBackdrop}
          aria-label={t('sidebar.closeMenu')}
          onClick={onCloseSidebar}
        />
      )}
    </>
  );
}
