import { useState, type JSX } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Truck,
  RotateCcw,
  ShieldAlert,
  Headphones,
  ChevronRight,
  Package,
} from 'lucide-react';
import type { ChatConversation } from '@/features/chat/types/chat.types';
import { Badge, Button, FormField, Input, Textarea } from '../ui';
import ChatAvatar from './ChatAvatar';

const categoryConfigs = [
  {
    id: 'SHIPPING',
    titleKey: 'chat.supportMenu.categories.shippingTitle',
    descriptionKey: 'chat.supportMenu.categories.shippingDesc',
    icon: Truck,
  },
  {
    id: 'RETURN',
    titleKey: 'chat.supportMenu.categories.returnTitle',
    descriptionKey: 'chat.supportMenu.categories.returnDesc',
    icon: RotateCcw,
  },
  {
    id: 'COMPLAINT',
    titleKey: 'chat.supportMenu.categories.complaintTitle',
    descriptionKey: 'chat.supportMenu.categories.complaintDesc',
    icon: ShieldAlert,
  },
  {
    id: 'LIVE_CHAT',
    titleKey: 'chat.supportMenu.categories.liveChatTitle',
    descriptionKey: 'chat.supportMenu.categories.liveChatDesc',
    icon: Headphones,
  },
] as const;

interface SupportMenuProps {
  conversations: ChatConversation[];
  onOpenConversation: (conversation: ChatConversation) => void;
  onSendSupportMessage: (request: {
    category: string;
    description: string;
    orderId?: string;
  }) => Promise<void>;
  sending: boolean;
}

export default function SupportMenu({
  conversations,
  onOpenConversation,
  onSendSupportMessage,
  sending,
}: SupportMenuProps): JSX.Element {
  const { t } = useTranslation('common');
  const [selected, setSelected] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [orderId, setOrderId] = useState('');
  const categories = categoryConfigs.map((item) => ({
    ...item,
    title: t(item.titleKey),
    description: t(item.descriptionKey),
  }));
  const category = categories.find((item) => item.id === selected);
  const staffChats = conversations.filter(
    (c) => c.type === 'STAFF_BUYER' || c.type === 'STAFF_SELLER' || c.type === 'SUPPORT_TICKET',
  );

  async function submitSupportMessage(): Promise<void> {
    if (!category || !description.trim() || sending) return;
    try {
      await onSendSupportMessage({
        category: category.title,
        description: description.trim(),
        ...(orderId.trim() ? { orderId: orderId.trim() } : {}),
      });
    } catch {
      return;
    }
    setSelected(null);
    setDescription('');
    setOrderId('');
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--bg-canvas)] p-5 text-[var(--text-primary)] sm:p-6">
      {!category ? (
        <>
          <div className="mb-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">
              {t('chat.supportMenu.badge')}
            </span>
            <h3 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
              {t('chat.supportMenu.heading')}
            </h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {t('chat.supportMenu.subheading')}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {categories.map(({ id, title, description: detail, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelected(id)}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--color-primary)] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                <span className="rounded-xl bg-[var(--color-primary)]/12 p-2.5 text-[var(--color-primary)]">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className="flex-1">
                  <span className="block font-semibold text-[var(--text-primary)]">{title}</span>
                  <span className="mt-1 block text-xs leading-5 text-[var(--text-secondary)]">
                    {detail}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className="mt-1 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSelected(null)}
            className="mb-4 px-2 text-sm text-[var(--color-primary)]"
          >
            <ArrowLeft size={16} aria-hidden="true" /> {t('chat.supportMenu.backToTopics')}
          </Button>
          <h3 className="text-xl font-bold text-[var(--text-primary)]">{category.title}</h3>
          <p className="mb-5 mt-1 text-sm text-[var(--text-secondary)]">{category.description}</p>
          <div className="space-y-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
            <FormField
              label={
                <>
                  {t('chat.supportMenu.orderIdLabel')}{' '}
                  <span className="font-normal text-[var(--text-muted)]">
                    {t('chat.supportMenu.optional')}
                  </span>
                </>
              }
              htmlFor="support-order-id"
            >
              <Input
                id="support-order-id"
                leftIcon={<Package size={16} />}
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                maxLength={80}
                placeholder={t('chat.supportMenu.orderIdPlaceholder')}
              />
            </FormField>

            <FormField
              label={t('chat.supportMenu.descriptionLabel')}
              htmlFor="support-description"
              required
            >
              <Textarea
                id="support-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={800}
                rows={4}
                placeholder={t('chat.supportMenu.descriptionPlaceholder')}
              />
            </FormField>

            <p className="text-right text-xs text-[var(--text-muted)] tabular-nums">
              {description.length}/800
            </p>
            <p
              role="status"
              className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm leading-6 text-amber-800 dark:text-amber-300"
            >
              {t('chat.supportMenu.notice')}
            </p>
            <Button
              type="button"
              loading={sending}
              disabled={!description.trim() || sending}
              onClick={() => void submitSupportMessage()}
              className="w-full"
            >
              {sending ? t('chat.supportMenu.sending') : t('chat.supportMenu.submit')}
            </Button>
          </div>
        </>
      )}
      <div className="mt-6">
        <h4 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
          {t('chat.supportMenu.yourSupportChats')}
        </h4>
        {staffChats.length ? (
          <div className="space-y-2">
            {staffChats.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onOpenConversation(c)}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 text-left transition-colors hover:border-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                <ChatAvatar src={c.partner.avatarUrl} name={c.partner.fullName} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">
                    {c.partner.fullName}
                  </span>
                  <span className="block truncate text-xs text-[var(--text-muted)]">
                    {c.lastMessage || t('chat.supportMenu.continueWithStaff')}
                  </span>
                </span>
                {c.unreadCount > 0 && (
                  <Badge variant="primary" size="sm" className="tabular-nums">
                    {c.unreadCount}
                  </Badge>
                )}
                <ChevronRight
                  size={16}
                  className="shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[var(--border-default)] p-4 text-sm text-[var(--text-muted)]">
            {t('chat.supportMenu.noSupportChats')}
          </p>
        )}
      </div>
    </div>
  );
}
