import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import StaffTicketChatPanel from '../StaffTicketChatPanel';

const mockGetChatConversations = vi.fn();
const mockGetChatSupportQueue = vi.fn();
const socketListeners = new Map<string, (...args: unknown[]) => void>();

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    storedUser: {
      id: 'staff-1',
      fullName: 'Support Agent',
      email: 'staff@nexus.test',
      role: 'SUPPORT_STAFF',
    },
  }),
}));

vi.mock('../../../components/chat/useChatRoom', () => ({
  useChatRoom: () => ({
    messages: [],
    draft: '',
    setDraft: vi.fn(),
    loading: false,
    sending: false,
    older: false,
    hasOlder: false,
    connected: true,
    scrollVersion: 0,
    typing: false,
    error: '',
    setError: vi.fn(),
    send: vi.fn().mockResolvedValue(true),
    loadOlder: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock('@/features/chat/services/chat', () => ({
  getChatConversations: (params: unknown) => mockGetChatConversations(params),
  getChatSupportQueue: (params: unknown) => mockGetChatSupportQueue(params),
  claimChatConversation: vi.fn(),
  updateChatConversationStatus: vi.fn(),
  uploadChatAttachments: vi.fn(),
  normalizeChatMessage: (payload: Record<string, unknown>, userId: string) => ({
    ...payload,
    isMe: payload.senderId === userId,
    attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
  }),
}));

vi.mock('@/features/chat/services/chatSocket', () => ({
  createChatConnection: () => ({
    socket: {
      on: (event: string, listener: (...args: unknown[]) => void) => {
        socketListeners.set(event, listener);
      },
      off: (event: string) => {
        socketListeners.delete(event);
      },
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
    joinConversation: vi.fn(),
    leaveConversation: vi.fn(),
    setTyping: vi.fn(),
  }),
}));

describe('StaffTicketChatPanel attachment preview without emoji', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    socketListeners.clear();
    await i18n.changeLanguage('en');

    mockGetChatConversations.mockResolvedValue({
      items: [
        {
          id: 'conv-uuid-123456',
          type: 'STAFF_BUYER',
          status: 'IN_PROGRESS',
          title: 'Order assistance',
          contextType: 'ORDER',
          assignedStaffId: 'staff-1',
          assignedStaff: { id: 'staff-1', fullName: 'Support Agent' },
          partner: {
            id: 'buyer-1',
            fullName: 'Nguyen Buyer',
            role: 'BUYER',
            avatarUrl: null,
          },
          lastMessage: 'Hello',
          lastMessageAt: '2026-12-02T10:00:00Z',
          createdAt: '2026-12-02T09:50:00Z',
          updatedAt: '2026-12-02T10:00:00Z',
          unreadCount: 0,
          waitingTimeSeconds: 60,
        },
      ],
      pagination: { totalPages: 1 },
    });

    mockGetChatSupportQueue.mockResolvedValue({
      items: [],
      pagination: { totalPages: 1 },
    });
  });

  it('uses localized attachment text instead of paperclip emoji for attachment-only messages', async () => {
    const { container } = render(
      <StaffTicketChatPanel searchText="" onSearchChange={vi.fn()} notify={vi.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Nguyen Buyer').length).toBeGreaterThan(0);
    });

    const newMessageHandler = socketListeners.get('new_message');
    expect(newMessageHandler).toBeDefined();

    act(() => {
      newMessageHandler?.({
        id: 'msg-attach-1',
        conversationId: 'conv-uuid-123456',
        senderId: 'buyer-1',
        senderName: 'Nguyen Buyer',
        body: '',
        attachments: ['https://cdn.nexus.test/evidence.webp'],
        createdAt: '2026-12-02T10:05:00Z',
        isRead: false,
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Attachment')).toBeInTheDocument();
    });
    expect(container.textContent).not.toContain('📎');
  });
});
