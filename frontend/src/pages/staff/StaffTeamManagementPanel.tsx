import { useState, useEffect, useRef, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, UserPlus, RefreshCw, Users, CheckCircle } from 'lucide-react';
import { listStaff, inviteStaff } from '@/features/admin/services/admin';
import type { StaffUser } from '@/features/admin/types/admin.types';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  FormField,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui';
import { getIntlLocale } from '../../i18n/config';
import { toUserErrorMessage } from '../../lib/apiErrors';

interface StaffTeamManagementPanelProps {
  notify: (message: string) => void;
}

export default function StaffTeamManagementPanel({ notify }: StaffTeamManagementPanelProps) {
  const { t, i18n } = useTranslation('staff');
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);
  const [staffError, setStaffError] = useState('');
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffFullName, setStaffFullName] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const staffRequestInFlight = useRef(false);
  const [staffPending, setStaffPending] = useState(false);
  const [staffFormError, setStaffFormError] = useState('');

  const fetchStaffList = async () => {
    setIsLoadingStaff(true);
    setStaffError('');
    try {
      const res = await listStaff({ limit: 50 });
      setStaffList(res.items || []);
    } catch (err: unknown) {
      setStaffError(toUserErrorMessage(err, t('team.loadErr')));
    } finally {
      setIsLoadingStaff(false);
    }
  };

  useEffect(() => {
    void fetchStaffList();
  }, []);

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (staffRequestInFlight.current) return;
    if (!staffEmail.trim() || !staffFullName.trim()) {
      setStaffFormError(t('team.missingFieldsErr'));
      return;
    }
    staffRequestInFlight.current = true;
    setStaffPending(true);
    setStaffFormError('');
    try {
      // Invite endpoint sends activation email; never passes a raw password directly.
      const res = await inviteStaff({
        email: staffEmail.trim(),
        fullName: staffFullName.trim(),
        phoneNumber: staffPhone.trim() || undefined,
      });
      notify(
        t('team.invitedToast', {
          message: res.message,
          email: res.assignedEmail,
        }),
      );
      setShowAddStaffModal(false);
      setStaffEmail('');
      setStaffFullName('');
      setStaffPhone('');
      // Current list includes activated accounts only, excluding pending invitations.
    } catch (err: unknown) {
      setStaffFormError(toUserErrorMessage(err, t('team.inviteErr')));
    } finally {
      staffRequestInFlight.current = false;
      setStaffPending(false);
    }
  };

  return (
    <Card className="mt-4 rounded-2xl p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-default)] pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
            <BadgeCheck className="h-6 w-6 text-[var(--color-primary)]" aria-hidden="true" />
            {t('team.title')}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t('team.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => setShowAddStaffModal(true)} className="font-bold">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {t('team.addBtn')}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void fetchStaffList()}
            disabled={isLoadingStaff}
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoadingStaff ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {t('team.refresh')}
          </Button>
        </div>
      </div>

      {staffError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {staffError}
        </div>
      )}

      {isLoadingStaff ? (
        <div role="status" aria-label={t('team.loading')} className="space-y-3 py-8">
          <Skeleton variant="text" lines={4} />
        </div>
      ) : staffList.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" aria-hidden="true" />}
          title={t('team.empty')}
        />
      ) : (
        <Table regionLabel={t('team.title')}>
          <TableHeader>
            <TableRow>
              <TableHead>{t('team.cols.fullName')}</TableHead>
              <TableHead>{t('team.cols.email')}</TableHead>
              <TableHead>{t('team.cols.phone')}</TableHead>
              <TableHead>{t('team.cols.role')}</TableHead>
              <TableHead>{t('team.cols.status')}</TableHead>
              <TableHead>{t('team.cols.createdAt')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staffList.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-semibold text-[var(--text-primary)]">
                  {s.fullName}
                </TableCell>
                <TableCell className="text-[var(--text-secondary)]">{s.email}</TableCell>
                <TableCell className="tabular-nums text-[var(--text-secondary)]">
                  {s.phoneNumber || '—'}
                </TableCell>
                <TableCell>
                  <Badge variant="primary">{t('header.supportStaffRole')}</Badge>
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                    {t('team.activeStatus')}
                  </span>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs tabular-nums text-[var(--text-muted)]">
                  {new Date(s.createdAt).toLocaleDateString(getIntlLocale(i18n.language))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Admin invites staff via personal email; staff set their own password via activation link. */}
      <Dialog
        open={showAddStaffModal}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !staffPending) setShowAddStaffModal(false);
        }}
        size="md"
        closeOnEsc={!staffPending}
        closeOnOverlay={!staffPending}
        showCloseButton={!staffPending}
        closeLabel={t('header.closeAria')}
      >
        <DialogHeader>
          <DialogTitle>{t('team.modalTitle')}</DialogTitle>
          <DialogDescription>{t('team.modalDesc')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreateStaff}>
          <div className="space-y-3.5 px-6 py-4">
            {staffFormError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                {staffFormError}
              </div>
            )}

            <FormField label={t('team.emailLabel')} required>
              <Input
                type="email"
                required
                placeholder={t('team.emailPlaceholder')}
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                disabled={staffPending}
              />
            </FormField>

            <FormField label={t('team.fullNameLabel')} required>
              <Input
                type="text"
                required
                placeholder={t('team.fullNamePlaceholder')}
                value={staffFullName}
                onChange={(e) => setStaffFullName(e.target.value)}
                disabled={staffPending}
              />
            </FormField>

            <FormField label={t('team.phoneLabel')}>
              <Input
                type="tel"
                placeholder={t('team.phonePlaceholder')}
                value={staffPhone}
                onChange={(e) => setStaffPhone(e.target.value)}
                disabled={staffPending}
              />
            </FormField>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddStaffModal(false)}
              disabled={staffPending}
            >
              {t('team.cancel')}
            </Button>
            <Button type="submit" loading={staffPending}>
              {staffPending ? t('team.sendingInvite') : t('team.sendInvite')}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </Card>
  );
}
