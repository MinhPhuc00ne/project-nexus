import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bot, Send, Headphones, LoaderCircle, ArrowUpRight, Trash2 } from 'lucide-react';
import {
  getChatbotCapabilities,
  sendChatbotMessage,
  type ChatbotAction,
  type ChatbotReply,
} from '@/features/chat/services/chatbot';
import { Button, Textarea } from '../ui';
import { ROUTES } from '../../routes/paths';
import { getChatErrorMessage } from './chatUtils';

function isSafeInternalPath(path?: string): path is string {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');
}

function visibleActions(actions?: ChatbotAction[]): ChatbotAction[] {
  const seen = new Set<string>();
  const result: ChatbotAction[] = [];
  for (const action of actions ?? []) {
    if (action.type === 'SELECT_ORDER') continue;
    if (action.type === 'NAVIGATE' && !isSafeInternalPath(action.path)) continue;
    const key = action.type === 'NAVIGATE' ? `NAVIGATE:${action.path}` : action.type;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(action);
  }
  return result;
}
interface Props {
  guest?: boolean;
  storageKey?: string;
  onRequestSupport?: (message: string, orderId?: string) => Promise<void>;
  creating?: boolean;
}
interface Entry {
  id: number;
  text: string;
  mine?: boolean;
  response?: ChatbotReply;
  question?: string;
}
const HISTORY_STORAGE_PREFIX = 'nexus:chatbot-history:';
const MAX_STORED_ENTRIES = 50;

