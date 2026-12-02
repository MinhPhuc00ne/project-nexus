import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/features/notifications/services/notifications';
import { getStoredToken, getStoredUser } from '@/features/auth/services/auth';
import i18n from '../../../i18n';
import NotificationDropdown from '../NotificationDropdown';

vi.mock('@/features/notifications/services/notifications', () => ({
  getNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

vi.mock('@/features/auth/services/auth', () => ({
  getStoredToken: vi.fn(),
  getStoredUser: vi.fn(),
}));

vi.mock('@/features/notifications/services/notificationSocket', () => ({
  createNotificationConnection: () => ({
    socket: { on: vi.fn(), off: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  }),
}));

vi.mock('../../notifications/NotificationPreferencesModal', () => ({
  default: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div role="dialog" aria-label="Notification Preferences Mock" /> : null,
}));

describe('NotificationDropdown', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(getStoredToken).mockReturnValue('token-123');
    vi.mocked(getStoredUser).mockReturnValue({
      id: 'user-1',
      email: 'user@nexus.test',
      fullName: 'User One',
    });
    await i18n.changeLanguage('en');
  });

  it('has accessible settings button, semantic row buttons, and marks all read', async () => {
    vi.mocked(getNotifications).mockResolvedValue({
      items: [
        {
          id: 'notif-1',
          title: 'Order Shipped',
          content: 'Your package is on the way',
          type: 'ORDER_SHIPPED',
          channel: 'IN_APP',
          isRead: false,
          readAt: null,
          createdAt: '2026-12-01T10:00:00Z',
          targetUrl: '/buyer/orders',
        },
      ],
      total: 1,
      unreadCount: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
    vi.mocked(markAllNotificationsRead).mockResolvedValue({
      success: true,
      message: 'ok',
      count: 1,
    });
    vi.mocked(markNotificationRead).mockResolvedValue({
      success: true,
      message: 'ok',
      notification: {
        id: 'notif-1',
        title: 'Order Shipped',
        content: 'Your package is on the way',
        type: 'ORDER_SHIPPED',
        channel: 'IN_APP',
        isRead: true,
        readAt: '2026-12-01T10:05:00Z',
        createdAt: '2026-12-01T10:00:00Z',
      },
    });

    const onCountChange = vi.fn();

    render(
      <MemoryRouter>
        <NotificationDropdown isOpen onCountChange={onCountChange} />
      </MemoryRouter>,
    );

    const settingsBtn = screen.getByRole('button', {
      name: i18n.t('common:header.notificationPrefsTitle'),
    });
    expect(settingsBtn).toBeInTheDocument();

    const rowButton = await screen.findByRole('button', { name: /Order Shipped/i });
    expect(rowButton.tagName).toBe('BUTTON');

    fireEvent.click(
      screen.getByRole('button', {
        name: new RegExp(i18n.t('common:header.markAllReadShort'), 'i'),
      }),
    );

    await waitFor(() => {
      expect(markAllNotificationsRead).toHaveBeenCalledTimes(1);
      expect(onCountChange).toHaveBeenCalledWith(0);
    });
  });

  it('renders EmptyState when notification list is empty', async () => {
    vi.mocked(getNotifications).mockResolvedValue({
      items: [],
      total: 0,
      unreadCount: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    });

    render(
      <MemoryRouter>
        <NotificationDropdown isOpen />
      </MemoryRouter>,
    );

    expect(await screen.findByText(i18n.t('common:header.noNotifications'))).toBeInTheDocument();
  });
});
