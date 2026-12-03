import { type JSX, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  createChatConversation,
  getChatConversations,
  getChatConversation,
  getChatUnreadCount,
  requestChatSupport,
} from '@/features/chat/services/chat';
import type { ChatConversation, ChatConversationType } from '@/features/chat/types/chat.types';
import ChatConversationList from './ChatConversationList';
import ChatMessageArea from './ChatMessageArea';
import { getChatErrorMessage } from './chatUtils';
import { useChatRoom } from './useChatRoom';
import SupportMenu from './SupportMenu';
import ChatbotPanel from './ChatbotPanel';
import { orderByLastMessage, unreadBadgeLabel } from './chatWidget.helpers';
import { useChatUnreadSync } from './useChatUnreadSync';
import {
  OPEN_CHAT_CONVERSATION_EVENT,
  OPEN_CHAT_WITH_USER_EVENT,
  type OpenChatWithUserRequest,
} from './chatEvents';

export default function ChatWidget(): JSX.Element | null {
  const { token, storedUser } = useAuth();
  if (!token || !storedUser) return <ChatbotOnlyWidget guest storageKey="guest" />;
  const role = storedUser.role;
  if (role === 'SUPPORT_STAFF') {
    return <ChatbotOnlyWidget key={storedUser.id} storageKey={storedUser.id} />;
  }
  const canUseChatbot = role === 'BUYER' || role === 'SELLER' || role === 'ADMIN';
  const canRequestSupport = role === 'BUYER' || role === 'SELLER';
  return (
    <ChatPanel
      key={storedUser.id}
      userId={storedUser.id}
      canUseChatbot={canUseChatbot}
      canRequestSupport={canRequestSupport}
    />
  );
}

function ChatbotOnlyWidget({
  guest = false,
  storageKey,
}: {
  guest?: boolean;
  storageKey: string;
}): JSX.Element {
  const { t } = useTranslation('common');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleOpenChatEvent = () => {
      setOpen(true);
    };
    window.addEventListener('nexus:open-chat', handleOpenChatEvent);
    return () => {
      window.removeEventListener('nexus:open-chat', handleOpenChatEvent);
    };
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-[1300] font-sans max-sm:bottom-3 max-sm:right-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? t('chat.widget.closeAssistant') : t('chat.widget.openAssistant')}
        className="ml-auto flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white shadow-xl transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
      >
        {open ? <X size={20} aria-hidden="true" /> : <MessageCircle size={20} aria-hidden="true" />}{' '}
        <span>{open ? t('chat.widget.close') : t('chat.widget.nexusSupport')}</span>
      </button>
      <section
        aria-label={t('chat.widget.chatbotAria')}
        className={`${open ? 'flex' : 'hidden'} mt-3 h-[min(560px,calc(100dvh-32px))] w-[min(460px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl max-sm:w-[calc(100vw-24px)]`}
      >
        <ChatbotPanel guest={guest} storageKey={storageKey} />
      </section>
    </div>
  );
}