function readStoredEntries(key: string): Entry[] {
  try {
    const raw = localStorage.getItem(`${HISTORY_STORAGE_PREFIX}${key}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Entry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as Entry).id === 'number' &&
          typeof (item as Entry).text === 'string',
      )
      .slice(-MAX_STORED_ENTRIES);
  } catch {
    return [];
  }
}

function writeStoredEntries(key: string, entries: Entry[]): void {
  try {
    const trimmed = entries.slice(-MAX_STORED_ENTRIES);
    if (trimmed.length === 0) {
      localStorage.removeItem(`${HISTORY_STORAGE_PREFIX}${key}`);
      return;
    }
    localStorage.setItem(`${HISTORY_STORAGE_PREFIX}${key}`, JSON.stringify(trimmed));
  } catch {
    return;
  }
}
const suggestionKeys = [
  'chat.chatbot.suggestions.shipping',
  'chat.chatbot.suggestions.returns',
  'chat.chatbot.suggestions.cancel',
  'chat.chatbot.suggestions.payment',
] as const;
export default function ChatbotPanel({
  guest = false,
  storageKey,
  onRequestSupport,
  creating,
}: Props) {
  const { t } = useTranslation('common');
  const historyKey = storageKey ?? (guest ? 'guest' : 'user');
  const navigate = useNavigate();
  const [entries, setEntries] = useState<Entry[]>(() => readStoredEntries(historyKey));
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [apiTopics, setApiTopics] = useState<string[] | null>(null);
  const topics = apiTopics ?? suggestionKeys.map((key) => t(key));
  const [retry, setRetry] = useState<{ message: string }>();
  const controller = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const nextId = useRef(entries.reduce((max, item) => Math.max(max, item.id), 0));
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setEntries(readStoredEntries(historyKey));
  }, [historyKey]);
  useEffect(() => {
    writeStoredEntries(historyKey, entries);
  }, [historyKey, entries]);
  useEffect(() => {
    const abort = new AbortController();
    if (!guest)
      void getChatbotCapabilities(abort.signal)
        .then((result) => setApiTopics(result.topics.map((item) => item.title)))
        .catch(() => {});
    return () => {
      abort.abort();
      controller.current?.abort();
    };
  }, [guest]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [entries, pending]);
  async function send(message: string, isRetry = false) {
    const text = message.trim();
    if (!text || text.length > 2000 || busy.current || creating) return;
    busy.current = true;
    setPending(true);
    setError('');
    setRetry(undefined);
    const abort = new AbortController();
    controller.current = abort;
    const historyPayload = (isRetry ? entries.slice(0, -1) : entries)
      .filter((entry) => entry.text.trim().length > 0)
      .slice(-12)
      .map((entry) => ({
        role: (entry.mine ? 'user' : 'assistant') as 'user' | 'assistant',
        content: entry.text.trim().slice(0, 2000),
      }));
    if (!isRetry)
      setEntries((current) => [
        ...current,
        {
          id: ++nextId.current,
          text,
          mine: true,
        },
      ]);
    setDraft('');
    try {
      const response = await sendChatbotMessage(
        text,
        guest,
        undefined,
        abort.signal,
        historyPayload,
      );
      if (!abort.signal.aborted) {
        setEntries((current) => [
          ...current,
          {
            id: ++nextId.current,
            text: response.reply,
            response,
            question: text,
          },
        ]);
        const autoTarget = response.actions.find(
          (action) => action.type === 'NAVIGATE' && action.auto && isSafeInternalPath(action.path),
        );
        if (autoTarget?.path) {
          navigate(autoTarget.path);
        }
      }
    } catch (err) {
      if (!abort.signal.aborted) {
        setError(getChatErrorMessage(err));
        setRetry({ message: text });
      }
    } finally {
      if (!abort.signal.aborted) {
        setPending(false);
        busy.current = false;
      }
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }
  async function requestSupport(entry: Entry) {
    if (!onRequestSupport || creating) return;
    setError('');
    try {
      await onRequestSupport(entry.question || t('chat.chatbot.defaultSupportRequest'));
    } catch (err) {
      setError(getChatErrorMessage(err));
    }
  }
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-[var(--color-primary)]/12 p-2 text-[var(--color-primary)]">
            <Bot size={22} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {t('chat.chatbot.title')}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {guest ? t('chat.chatbot.guestSubtitle') : t('chat.chatbot.userSubtitle')}
            </p>
          </div>
        </div>
        {entries.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending || creating}
            onClick={() => {
              setEntries([]);
              setError('');
              setRetry(undefined);
            }}
            aria-label={t('chat.chatbot.clearHistoryAria')}
            className="text-xs text-[var(--text-secondary)]"
          >
            <Trash2 size={14} aria-hidden="true" />
            {t('chat.chatbot.clearHistory')}
          </Button>
        )}
      </div>
      <div
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 [overflow-wrap:anywhere] sm:p-5"
        role="log"
        aria-label={t('chat.chatbot.logAria')}
      >
        <div className="w-fit max-w-[90%] rounded-2xl rounded-tl-sm border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-sm leading-6 text-[var(--text-primary)]">
          {t('chat.chatbot.greeting')}
          <div className="mt-3 flex flex-wrap gap-2">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                disabled={pending || creating}
                onClick={() => void send(topic)}
                className="min-h-11 cursor-pointer rounded-full border border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 px-3 py-1.5 text-xs font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50 sm:min-h-8"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
        {entries.map((entry) => (
          <div
            key={entry.id}
            className={`w-fit max-w-[90%] rounded-2xl px-3.5 py-2 text-sm leading-6 ${
              entry.mine
                ? 'ml-auto rounded-tr-sm bg-[var(--color-primary)] text-white'
                : 'rounded-tl-sm border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            <p className="whitespace-pre-wrap break-words">{entry.text}</p>
            {entry.response?.sources.length ? (
              <p
                className={`mt-2 border-t pt-2 text-xs ${
                  entry.mine
                    ? 'border-white/20 text-white/80'
                    : 'border-[var(--border-default)] text-[var(--text-muted)]'
                }`}
              >
                {t('chat.chatbot.sources')} {entry.response.sources.map((s) => s.title).join(' · ')}
              </p>
            ) : null}
            {entry.response?.order?.waybillCode && (
              <p className="mt-2 text-xs tabular-nums">
                {t('chat.chatbot.waybillCode')} {entry.response.order.waybillCode}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2 empty:hidden">
              {visibleActions(entry.response?.actions).map((action) =>
                action.type === 'LOGIN' ? (
                  <Link
                    key="LOGIN"
                    to={ROUTES.LOGIN}
                    className="inline-flex min-h-11 items-center text-xs font-semibold text-[var(--color-primary)] underline sm:min-h-0"
                  >
                    {t('chat.chatbot.loginToContinue')}
                  </Link>
                ) : action.type === 'NAVIGATE' && action.path ? (
                  <Link
                    key={`NAVIGATE:${action.path}`}
                    to={action.path}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--bg-muted)] sm:min-h-8"
                  >
                    <ArrowUpRight size={14} aria-hidden="true" />
                    {action.label || t('chat.chatbot.navigateFallback')}
                  </Link>
                ) : (
                  onRequestSupport && (
                    <Button
                      key={action.type}
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pending || creating}
                      onClick={() => void requestSupport(entry)}
                      className="text-[var(--color-primary)]"
                    >
                      <Headphones size={14} aria-hidden="true" />
                      {creating ? t('chat.chatbot.connecting') : t('chat.chatbot.contactStaff')}
                    </Button>
                  )
                ),
              )}
            </div>
          </div>
        ))}
        {pending && (
          <p role="status" className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <LoaderCircle
              size={15}
              className="animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            {t('chat.chatbot.replying')}
          </p>
        )}
        <div ref={end} />
      </div>
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 border-t border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300"
        >
          <span>{error}</span>
          {retry && (
            <Button
              type="button"
              variant="link"
              size="sm"
              disabled={pending}
              onClick={() => void send(retry.message, true)}
              className="h-auto shrink-0 p-0 text-xs font-semibold text-current underline"
            >
              {t('chat.chatbot.retry')}
            </Button>
          )}
        </div>
      )}
      <form
        onSubmit={submit}
        className="shrink-0 border-t border-[var(--border-default)] bg-[var(--bg-surface)] p-3 sm:p-4"
      >
        <div className="flex items-end gap-2">
          <Textarea
            aria-label={t('chat.chatbot.inputAria')}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={2000}
            disabled={pending || creating}
            rows={2}
            placeholder={t('chat.chatbot.inputPlaceholder')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            className="min-h-12 min-w-0 flex-1 resize-none bg-[var(--bg-elevated)]"
          />
          <Button
            type="submit"
            size="icon"
            aria-label={t('chat.chatbot.sendAria')}
            disabled={pending || creating || !draft.trim()}
            className="shrink-0 rounded-xl"
          >
            <Send size={18} aria-hidden="true" />
          </Button>
        </div>
        <p className="mt-2 text-[10px] text-[var(--text-muted)]">{t('chat.chatbot.footerHint')}</p>
      </form>
    </div>
  );
}
