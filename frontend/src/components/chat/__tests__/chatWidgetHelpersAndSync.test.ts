import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getChatConversations, getChatUnreadCount } from '@/features/chat/services/chat';
import { createChatConnection } from '@/features/chat/services/chatSocket';
import type { ChatConversation, ChatMessage } from '@/features/chat/types/chat.types';
import i18n from '../../../i18n';
import {
  MAX_SEEN_CHAT_MESSAGE_IDS,
  rememberChatMessageId,
  unreadBadgeLabel,
} from '../chatWidget.helpers';
import { useChatUnreadSync } from '../useChatUnreadSync';

vi.mock('@/features/chat/services/chat', () => ({
  getChatConversations: vi.fn(),
  getChatUnreadCount: vi.fn(),
}));

vi.mock('@/features/chat/services/chatSocket', () => ({
  createChatConnection: vi.fn(),
}));

describe('chatWidget helpers & useChatUnreadSync', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('caps unread badge at 99+ and deduplicates seen message IDs', () => {
    expect(unreadBadgeLabel(1)).toBe('1');
    expect(unreadBadgeLabel(120)).toBe('99+');
    expect(unreadBadgeLabel(-1)).toBe('0');

    const seen = new Set<string>();
    expect(rememberChatMessageId(seen, 'message-1')).toBe(true);
    expect(rememberChatMessageId(seen, 'message-1')).toBe(false);
  });

  it('keeps message deduplication cache bounded at MAX_SEEN_CHAT_MESSAGE_IDS', () => {
    const seen = new Set<string>();
    for (let index = 0; index <= MAX_SEEN_CHAT_MESSAGE_IDS; index += 1) {
      rememberChatMessageId(seen, `message-${index}`);
    }

    expect(seen.size).toBe(MAX_SEEN_CHAT_MESSAGE_IDS);
    expect(seen.has('message-0')).toBe(false);
    expect(seen.has(`message-${MAX_SEEN_CHAT_MESSAGE_IDS}`)).toBe(true);
  });

  it('rejoins previously subscribed conversation rooms on socket reconnect', async () => {
    const handlers = new Map<string, (...args: unknown[]) => void>();
    const joinedRooms: string[] = [];
    const disconnectMock = vi.fn();

    vi.mocked(createChatConnection).mockReturnValue({
      socket: {
        on: (name: string, handler: (...args: unknown[]) => void) => handlers.set(name, handler),
        off: (name: string) => handlers.delete(name),
      },
      connect: vi.fn(),
      disconnect: disconnectMock,
      joinConversation: (id: string) => joinedRooms.push(id),
    } as never);

    const conversationId = 'conversation-1';
    vi.mocked(getChatConversations).mockResolvedValue({
      items: [
        {
          id: conversationId,
          unreadCount: 0,
          createdAt: '',
          lastMessageAt: null,
        } as never,
      ],
      pagination: { total: 1, page: 1, limit: 100, totalPages: 1 },
    });
    vi.mocked(getChatUnreadCount).mockResolvedValue(0);

    const activeChatStateRef = { current: { isVisible: false } };
    const isPanelOpenRef = { current: false };
    const setUnread = vi.fn();
    const setConversations = vi.fn();
    const setRevision = vi.fn();

    const { unmount } = renderHook(() =>
      useChatUnreadSync({
        userId: 'user-1',
        activeChatStateRef,
        isPanelOpenRef,
        setUnread,
        setConversations,
        setRevision,
      }),
    );

    await waitFor(() => {
      expect(joinedRooms).toEqual([conversationId]);
    });

    handlers.get('connect')?.();
    expect(joinedRooms).toEqual([conversationId, conversationId]);

    unmount();
    expect(disconnectMock).toHaveBeenCalledTimes(1);
  });

  it('uses translated attachmentPlaceholder instead of raw emoji when incoming message has only attachments', async () => {
    const handlers = new Map<string, (...args: unknown[]) => void>();

    vi.mocked(createChatConnection).mockReturnValue({
      socket: {
        on: (name: string, handler: (...args: unknown[]) => void) => handlers.set(name, handler),
        off: (name: string) => handlers.delete(name),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
      joinConversation: vi.fn(),
    } as never);

    vi.mocked(getChatConversations).mockResolvedValue({
      items: [],
      pagination: { total: 0, page: 1, limit: 100, totalPages: 1 },
    });
    vi.mocked(getChatUnreadCount).mockResolvedValue(0);

    const activeChatStateRef = { current: { isVisible: false } };
    const isPanelOpenRef = { current: false };
    const setUnread = vi.fn();
    let conversationsState: ChatConversation[] = [
      {
        id: 'conv-attach',
        type: 'BUYER_SELLER',
        title: null,
        contextId: null,
        contextType: null,
        lastMessage: 'Hello',
        lastMessageAt: '2026-12-01T09:00:00Z',
        unreadCount: 0,
        status: 'OPEN',
        createdAt: '2026-12-01T08:00:00Z',
        updatedAt: '2026-12-01T09:00:00Z',
        partner: {
          id: 'seller-1',
          fullName: 'Seller One',
          email: 's@nexus.test',
          avatarUrl: null,
          role: 'SELLER',
        },
      },
    ];
    const setConversations = vi.fn(
      (updater: ChatConversation[] | ((prev: ChatConversation[]) => ChatConversation[])) => {
        conversationsState = typeof updater === 'function' ? updater(conversationsState) : updater;
      },
    );
    const setRevision = vi.fn();

    renderHook(() =>
      useChatUnreadSync({
        userId: 'user-1',
        activeChatStateRef,
        isPanelOpenRef,
        setUnread,
        setConversations,
        setRevision,
      }),
    );

    const incoming: ChatMessage = {
      id: 'msg-attach-1',
      conversationId: 'conv-attach',
      senderId: 'seller-1',
      senderAvatar: null,
      body: '',
      attachments: ['https://cdn.nexus.test/photo.webp'],
      isRead: false,
      readAt: null,
      createdAt: '2026-12-01T10:00:00Z',
      isMe: false,
    };

    act(() => {
      handlers.get('new_message')?.(incoming);
    });

    expect(conversationsState[0]?.lastMessage).toBe(i18n.t('common:chat.attachmentPlaceholder'));
    expect(conversationsState[0]?.lastMessage).not.toBe('📎');
  });
});
