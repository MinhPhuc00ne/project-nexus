import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getChatConversations,
  getChatUnreadCount,
  requestChatSupport,
} from '@/features/chat/services/chat';
import i18n from '../../../i18n';
import ChatWidget from '../ChatWidget';

const mockUseAuth = vi.fn();

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/features/chat/services/chat', () => ({
  createChatConversation: vi.fn(),
  getChatConversations: vi.fn(),
  getChatConversation: vi.fn(),
  getChatUnreadCount: vi.fn(),
  requestChatSupport: vi.fn(),
}));

vi.mock('@/features/chat/services/chatSocket', () => ({
  createChatConnection: () => ({
    socket: { on: vi.fn(), off: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
    joinConversation: vi.fn(),
  }),
}));

vi.mock('@/features/chat/services/chatbot', () => ({
  getChatbotCapabilities: vi.fn().mockResolvedValue({ topics: [] }),
  sendChatbotMessage: vi.fn(),
}));

vi.mock('../useChatRoom', () => ({
  useChatRoom: () => ({
    loading: false,
    messages: [],
    hasOlder: false,
    older: false,
    typing: false,
    draft: '',
    sending: false,
    error: '',
    setError: vi.fn(),
    setDraft: vi.fn(),
    send: vi.fn(),
    loadOlder: vi.fn(),
  }),
}));

describe('ChatWidget', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(getChatConversations).mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });
    vi.mocked(getChatUnreadCount).mockResolvedValue(0);
    await i18n.changeLanguage('en');
  });

  it('toggles guest chatbot dialog via aria-expanded', () => {
    mockUseAuth.mockReturnValue({
      token: null,
      storedUser: null,
    });

    render(
      <MemoryRouter>
        <ChatWidget />
      </MemoryRouter>,
    );

    const toggle = screen.getByRole('button', {
      name: i18n.t('common:chat.widget.openAssistant'),
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('region', { name: i18n.t('common:chat.widget.chatbotAria') }),
    ).toBeInTheDocument();
  });

  it('renders Bot, Support, and Messages tabs for authenticated buyer and submits SupportMenu with loading state', async () => {
    mockUseAuth.mockReturnValue({
      token: 'token-123',
      storedUser: {
        id: 'buyer-1',
        email: 'buyer@nexus.test',
        fullName: 'Buyer One',
        role: 'BUYER',
      },
    });

    let resolveSupport!: (value: never) => void;
    vi.mocked(requestChatSupport).mockReturnValue(
      new Promise((resolve) => {
        resolveSupport = resolve as (value: never) => void;
      }),
    );

    render(
      <MemoryRouter>
        <ChatWidget />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('common:chat.widget.openMessages') }),
    );

    expect(
      screen.getByRole('button', { name: i18n.t('common:chat.widget.tabBot') }),
    ).toBeInTheDocument();
    const supportTab = screen.getByRole('button', {
      name: i18n.t('common:chat.widget.tabSupport'),
    });
    expect(supportTab).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: i18n.t('common:chat.widget.tabChat') }),
    ).toBeInTheDocument();

    fireEvent.click(supportTab);
    fireEvent.click(
      screen.getByRole('button', {
        name: new RegExp(i18n.t('common:chat.supportMenu.categories.shippingDesc'), 'i'),
      }),
    );

    const submitBtn = screen.getByRole('button', {
      name: i18n.t('common:chat.supportMenu.submit'),
    });
    expect(submitBtn).toBeDisabled();

    const descInput = screen.getByLabelText(
      new RegExp(i18n.t('common:chat.supportMenu.descriptionLabel'), 'i'),
    );
    fireEvent.change(descInput, { target: { value: 'My package has not arrived yet' } });
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(submitBtn).toBeDisabled();
      expect(submitBtn).toHaveAttribute('aria-busy', 'true');
    });

    resolveSupport({
      id: 'conv-support-1',
      type: 'STAFF_BUYER',
      title: 'Shipping',
      contextId: null,
      contextType: 'GENERAL',
      lastMessage: 'My package has not arrived yet',
      lastMessageAt: '2026-12-01T10:00:00Z',
      unreadCount: 0,
      status: 'OPEN',
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
      partner: {
        id: 'staff-1',
        fullName: 'Support Agent',
        email: 'support@nexus.test',
        avatarUrl: null,
        role: 'SUPPORT_STAFF',
      },
    } as never);

    await waitFor(() => {
      expect(requestChatSupport).toHaveBeenCalledTimes(1);
    });
  });

  it('handles { items, meta } envelope without pagination when opening Messages tab', async () => {
    mockUseAuth.mockReturnValue({
      token: 'token-123',
      storedUser: {
        id: 'buyer-2',
        email: 'buyer2@nexus.test',
        fullName: 'Buyer Two',
        role: 'BUYER',
      },
    });

    vi.mocked(getChatConversations).mockResolvedValue({
      items: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 2 },
    } as never);

    render(
      <MemoryRouter>
        <ChatWidget />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('common:chat.widget.openMessages') }),
    );
    expect(getChatConversations).not.toHaveBeenCalledWith(expect.objectContaining({ limit: 20 }));

    fireEvent.click(screen.getByRole('button', { name: i18n.t('common:chat.widget.tabChat') }));

    await waitFor(() => {
      expect(getChatConversations).toHaveBeenCalledWith({ search: '', page: 1, limit: 20 });
    });
  });

  it('renders chatbot-only floating widget for SUPPORT_STAFF without inbox tabs', () => {
    mockUseAuth.mockReturnValue({
      token: 'token-staff',
      storedUser: {
        id: 'staff-1',
        email: 'staff@nexus.test',
        fullName: 'Support Staff',
        role: 'SUPPORT_STAFF',
      },
    });

    render(
      <MemoryRouter>
        <ChatWidget />
      </MemoryRouter>,
    );

    const toggle = screen.getByRole('button', {
      name: i18n.t('common:chat.widget.openAssistant'),
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('region', { name: i18n.t('common:chat.widget.chatbotAria') }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: i18n.t('common:chat.widget.tabChat') }),
    ).not.toBeInTheDocument();
    expect(getChatConversations).not.toHaveBeenCalled();
  });
});
