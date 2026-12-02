import type { ChangeEvent, Dispatch, FormEvent, RefObject, SetStateAction } from 'react';
import type { JSX } from 'react';
import type { TFunction } from 'i18next';
import LogoutConfirmDialog from '../../components/auth/LogoutConfirmDialog';
import { DEFAULT_IMAGE_FALLBACK, SafeImage } from '../../components/common/SafeImage';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
} from '../../components/ui';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Phone,
  Upload,
  User,
} from 'lucide-react';

type StaffHeaderDialogsProps = {
  t: TFunction<'staff'>;
  initials: string;
  accountName: string;
  onConfirmLogout: () => void;
  isProfileEditorOpen: boolean;
  setIsProfileEditorOpen: Dispatch<SetStateAction<boolean>>;
  profileSaving: boolean;
  isUploadingAvatar: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  avatarPreview: string;
  setAvatarPreview: Dispatch<SetStateAction<string>>;
  handleFileSelect: (event: ChangeEvent<HTMLInputElement>) => void;
  avatarFile: File | null;
  showManualUrl: boolean;
  setShowManualUrl: Dispatch<SetStateAction<boolean>>;
  profileAvatar: string;
  setProfileAvatar: Dispatch<SetStateAction<string>>;
  profileName: string;
  setProfileName: Dispatch<SetStateAction<string>>;
  profilePhone: string;
  setProfilePhone: Dispatch<SetStateAction<string>>;
  profileFormError: string;
  saveProfile: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  isPasswordEditorOpen: boolean;
  setIsPasswordEditorOpen: Dispatch<SetStateAction<boolean>>;
  passwordSaving: boolean;
  currentPassword: string;
  setCurrentPassword: Dispatch<SetStateAction<string>>;
  newPassword: string;
  setNewPassword: Dispatch<SetStateAction<string>>;
  passwordFormError: string;
  savePassword: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  isLogoutConfirmOpen: boolean;
  setIsLogoutConfirmOpen: Dispatch<SetStateAction<boolean>>;
};

