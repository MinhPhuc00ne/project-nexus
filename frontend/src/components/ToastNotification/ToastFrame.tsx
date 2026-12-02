import { useEffect } from 'react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, CircleX, X, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ToastItemProps, ToastItem } from '../../types/toast.types';
import { Button } from '../ui/button';

type ToastFrameProps = ToastItemProps & Pick<ToastItem, 'variant'>;

function ToastFrameInner({
  id,
  message,
  duration,
  onDismiss,
  variant,
  targetUrl,
  onClick,
  actionLabel,
  onInternalNavigate,
}: ToastFrameProps & { onInternalNavigate?: (path: string) => void }) {
  const { t } = useTranslation('common');
  const success = variant === 'success';

  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(id), duration);
    return () => window.clearTimeout(timer);
  }, [id, duration, onDismiss]);

  const handleAction = () => {
    if (onClick) {
      onClick();
    } else if (targetUrl) {
      try {
        const destination = new URL(targetUrl, window.location.href);
        if (destination.origin === window.location.origin && onInternalNavigate) {
          onInternalNavigate(destination.pathname + destination.search + destination.hash);
        } else {
          window.location.assign(targetUrl);
        }
      } catch {
        window.location.assign(targetUrl);
      }
    }
    onDismiss(id);
  };

  const isClickable = Boolean(targetUrl || onClick);

  return (
    <div
      role={success ? 'status' : 'alert'}
      aria-atomic="true"
      className={cn(
        'pointer-events-auto flex w-full items-start gap-3 rounded-xl border border-[var(--border-default)] border-l-4 bg-[var(--bg-surface)] p-4 text-[var(--text-primary)] shadow-lg motion-safe:animate-fade-in',
        success ? 'border-l-[var(--color-success)]' : 'border-l-[var(--color-danger)]',
      )}
    >
      {success ? (
        <CheckCircle2
          size={22}
          className="mt-0.5 shrink-0 text-[var(--color-success)]"
          aria-hidden="true"
        />
      ) : (
        <CircleX
          size={22}
          className="mt-0.5 shrink-0 text-[var(--color-danger)]"
          aria-hidden="true"
        />
      )}
      <div
        className={cn('min-w-0 flex-1', isClickable && 'group cursor-pointer')}
        onClick={isClickable ? handleAction : undefined}
      >
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {success ? t('toast.success') : t('toast.failed')}
        </p>
        <p className="mt-1 break-words whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
          {message}
        </p>

        {isClickable && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)] shadow-xs transition-colors group-hover:bg-[var(--bg-muted)]">
            <span>{actionLabel || t('toast.viewDetails')}</span>
            <ArrowRight
              size={13}
              aria-hidden="true"
              className={success ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}
            />
          </div>
        )}
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('toast.dismissAria')}
        onClick={(e) => {
          e.stopPropagation();
          onDismiss(id);
        }}
        className="size-11 shrink-0 cursor-pointer text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] sm:size-8"
      >
        <X size={16} aria-hidden="true" />
      </Button>
    </div>
  );
}

function RouterToastFrame(props: ToastFrameProps) {
  const navigate = useNavigate();
  return <ToastFrameInner {...props} onInternalNavigate={(path) => navigate(path)} />;
}

export default function ToastFrame(props: ToastFrameProps) {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <RouterToastFrame {...props} />;
  }
  return <ToastFrameInner {...props} />;
}
