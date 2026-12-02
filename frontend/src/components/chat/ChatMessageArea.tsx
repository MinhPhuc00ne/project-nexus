import ChatMessageContent from './ChatMessageContent';
import { type FormEvent, type JSX, type KeyboardEvent, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, MessageCircle, Send } from 'lucide-react';
import type { ChatConversation, ChatMessage } from '@/features/chat/types/chat.types';
import { Button, EmptyState, Skeleton, Textarea } from '../ui';
import { formatChatTime } from './chatUtils';
import ChatAvatar from './ChatAvatar';

interface ChatMessageAreaProps {
  active: ChatConversation | null;
  loading: boolean;
  messages: ChatMessage[];
  hasOlder: boolean;
  older: boolean;
  typing: boolean;
  draft: string;
  sending: boolean;
  onBack: () => void;
  onLoadOlder: () => void;
  onDraftChange: (value: string) => void;
  onSend: () => void;
}

export default function ChatMessageArea({
  active,
  loading,
  messages,
  hasOlder,
  older,
  typing,
  draft,
  sending,
  onBack,
  onLoadOlder,
  onDraftChange,
  onSend,
}: ChatMessageAreaProps): JSX.Element {
  const { t } = useTranslation('common');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!older) {
      endRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [messages, typing, older]);

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    onSend();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onSend();
    }
  };

  if (!active) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-[var(--bg-canvas)] p-8 text-center max-sm:hidden">
        <EmptyState
          icon={
            <MessageCircle size={28} className="text-[var(--color-primary)]" aria-hidden="true" />
          }
          title={t('chat.messageArea.emptyTitle')}
          description={t('chat.messageArea.emptyDesc')}
          className="border-0 bg-transparent"
        />
      </div>
    );
  }

  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--bg-surface)]"
      data-chat-conversation-id={active.id}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('chat.messageArea.backToList')}
          onClick={onBack}
          className="sm:hidden"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Button>
        <ChatAvatar src={active.partner.avatarUrl} name={active.partner.fullName} size={36} />
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-[var(--text-primary)]">
            {active.partner.storeName || active.partner.fullName}
          </h3>
        </div>
      </div>
      <div
        role="log"
        aria-label={t('chat.messageArea.historyAria')}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[var(--bg-canvas)] p-4"
      >
        {hasOlder && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={older}
            onClick={onLoadOlder}
            className="w-full text-xs text-[var(--color-primary)]"
          >
            {older ? t('chat.messageArea.loadingOlder') : t('chat.messageArea.loadOlder')}
          </Button>
        )}
        {loading && (
          <div
            role="status"
            aria-label={t('chat.messageArea.loadingMessages')}
            className="space-y-3 py-4"
          >
            <Skeleton variant="text" lines={3} />
            <p className="text-center text-xs text-[var(--text-muted)]">
              {t('chat.messageArea.loadingMessages')}
            </p>
          </div>
        )}
        {!loading && messages.length === 0 && (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">
            {t('chat.messageArea.sendFirstGreeting')}
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex items-end gap-2 ${message.isMe ? 'justify-end' : 'justify-start'}`}
          >
            {!message.isMe && (
              <ChatAvatar
                src={message.senderAvatar}
                name={message.senderName || active.partner.fullName}
                size={28}
              />
            )}
            <div
              className={`flex min-w-0 max-w-[calc(100%-40px)] flex-col ${message.isMe ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`w-fit max-w-full whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm [overflow-wrap:anywhere] ${
                  message.isMe
                    ? 'rounded-br-sm bg-[var(--color-primary)] text-white'
                    : 'rounded-bl-sm border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <ChatMessageContent body={message.body} attachments={message.attachments} />
              </div>
              <p className="mt-1 text-right text-[10px] text-[var(--text-muted)] tabular-nums">
                {formatChatTime(message.createdAt)}
                {message.isMe
                  ? message.isRead
                    ? t('chat.messageArea.read')
                    : t('chat.messageArea.sent')
                  : ''}
              </p>
            </div>
            {message.isMe && (
              <ChatAvatar
                src={message.senderAvatar}
                name={message.senderName || t('chat.you')}
                size={28}
              />
            )}
          </div>
        ))}
        {typing && (
          <p className="text-xs italic text-[var(--text-muted)]">{t('chat.messageArea.typing')}</p>
        )}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={handleSubmit}
        className="flex shrink-0 items-end gap-2 border-t border-[var(--border-default)] bg-[var(--bg-surface)] p-3"
      >
        <Textarea
          aria-label={t('chat.messageArea.inputAria')}
          placeholder={t('chat.messageArea.inputPlaceholder')}
          rows={2}
          value={draft}
          disabled={loading || sending}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="max-h-28 min-h-12 min-w-0 flex-1 resize-none bg-[var(--bg-elevated)]"
        />
        <Button
          type="submit"
          size="icon"
          disabled={loading || sending || !draft.trim()}
          aria-label={t('chat.messageArea.sendAria')}
          className="shrink-0 rounded-xl"
        >
          <Send size={18} aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}