function ChatPanel({
  userId,
  canUseChatbot,
  canRequestSupport,
}: {
  userId: string;
  canUseChatbot: boolean;
  canRequestSupport: boolean;
}): JSX.Element {
  const { t } = useTranslation('common');
  const [view, setView] = useState<'chat' | 'support' | 'bot'>(canUseChatbot ? 'bot' : 'chat');
  const [open, setOpen] = useState(false);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [active, setActive] = useState<ChatConversation | null>(null);
  const [search, setSearch] = useState('');
  const [unread, setUnread] = useState(0);
  const [panelError, setPanelError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(creating);
  creatingRef.current = creating;
  const [participantId, setParticipantId] = useState('');
  const [type, setType] = useState<ChatConversationType>('BUYER_SELLER');
  const [revision, setRevision] = useState(0);
  const activeChatStateRef = useRef<{ id?: string; isVisible: boolean }>({
    isVisible: false,
  });
  const isPanelOpenRef = useRef(open);
  isPanelOpenRef.current = open;

  useEffect(() => {
    const handleOpenChat = (event: Event): void => {
      const request = (event as CustomEvent<OpenChatWithUserRequest>).detail;
      if (!request?.userId || request.userId === userId || creatingRef.current) return;

      setOpen(true);
      setView('chat');
      setSearch('');
      setPage(1);
      setActive(null);
      setPanelError('');
      setCreating(true);
      creatingRef.current = true;

      void createChatConversation({
        participantId: request.userId,
        type: 'BUYER_SELLER',
        ...(request.userName
          ? { title: t('chat.widget.chatWithTitle', { name: request.userName }) }
          : {}),
      })
        .then((conversation) => {
          setActive(conversation);
          setRevision((value) => value + 1);
        })
        .catch((error: unknown) => {
          setPanelError(getChatErrorMessage(error));
        })
        .finally(() => {
          creatingRef.current = false;
          setCreating(false);
        });
    };

    window.addEventListener(OPEN_CHAT_WITH_USER_EVENT, handleOpenChat);
    return () => window.removeEventListener(OPEN_CHAT_WITH_USER_EVENT, handleOpenChat);
  }, [t, userId]);

  useEffect(() => {
    const handleOpenConversation = (event: Event): void => {
      const conversationId = (event as CustomEvent<{ conversationId?: string }>).detail
        ?.conversationId;
      if (!conversationId) return;
      setOpen(true);
      setView('chat');
      setActive(null);
      setPanelError('');
      setCreating(true);
      void getChatConversation(conversationId)
        .then((conversation) => {
          setActive(conversation);
          setRevision((value) => value + 1);
        })
        .catch((error: unknown) => setPanelError(getChatErrorMessage(error)))
        .finally(() => setCreating(false));
    };
    window.addEventListener(OPEN_CHAT_CONVERSATION_EVENT, handleOpenConversation);
    return () => window.removeEventListener(OPEN_CHAT_CONVERSATION_EVENT, handleOpenConversation);
  }, []);

  const activeId = active?.id;
  activeChatStateRef.current = {
    id: activeId,
    isVisible: open && view === 'chat',
  };

  const room = useChatRoom({
    activeId,
    userId,
    isOpen: open && view === 'chat',
    onRevisionChange: () => setRevision((v) => v + 1),
    onRead: (conversationId) => {
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === conversationId ? { ...conversation, unreadCount: 0 } : conversation,
        ),
      );
      void getChatUnreadCount()
        .then(setUnread)
        .catch(() => {});
    },
  });

  const displayError = panelError || room.error;

  const clearError = (): void => {
    setPanelError('');
    room.setError('');
    setRevision((v) => v + 1);
  };

  useEffect(() => {
    const handleOpenChatEvent = async (event: Event) => {
      const e = event as CustomEvent<{ sellerId?: string; shopName?: string }>;
      const targetSellerId = e.detail?.sellerId;
      setOpen(true);
      if (!targetSellerId) return;

      setCreating(true);
      setPanelError('');
      try {
        const conversation = await createChatConversation({
          participantId: targetSellerId,
          type: 'BUYER_SELLER',
        });
        setActive(conversation);
        setRevision((v) => v + 1);
      } catch (err) {
        setPanelError(getChatErrorMessage(err));
      } finally {
        setCreating(false);
      }
    };

    window.addEventListener('nexus:open-chat', handleOpenChatEvent);
    return () => {
      window.removeEventListener('nexus:open-chat', handleOpenChatEvent);
    };
  }, []);

  const chatConnectionRef = useChatUnreadSync({
    userId,
    activeChatStateRef,
    isPanelOpenRef,
    setUnread,
    setConversations,
    setRevision,
  });
  useEffect(() => {
    if (!open || view === 'bot') return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void getChatConversations({ search, page, limit: 20 })
        .then((result) => {
          if (cancelled) return;
          for (const conversation of result.items) {
            chatConnectionRef.current?.joinConversation(conversation.id);
          }
          setConversations((current) =>
            orderByLastMessage(
              page === 1
                ? result.items
                : [...new Map([...current, ...result.items].map((c) => [c.id, c])).values()],
            ),
          );
          setTotalPages(result.pagination?.totalPages ?? 1);
        })
        .catch((err) => {
          if (!cancelled) setPanelError(getChatErrorMessage(err));
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, view, search, page, revision]);

  async function handleStartConversation(): Promise<void> {
    if (!participantId.trim() || creating) return;
    setCreating(true);
    setPanelError('');
    try {
      const conversation = await createChatConversation({
        participantId: participantId.trim(),
        type,
      });
      setActive(conversation);
      setParticipantId('');
      setRevision((v) => v + 1);
    } catch (err) {
      setPanelError(getChatErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  async function handleSendSupportMessage(request: {
    category: string;
    description: string;
    orderId?: string;
  }): Promise<void> {
    if (creating) return;
    setCreating(true);
    setPanelError('');
    try {
      const conversation = await requestChatSupport({
        subject: request.category,
        message: request.description,
        ...(request.orderId
          ? { contextId: request.orderId, contextType: 'ORDER' as const }
          : { contextType: 'GENERAL' as const }),
      });
      setActive(conversation);
      setView('chat');
      setRevision((value) => value + 1);
    } catch (err) {
      setPanelError(getChatErrorMessage(err));
      throw err;
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-[1300] font-sans max-sm:bottom-3 max-sm:right-3">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white shadow-xl transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          aria-label={t('chat.widget.openMessages')}
        >
          <MessageCircle size={20} aria-hidden="true" />{' '}
          <span>
            {canRequestSupport ? t('chat.widget.messagesAndSupport') : t('chat.widget.messages')}
          </span>{' '}
          {unread > 0 && (
            <span
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-danger)] px-1.5 text-xs leading-none text-white tabular-nums"
              aria-label={t('chat.widget.unreadCount', { count: unread })}
            >
              {unreadBadgeLabel(unread)}
            </span>
          )}
        </button>
      )}
      <section
        aria-label={t('chat.widget.inboxAria')}
        className={`${open ? 'flex' : 'hidden'} h-[min(560px,calc(100dvh-32px))] w-[min(560px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl max-sm:h-[calc(100dvh-24px)] max-sm:w-[calc(100vw-24px)]`}
      >
        <header className="flex shrink-0 items-center justify-between gap-2 bg-[var(--color-primary)] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <MessageCircle aria-hidden="true" />
            <div>
              <h2 className="font-bold">{t('chat.widget.title')}</h2>
              <p className="text-xs text-white/85">{t('chat.widget.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t('chat.widget.closeChat')}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-9 sm:min-w-9"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {canUseChatbot && (
          <nav
            aria-label={t('chat.widget.navAria')}
            className="flex shrink-0 flex-wrap gap-1 border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2"
          >
            {(canRequestSupport
              ? (['bot', 'support', 'chat'] as const)
              : (['bot', 'chat'] as const)
            ).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setView(tab)}
                aria-pressed={view === tab}
                className={`min-h-11 cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] max-sm:flex-1 max-sm:px-2 max-sm:text-xs sm:min-h-9 ${
                  view === tab
                    ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {tab === 'bot'
                    ? t('chat.widget.tabBot')
                    : tab === 'support'
                      ? t('chat.widget.tabSupport')
                      : t('chat.widget.tabChat')}
                  {tab === 'chat' && unread > 0 && (
                    <span
                      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-danger)] px-1.5 text-xs leading-none text-white tabular-nums"
                      aria-label={t('chat.widget.unreadCount', { count: unread })}
                    >
                      {unreadBadgeLabel(unread)}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </nav>
        )}
        {displayError && view !== 'bot' && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 border-b border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-700 dark:text-red-300"
          >
            <span className="min-w-0 flex-1">{displayError}</span>
            <button
              type="button"
              onClick={clearError}
              aria-label={t('chat.widget.dismissError')}
              className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-red-500/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-danger)] sm:min-h-8 sm:min-w-8"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {canUseChatbot && (
          <div className={view === 'bot' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
            <ChatbotPanel
              storageKey={userId}
              creating={creating}
              onRequestSupport={
                canRequestSupport
                  ? (description, orderId) =>
                      handleSendSupportMessage({
                        category: t('chat.widget.chatbotSupportCategory'),
                        description,
                        orderId,
                      })
                  : undefined
              }
            />
          </div>
        )}
        {view === 'bot' && canUseChatbot ? null : view === 'support' && canRequestSupport ? (
          <SupportMenu
            conversations={conversations}
            onSendSupportMessage={handleSendSupportMessage}
            sending={creating}
            onOpenConversation={(conversation) => {
              setActive(conversation);
              setView('chat');
              clearError();
            }}
          />
        ) : (
          <div className="flex min-h-0 flex-1">
            <ChatConversationList
              conversations={conversations}
              activeId={activeId}
              onSelect={(c) => {
                setActive(c);
                clearError();
              }}
              search={search}
              onSearchChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              participantId={participantId}
              onParticipantIdChange={setParticipantId}
              type={type}
              onTypeChange={setType}
              creating={creating}
              onCreateConversation={() => void handleStartConversation()}
              hasMorePages={page < totalPages}
              onLoadMore={() => setPage((v) => v + 1)}
              hiddenOnMobile={!!active}
            />

            <ChatMessageArea
              active={active}
              loading={room.loading}
              messages={room.messages}
              hasOlder={room.hasOlder}
              older={room.older}
              typing={room.typing}
              draft={room.draft}
              sending={room.sending}
              onBack={() => setActive(null)}
              onLoadOlder={() => void room.loadOlder()}
              onDraftChange={room.setDraft}
              onSend={() => void room.send()}
            />
          </div>
        )}
      </section>
    </div>
  );
}
