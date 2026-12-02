import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Role } from '@nexus/contracts';
import { formatCurrency } from '../../i18n/formatters';
import {
  User,
  Wallet,
  Award,
  ShieldCheck,
  Store,
  Package,
  Gavel,
  Heart,
  LogOut,
  ArrowLeftRight,
} from 'lucide-react';
import type { UserProfile } from '@/features/account/types/user.types';
import { clearAuthSession } from '@/features/auth/services/auth';
import { useAuth } from '../../contexts/AuthContext';
import { toUserErrorMessage } from '../../lib/apiErrors';
import { useToast } from '../ToastNotification';
import LogoutConfirmDialog from '../auth/LogoutConfirmDialog';
import SafeImage from '../common/SafeImage';
import { Badge, Button } from '../ui';
import { ROUTES } from '../../routes/paths';

interface UserDropdownMenuProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  displayUserName: string;
  displayUserEmail?: string;
  displayUserAvatar?: string | null;
  onLogoutClick?: () => void;
}

export const UserDropdownMenu: React.FC<UserDropdownMenuProps> = ({
  isOpen,
  onClose,
  profile,
  displayUserName,
  displayUserEmail,
  displayUserAvatar,
  onLogoutClick,
}) => {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const toast = useToast();
  const { switchActiveMode } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  if (!isOpen && !showLogoutConfirm) return null;

  const isSellerAccount = profile?.role === Role.SELLER;
  const isSellerModeActive =
    isSellerAccount && Boolean(profile?.isSellerActive) && profile?.currentMode === 'SELLER';

  const getRoleBadgeLabel = () => {
    if (profile?.role === Role.ADMIN) return t('header.roleBadges.admin');
    if (profile?.role === Role.SUPPORT_STAFF) return t('header.roleBadges.staff');
    if (isSellerModeActive) return t('header.roleBadges.seller');
    return t('header.roleBadges.buyer');
  };
  const roleBadgeLabel = getRoleBadgeLabel();

  const handleSwitchMode = async () => {
    onClose();
    const targetMode = isSellerModeActive ? 'BUYER' : 'SELLER';
    const targetRoute = isSellerModeActive ? ROUTES.BUYER : ROUTES.SELLER;
    try {
      await switchActiveMode(targetMode);
      navigate(targetRoute);
    } catch (err: unknown) {
      toast.error(toUserErrorMessage(err, t('header.modeSwitchFailed')));
    }
  };

  const navLinkClass =
    'flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 py-2 text-[13px] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9';

  return (
    <>
      {isOpen && !showLogoutConfirm && (
        <div className="animate-home-popover-enter motion-reduce:animate-none absolute right-0 top-[calc(100%+6px)] z-[1100] w-[264px] max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-2 text-[var(--text-primary)] shadow-xl">
          <div className="mb-1.5 flex items-center gap-3 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2.5">
            {displayUserAvatar ? (
              <SafeImage
                src={displayUserAvatar}
                alt={displayUserName}
                aspectRatio="square"
                referrerPolicy="no-referrer"
                containerClassName="size-[38px] shrink-0 rounded-full border border-[var(--border-default)]"
              />
            ) : (
              <div className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white">
                <User size={20} aria-hidden="true" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="m-0 truncate text-sm font-bold text-[var(--text-primary)]">
                {displayUserName}
              </p>
              {displayUserEmail && (
                <p className="m-0 truncate text-xs text-[var(--text-muted)]">{displayUserEmail}</p>
              )}
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <Badge variant="primary" size="sm">
                  {roleBadgeLabel}
                </Badge>
              </div>
            </div>
          </div>

          {profile && (
            <div className="mb-2 space-y-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2.5 text-xs text-[var(--text-secondary)]">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 font-medium text-[var(--text-secondary)]">
                  <Wallet size={12} className="text-[var(--color-primary)]" aria-hidden="true" />{' '}
                  {t('header.walletBalance')}
                </span>
                <strong className="font-bold text-[var(--color-primary)] tabular-nums">
                  {formatCurrency(Number(profile.wallet?.balance ?? 0))}
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 font-medium text-[var(--text-secondary)]">
                  <Award size={12} className="text-[var(--color-primary)]" aria-hidden="true" />{' '}
                  {t('header.reputationScore')}
                </span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {profile.reputationScore} ({profile.trustLevel})
                </span>
              </div>
            </div>
          )}

          {isSellerAccount && (
            <Button
              type="button"
              size="sm"
              onClick={() => void handleSwitchMode()}
              className="mb-1.5 min-h-11 w-full justify-between px-3 text-xs sm:min-h-9"
            >
              <span className="flex items-center gap-2">
                <Store size={14} aria-hidden="true" />
                <span>
                  {isSellerModeActive
                    ? t('header.switchToBuyerShort')
                    : t('header.switchToSellerShort')}
                </span>
              </span>
              <ArrowLeftRight size={13} aria-hidden="true" />
            </Button>
          )}

          {profile?.role === Role.ADMIN && (
            <Link
              to={ROUTES.ADMIN}
              className="mb-1 flex min-h-11 w-full items-center gap-2.5 rounded-md bg-[var(--color-primary)]/10 px-3 py-2 text-[13px] font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9"
              onClick={onClose}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              <span>{t('header.adminConsole')}</span>
            </Link>
          )}

          {(profile?.role === Role.ADMIN || profile?.role === Role.SUPPORT_STAFF) && (
            <Link
              to={ROUTES.STAFF}
              className="mb-1 flex min-h-11 w-full items-center gap-2.5 rounded-md bg-[var(--color-primary)]/10 px-3 py-2 text-[13px] font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-9"
              onClick={onClose}
            >
              <Store size={15} aria-hidden="true" />
              <span>{t('header.staffPortalLink')}</span>
            </Link>
          )}

          <div className="my-1.5 h-px bg-[var(--border-default)]" />

          <Link to={ROUTES.BUYER_PROFILE} className={navLinkClass} onClick={onClose}>
            <User size={15} aria-hidden="true" />
            <span>{t('nav.profile')}</span>
          </Link>

          <Link to={ROUTES.BUYER_ORDERS} className={navLinkClass} onClick={onClose}>
            <Package size={15} aria-hidden="true" />
            <span>{t('header.myOrders')}</span>
          </Link>

          <Link to={ROUTES.BUYER_WALLET} className={navLinkClass} onClick={onClose}>
            <Wallet size={15} aria-hidden="true" />
            <span>{t('footer.nexusPayWallet')}</span>
          </Link>

          <Link to={ROUTES.BUYER_BIDS} className={navLinkClass} onClick={onClose}>
            <Gavel size={15} aria-hidden="true" />
            <span>{t('header.myBids')}</span>
          </Link>

          <Link
            to={`${ROUTES.BUYER_PROFILE}?tab=auction-offers`}
            className={navLinkClass}
            onClick={onClose}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>{t('header.confirmAuctionPurchase')}</span>
          </Link>

          <Link to={ROUTES.BUYER_WISHLIST} className={navLinkClass} onClick={onClose}>
            <Heart size={15} aria-hidden="true" />
            <span>{t('header.wishlist')}</span>
          </Link>

          <div className="my-1.5 h-px bg-[var(--border-default)]" />

          <button
            type="button"
            className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] font-medium text-[var(--color-danger)] transition-colors hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-danger)] sm:min-h-9"
            onClick={() => {
              setShowLogoutConfirm(true);
              onClose();
            }}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      )}
      <LogoutConfirmDialog
        open={showLogoutConfirm}
        accountName={displayUserName}
        onCancel={() => {
          setShowLogoutConfirm(false);
        }}
        onConfirm={() => {
          setShowLogoutConfirm(false);
          onClose();
          clearAuthSession();
          toast.success(t('logoutDialog.successToast'));
          if (onLogoutClick) {
            onLogoutClick();
          } else {
            navigate(ROUTES.LOGIN, { replace: true });
          }
        }}
      />
    </>
  );
};

export default UserDropdownMenu;