export default function StaffHeaderDialogs({
  t,
  initials,
  accountName,
  onConfirmLogout,
  isProfileEditorOpen,
  setIsProfileEditorOpen,
  profileSaving,
  isUploadingAvatar,
  fileInputRef,
  avatarPreview,
  setAvatarPreview,
  handleFileSelect,
  avatarFile,
  showManualUrl,
  setShowManualUrl,
  profileAvatar,
  setProfileAvatar,
  profileName,
  setProfileName,
  profilePhone,
  setProfilePhone,
  profileFormError,
  saveProfile,
  isPasswordEditorOpen,
  setIsPasswordEditorOpen,
  passwordSaving,
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  passwordFormError,
  savePassword,
  isLogoutConfirmOpen,
  setIsLogoutConfirmOpen,
}: StaffHeaderDialogsProps): JSX.Element {
  const isProfileBusy = profileSaving || isUploadingAvatar;

  return (
    <>
      <Dialog
        open={isProfileEditorOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isProfileBusy) {
            setIsProfileEditorOpen(false);
          }
        }}
        size="md"
        closeOnEsc={!isProfileBusy}
        closeOnOverlay={!isProfileBusy}
        showCloseButton={!isProfileBusy}
        closeLabel={t('header.closeAria')}
      >
        <DialogHeader>
          <DialogTitle>{t('header.profileModalTitle')}</DialogTitle>
          <DialogDescription>{t('header.profileModalSubtitle')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={saveProfile} className="flex min-h-0 flex-1 flex-col">
          <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div className="flex flex-col items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/70 p-4">
              <div className="group relative">
                <div className="h-20 w-20 overflow-hidden rounded-full border-2 border-[var(--bg-surface)] bg-[var(--bg-muted)] shadow-md ring-2 ring-[var(--color-primary)]/20">
                  {avatarPreview ? (
                    <SafeImage
                      src={avatarPreview}
                      fallbackSrc={DEFAULT_IMAGE_FALLBACK}
                      alt={t('header.avatarPreviewAlt')}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[var(--color-primary)] text-xl font-bold text-white">
                      {initials || <User size={30} aria-hidden="true" />}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isProfileBusy}
                  onClick={() => fileInputRef.current?.click()}
                  title={t('header.choosePhotoTitle')}
                  className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center rounded-full bg-slate-950/55 text-white opacity-0 transition-opacity group-hover:opacity-100 disabled:cursor-not-allowed"
                >
                  <Camera size={20} aria-hidden="true" />
                  <span className="mt-0.5 text-[10px] font-medium">{t('header.changePhoto')}</span>
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleFileSelect}
              />

              <div className="flex flex-col items-center gap-1.5 text-center">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isProfileBusy}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/15"
                  >
                    <Upload size={13} aria-hidden="true" />
                    <span>
                      {avatarFile ? t('header.chooseOtherPhoto') : t('header.uploadFromDevice')}
                    </span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isProfileBusy}
                    onClick={() => setShowManualUrl(!showManualUrl)}
                  >
                    <Link2 size={13} aria-hidden="true" />
                    <span>{showManualUrl ? t('header.hideUrl') : t('header.pasteUrl')}</span>
                  </Button>
                </div>

                <p className="text-[11px] text-[var(--text-muted)]">
                  {avatarFile
                    ? t('header.selectedFile', { name: avatarFile.name })
                    : t('header.photoHint')}
                </p>
              </div>

              {showManualUrl && (
                <div className="w-full border-t border-[var(--border-default)] pt-3">
                  <FormField label={t('header.avatarUrlLabel')}>
                    <Input
                      type="url"
                      value={profileAvatar}
                      onChange={(e) => {
                        setProfileAvatar(e.target.value);
                        if (!avatarFile) setAvatarPreview(e.target.value);
                      }}
                      placeholder={t('header.avatarUrlPlaceholder')}
                    />
                  </FormField>
                </div>
              )}
            </div>

            <FormField label={t('header.fullNameLabel')} required>
              <Input
                required
                minLength={2}
                maxLength={100}
                value={profileName}
                onChange={(event) => setProfileName(event.target.value)}
                placeholder={t('header.fullNamePlaceholder')}
                leftIcon={<User size={15} />}
              />
            </FormField>

            <FormField label={t('header.phoneLabel')}>
              <Input
                value={profilePhone}
                onChange={(event) => setProfilePhone(event.target.value)}
                placeholder="0901234567"
                leftIcon={<Phone size={15} />}
              />
            </FormField>

            {profileFormError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                <span>{profileFormError}</span>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isProfileBusy}
              onClick={() => setIsProfileEditorOpen(false)}
            >
              {t('header.cancel')}
            </Button>
            <Button type="submit" disabled={isProfileBusy}>
              {isUploadingAvatar ? (
                <>
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  <span>{t('header.uploadingPhoto')}</span>
                </>
              ) : profileSaving ? (
                <>
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  <span>{t('header.saving')}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>{t('header.saveProfile')}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <Dialog
        open={isPasswordEditorOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !passwordSaving) {
            setIsPasswordEditorOpen(false);
          }
        }}
        size="md"
        closeOnEsc={!passwordSaving}
        closeOnOverlay={!passwordSaving}
        showCloseButton={!passwordSaving}
        closeLabel={t('header.closeAria')}
      >
        <DialogHeader>
          <DialogTitle>{t('header.passwordModalTitle')}</DialogTitle>
          <DialogDescription>{t('header.passwordModalSubtitle')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={savePassword} className="flex min-h-0 flex-1 flex-col">
          <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <FormField label={t('header.currentPasswordLabel')} required>
              <Input
                required
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="••••••••"
                leftIcon={<KeyRound size={15} />}
              />
            </FormField>

            <FormField label={t('header.newPasswordLabel')} required>
              <Input
                required
                minLength={6}
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder={t('header.newPasswordPlaceholder')}
                leftIcon={<Lock size={15} />}
              />
            </FormField>

            {passwordFormError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                <span>{passwordFormError}</span>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={passwordSaving}
              onClick={() => setIsPasswordEditorOpen(false)}
            >
              {t('header.cancel')}
            </Button>
            <Button type="submit" disabled={passwordSaving}>
              {passwordSaving ? (
                <>
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  <span>{t('header.saving')}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>{t('header.changePasswordSubmit')}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <LogoutConfirmDialog
        open={isLogoutConfirmOpen}
        accountName={accountName}
        onCancel={() => setIsLogoutConfirmOpen(false)}
        onConfirm={onConfirmLogout}
      />
    </>
  );
}
