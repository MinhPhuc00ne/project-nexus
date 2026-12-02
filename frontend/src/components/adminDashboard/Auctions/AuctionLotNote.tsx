import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { saveAdminAuctionLotNoteApi } from '@/features/auction/services/auction.service';
import { toUserErrorMessage } from '../../../lib/apiErrors';
import { Textarea } from '../../ui/textarea';
import { Button } from '../shared/AdminUI';

export default function AuctionLotNote({
  itemId,
  note,
  onSaved,
}: {
  itemId: string;
  note?: string | null;
  onSaved: () => void;
}) {
  const { t } = useTranslation('admin');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(false);
  const busy = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  return (
    <section
      className="space-y-2 border-t border-[var(--border-default)] pt-4"
      aria-label={t('auctions.lotNote.sectionAria')}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
          {t('auctions.lotNote.heading')}
        </h3>
        {!editing && (
          <button
            type="button"
            className="inline-flex min-h-11 items-center text-xs font-semibold text-[var(--color-primary)] hover:underline sm:min-h-8"
            onClick={() => {
              setError('');
              setEditing(true);
            }}
          >
            {note ? t('auctions.lotNote.edit') : t('auctions.lotNote.add')}
          </button>
        )}
      </div>
      {!editing && (
        <p className="whitespace-pre-wrap break-words text-xs text-[var(--text-muted)]">
          {note || t('auctions.lotNote.empty')}
        </p>
      )}
      {editing && (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (busy.current) return;
            const text = String(new FormData(event.currentTarget).get('staffNote') ?? '');
            busy.current = true;
            setSaving(true);
            setError('');
            void saveAdminAuctionLotNoteApi(itemId, text)
              .then(() => {
                if (active.current) {
                  setEditing(false);
                  onSaved();
                }
              })
              .catch((cause: unknown) => {
                if (active.current)
                  setError(toUserErrorMessage(cause, t('auctions.lotNote.saveError')));
              })
              .finally(() => {
                busy.current = false;
                if (active.current) setSaving(false);
              });
          }}
        >
          <label className="block text-xs text-[var(--text-primary)]">
            {t('auctions.lotNote.contentLabel')}
            <Textarea
              name="staffNote"
              maxLength={2000}
              rows={3}
              defaultValue={note ?? ''}
              disabled={saving}
              className="mt-1"
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? t('auctions.lotNote.saving') : t('auctions.lotNote.saveBtn')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setEditing(false)}
            >
              {t('auctions.common.cancel')}
            </Button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
    </section>
  );
}
