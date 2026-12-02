import React, { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, BellRing, Check, Mail, Save } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Skeleton,
  Switch,
} from '@/components/ui';
import { toUserErrorMessage } from '@/lib/apiErrors';
import {
  getNotificationPreferences,
  saveNotificationPreferences,
} from '@/features/notifications/services/notifications';
import type {
  NotificationChannel,
  NotificationPreference,
} from '@/features/notifications/types/notification.types';

interface NotificationPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

const channelIcons: Record<NotificationChannel, React.ReactNode> = {
  IN_APP: <Bell size={18} className="text-[var(--color-primary)]" aria-hidden="true" />,
  EMAIL: <Mail size={18} className="text-amber-600 dark:text-amber-400" aria-hidden="true" />,
  PUSH: <BellRing size={18} className="text-violet-600 dark:text-violet-400" aria-hidden="true" />,
};

export const NotificationPreferencesModal: React.FC<NotificationPreferencesModalProps> = ({
  isOpen,
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation('common');
  const baseId = useId();
  const [preferences, setPreferences] = useState<NotificationPreference[]>([
    { channel: 'IN_APP', isEnabled: true },
    { channel: 'EMAIL', isEnabled: true },
    { channel: 'PUSH', isEnabled: false },
  ]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    async function loadPrefs() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await getNotificationPreferences();
        if (active && res?.preferences && Array.isArray(res.preferences)) {
          setPreferences(res.preferences);
        }
      } catch (err) {
        if (active) {
          console.warn('Could not load preferences, using fallback:', err);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadPrefs();
    return () => {
      active = false;
    };
  }, [isOpen]);

  const handleSetEnabled = (channel: NotificationChannel, nextEnabled: boolean) => {
    setPreferences((prev) =>
      prev.map((p) => (p.channel === channel ? { ...p, isEnabled: nextEnabled } : p)),
    );
  };

  const handleSave = async () => {
    if (saving || savingRef.current || loading) return;
    savingRef.current = true;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await saveNotificationPreferences(preferences);
      setSuccessMsg(res.message || t('notificationPrefs.saveSuccess'));
      if (onSaved) onSaved();
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1500);
    } catch (err) {
      setErrorMsg(toUserErrorMessage(err, t('notificationPrefs.saveFailed')));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !saving) onClose();
      }}
      size="md"
      className="max-w-md"
      closeOnEsc={!saving}
      closeOnOverlay={!saving}
      showCloseButton={!saving}
    >
      <DialogHeader className="bg-[var(--bg-elevated)]/60">
        <DialogTitle className="flex items-center gap-2 text-sm font-bold">
          <Bell size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
          <span>{t('notificationPrefs.title')}</span>
        </DialogTitle>
        <DialogDescription className="text-xs leading-relaxed">
          {t('notificationPrefs.subtitle')}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 overflow-y-auto px-6 py-4">
        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          >
            <Check size={16} aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--color-danger)]/35 bg-red-500/12 p-3 text-xs font-semibold text-red-700 dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div
            role="status"
            aria-busy="true"
            aria-label={t('notificationPrefs.loading')}
            className="space-y-3"
          >
            <span className="sr-only">{t('notificationPrefs.loading')}</span>
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] p-3.5"
              >
                <div className="flex flex-1 items-start gap-3">
                  <Skeleton variant="rectangular" className="size-9 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton variant="text" className="h-3.5 w-1/2" />
                    <Skeleton variant="text" className="h-3 w-5/6" />
                  </div>
                </div>
                <Skeleton variant="rectangular" className="h-6 w-11 shrink-0 rounded-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {(['IN_APP', 'EMAIL', 'PUSH'] as NotificationChannel[]).map((channel) => {
              const icon = channelIcons[channel];
              const currentPref = preferences.find((p) => p.channel === channel);
              const isChecked = currentPref?.isEnabled ?? true;
              const switchId = `${baseId}-${channel}`;

              return (
                <div
                  key={channel}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 transition hover:border-[var(--color-primary)]/40 hover:bg-[var(--bg-elevated)]/40"
                >
                  <label
                    htmlFor={switchId}
                    className="flex flex-1 cursor-pointer items-start gap-3"
                  >
                    <span className="mt-0.5 shrink-0 rounded-lg bg-[var(--bg-elevated)] p-2">
                      {icon}
                    </span>
                    <div>
                      <span className="block text-xs font-bold text-[var(--text-primary)]">
                        {t(`notificationPrefs.channels.${channel}.label`)}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {t(`notificationPrefs.channels.${channel}.desc`)}
                      </span>
                    </div>
                  </label>

                  <Switch
                    id={switchId}
                    size="sm"
                    checked={isChecked}
                    disabled={saving}
                    onCheckedChange={(checked) => handleSetEnabled(channel, checked)}
                    aria-label={t(`notificationPrefs.channels.${channel}.label`)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      <DialogFooter className="bg-[var(--bg-elevated)]/60">
        <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
          {t('notificationPrefs.cancel')}
        </Button>
        <Button
          type="button"
          loading={saving}
          disabled={saving || loading}
          onClick={() => void handleSave()}
        >
          {!saving && <Save size={14} aria-hidden="true" />}
          <span>{saving ? t('notificationPrefs.saving') : t('notificationPrefs.save')}</span>
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

export default NotificationPreferencesModal;
