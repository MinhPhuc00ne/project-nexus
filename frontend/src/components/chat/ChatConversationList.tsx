import type { FormEvent, JSX } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle, Plus } from 'lucide-react';
import ChatAvatar from './ChatAvatar';
import type { ChatConversation, ChatConversationType } from '@/features/chat/types/chat.types';
import { Badge, Button, EmptyState, Input, Select } from '../ui';

interface ChatConversationListProps {
  conversations: ChatConversation[];
  activeId?: string;
  onSelect: (conversation: ChatConversation) => void;
  search: string;
  onSearchChange: (value: string) => void;
  participantId: string;
  onParticipantIdChange: (value: string) => void;
  type: ChatConversationType;
  onTypeChange: (value: ChatConversationType) => void;
  creating: boolean;
  onCreateConversation: () => void;
  hasMorePages: boolean;
  onLoadMore: () => void;
  hiddenOnMobile: boolean;
}

export default function ChatConversationList({
  conversations,
  activeId,
  onSelect,
  search,
  onSearchChange,
  participantId,
  onParticipantIdChange,
  type,
  onTypeChange,
  creating,
  onCreateConversation,
  hasMorePages,
  onLoadMore,
  hiddenOnMobile,
}: ChatConversationListProps): JSX.Element {
  const { t } = useTranslation('common');
  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    onCreateConversation();
  };

  return (
    <aside
      className={`${hiddenOnMobile ? 'max-sm:hidden' : ''} flex w-64 shrink-0 flex-col border-r border-[var(--border-default)] bg-[var(--bg-surface)] max-sm:w-full`}
    >
      <div className="space-y-3 border-b border-[var(--border-default)] p-3">
        <Input
          aria-label={t('chat.conversations.searchAria')}
          placeholder={t('chat.conversations.searchPlaceholder')}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center gap-1 text-sm font-medium text-[var(--color-primary)] sm:min-h-8">
            <Plus size={16} aria-hidden="true" /> {t('chat.conversations.newConversation')}
          </summary>
          <form className="mt-3 space-y-2" onSubmit={handleSubmit}>
            <Input
              required
              aria-label={t('chat.conversations.recipientIdAria')}
              placeholder={t('chat.conversations.recipientIdPlaceholder')}
              value={participantId}
              onChange={(e) => onParticipantIdChange(e.target.value)}
            />
            <Select
              aria-label={t('chat.conversations.typeAria')}
              value={type}
              onChange={(e) => onTypeChange(e.target.value as ChatConversationType)}
            >
              <option value="BUYER_SELLER">{t('chat.conversations.types.buyerSeller')}</option>
              <option value="STAFF_BUYER">{t('chat.conversations.types.staffBuyer')}</option>
              <option value="STAFF_SELLER">{t('chat.conversations.types.staffSeller')}</option>
              <option value="GENERAL">{t('chat.conversations.types.general')}</option>
            </Select>
            <Button type="submit" loading={creating} className="w-full" size="sm">
              {creating ? t('chat.conversations.opening') : t('chat.conversations.startChat')}
            </Button>
          </form>
        </details>
      </div>
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 && (
          <EmptyState
            icon={<MessageCircle size={20} aria-hidden="true" />}
            title={t('chat.conversations.empty')}
            className="border-0 bg-transparent px-4 py-8"
          />
        )}
        {conversations.map((c) => (
          <button
            key={c.id}
            type="button"
            data-chat-conversation-id={c.id}
            onClick={() => onSelect(c)}
            className={`flex min-h-11 w-full cursor-pointer gap-3 border-b border-[var(--border-default)] p-3 text-left transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] ${
              activeId === c.id ? 'bg-[var(--color-primary)]/10' : ''
            }`}
          >
            <ChatAvatar src={c.partner.avatarUrl} name={c.partner.fullName} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">
                {c.partner.storeName || c.partner.fullName}
              </span>
              <span className="block truncate text-xs text-[var(--text-muted)]">
                {c.lastMessage || t('chat.conversations.startChatting')}
              </span>
            </span>
            {c.unreadCount > 0 && (
              <Badge variant="primary" size="sm" className="h-fit tabular-nums">
                {c.unreadCount}
              </Badge>
            )}
          </button>
        ))}
        {hasMorePages && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onLoadMore}
            className="w-full text-[var(--color-primary)]"
          >
            {t('chat.conversations.loadMore')}
          </Button>
        )}
      </div>
    </aside>
  );
}
