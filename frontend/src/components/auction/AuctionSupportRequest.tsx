import { useState, useRef, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Headset, MessageCircle } from 'lucide-react';
import { getStoredToken, getStoredUser } from '@/features/auth/services/auth';
import { requestAuctionSupportChatApi } from '@/features/auction/services/auction.service';
import { toUserErrorMessage } from '@/lib/apiErrors';
import { openChatConversation } from '../chat/chatEvents';
import { useAuth } from '../../contexts/AuthContext';
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Textarea,
} from '../ui';

export default function AuctionSupportRequest({ auctionId }: { auctionId: string }) {
  const { t } = useTranslation('auction');
  const { user, storedUser, token } = useAuth();
  const effectiveUser = user ?? storedUser ?? getStoredUser();
  const effectiveToken = token ?? getStoredToken();
  const canRequest = Boolean(
    effectiveToken && (effectiveUser?.role === 'BUYER' || effectiveUser?.role === 'SELLER'),
  );
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    const body = message.trim();
    if (!body || pending || pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError('');
    try {
      const conversation = await requestAuctionSupportChatApi(auctionId, body);
      setOpen(false);
      setMessage('');
      openChatConversation(conversation.id);
    } catch (cause) {
      setError(toUserErrorMessage(cause, t('supportRequest.sendError')));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <section className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <span
            className="rounded-xl bg-[var(--color-primary)]/12 p-2.5 text-[var(--color-primary)] shrink-0"
            aria-hidden="true"
          >
            <Headset size={20} />
          </span>
          <div>
            <h2 className="font-semibold text-[var(--text-primary)] m-0">
              {t('supportRequest.heading')}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)] m-0">
              {t('supportRequest.subheading')}
            </p>
          </div>
        </div>
        {canRequest ? (
          <Button
            type="button"
            onClick={() => {
              setError('');
              setOpen(true);
            }}
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>{t('supportRequest.requestButton')}</span>
          </Button>
        ) : effectiveToken ? (
          <span className="text-sm text-[var(--text-secondary)]">
            {t('supportRequest.roleNotice')}
          </span>
        ) : (
          <Link
            to="/login"
            className="inline-flex min-h-11 sm:min-h-10 items-center justify-center rounded-md bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            {t('supportRequest.loginToContact')}
          </Link>
        )}
      </section>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!pending) {
            setOpen(nextOpen);
          }
        }}
        size="md"
        closeOnEsc={!pending}
        closeOnOverlay={!pending}
        showCloseButton={!pending}
        closeLabel={t('supportRequest.close')}
      >
        <DialogHeader>
          <DialogTitle>{t('supportRequest.modalTitle')}</DialogTitle>
          <DialogDescription>{t('supportRequest.modalDesc')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void submit(event)}>
          <div className="px-6 py-4 space-y-3">
            <FormField
              label={t('supportRequest.messageLabel')}
              htmlFor="auction-support-message"
              required
              helperText={
                <span className="flex justify-between gap-2 text-xs text-[var(--text-muted)]">
                  <span>{t('supportRequest.maxChars')}</span>
                  <span className="tabular-nums">
                    {t('supportRequest.charCount', { count: message.length })}
                  </span>
                </span>
              }
            >
              <Textarea
                id="auction-support-message"
                autoFocus
                required
                maxLength={1500}
                rows={5}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder={t('supportRequest.messagePlaceholder')}
              />
            </FormField>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[var(--color-danger)]/40 bg-red-500/12 p-3 text-sm text-red-700 dark:text-red-300 m-0"
              >
                {error}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              {t('supportRequest.close')}
            </Button>
            <Button type="submit" loading={pending} disabled={!message.trim()}>
              {pending ? t('supportRequest.sending') : t('supportRequest.submit')}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  );
}
