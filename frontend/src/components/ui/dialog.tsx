import * as React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  size?: DialogSize;
  closeOnOverlay?: boolean;
  closeOnEsc?: boolean;
  showCloseButton?: boolean;
  closeLabel?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  className?: string;
  children: React.ReactNode;
}

interface DialogContextValue {
  titleId: string;
  descriptionId: string;
  registerTitle: (id: string) => () => void;
  registerDescription: (id: string) => () => void;
}

const DialogContext = createContext<DialogContextValue | undefined>(undefined);

interface DialogStackEntry {
  id: string;
  openSeq: number;
  getPanel: () => HTMLDivElement | null;
}

let openCount = 0;
let previousOverflow = '';
let nextOpenSeq = 0;
const dialogStack: DialogStackEntry[] = [];

function removeDialogStack(id: string): void {
  const index = dialogStack.findIndex((entry) => entry.id === id);
  if (index !== -1) {
    dialogStack.splice(index, 1);
  }
}

function pushDialogStack(entry: DialogStackEntry): void {
  removeDialogStack(entry.id);
  let insertAt = dialogStack.length;
  while (insertAt > 0 && dialogStack[insertAt - 1].openSeq > entry.openSeq) {
    insertAt -= 1;
  }
  dialogStack.splice(insertAt, 0, entry);
}

function isTopDialog(id: string): boolean {
  return dialogStack[dialogStack.length - 1]?.id === id;
}

function focusDialogPanel(panel: HTMLDivElement | null): void {
  if (!panel) {
    return;
  }
  const autofocusNode = panel.querySelector<HTMLElement>('[autofocus]:not([disabled])');
  if (autofocusNode) {
    autofocusNode.focus();
  }
  if (!panel.contains(document.activeElement)) {
    panel.focus();
  }
}

function restoreFocusAfterClose(previouslyFocused: HTMLElement | null): void {
  const newTop = dialogStack[dialogStack.length - 1];
  if (newTop) {
    const newTopPanel = newTop.getPanel();
    if (
      previouslyFocused &&
      previouslyFocused.isConnected &&
      newTopPanel?.contains(previouslyFocused)
    ) {
      previouslyFocused.focus();
      return;
    }
    focusDialogPanel(newTopPanel);
    return;
  }

  if (previouslyFocused?.isConnected) {
    previouslyFocused.focus();
  }
}

function removeIdOnce(ids: string[], targetId: string): string[] {
  const index = ids.lastIndexOf(targetId);
  if (index === -1) {
    return ids;
  }
  return [...ids.slice(0, index), ...ids.slice(index + 1)];
}

function lockBodyScroll(): void {
  if (openCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  openCount += 1;
}

function unlockBodyScroll(): void {
  openCount = Math.max(0, openCount - 1);
  if (openCount === 0) {
    document.body.style.overflow = previousOverflow;
  }
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const SIZE_CLASSES: Record<DialogSize, string> = {
  sm: 'max-w-[380px]',
  md: 'max-w-[520px]',
  lg: 'max-w-[720px]',
  xl: 'max-w-[960px]',
};

function trapFocusInContainer(container: HTMLElement, event: KeyboardEvent): void {
  const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  const active = document.activeElement;
  if (focusables.length === 0) {
    event.preventDefault();
    if (!container.contains(active)) {
      container.focus();
    }
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (!container.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

export function Dialog({
  open,
  onOpenChange,
  size = 'md',
  closeOnOverlay = true,
  closeOnEsc = true,
  showCloseButton = true,
  closeLabel,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  className,
  children,
}: DialogProps) {
  const { t } = useTranslation('common');
  const instanceId = useId();
  const defaultTitleId = useId();
  const defaultDescriptionId = useId();
  const [titleIds, setTitleIds] = useState<string[]>([]);
  const [descriptionIds, setDescriptionIds] = useState<string[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const onOpenChangeRef = useRef(onOpenChange);
  const closeOnEscRef = useRef(closeOnEsc);
  const wasOpenRef = useRef(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const openSeqRef = useRef<number | null>(null);

  let currentOpenSeq = openSeqRef.current;
  if (!open) {
    openSeqRef.current = null;
    currentOpenSeq = null;
  } else if (currentOpenSeq === null) {
    nextOpenSeq += 1;
    currentOpenSeq = nextOpenSeq;
    openSeqRef.current = currentOpenSeq;
  }

  if (open && !wasOpenRef.current && typeof document !== 'undefined') {
    openerRef.current = document.activeElement as HTMLElement | null;
  }

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  useEffect(() => {
    closeOnEscRef.current = closeOnEsc;
  }, [closeOnEsc]);

  const getPanel = useCallback(() => panelRef.current, []);

  useEffect(() => {
    if (!open || currentOpenSeq === null) {
      wasOpenRef.current = false;
      return;
    }

    wasOpenRef.current = true;
    lockBodyScroll();
    pushDialogStack({
      id: instanceId,
      openSeq: currentOpenSeq,
      getPanel,
    });

    const activeElement = document.activeElement as HTMLElement | null;
    const isTop = isTopDialog(instanceId);
    const previouslyFocused =
      isTop && activeElement && !panelRef.current?.contains(activeElement)
        ? activeElement
        : openerRef.current;

    if (isTop) {
      focusDialogPanel(panelRef.current);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (!isTopDialog(instanceId)) {
        return;
      }
      if (event.key === 'Escape' && closeOnEscRef.current) {
        event.stopPropagation();
        onOpenChangeRef.current(false);
        return;
      }
      if (event.key === 'Tab' && panelRef.current) {
        trapFocusInContainer(panelRef.current, event);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      removeDialogStack(instanceId);
      unlockBodyScroll();
      wasOpenRef.current = false;
      openerRef.current = null;
      restoreFocusAfterClose(previouslyFocused);
    };
  }, [open, instanceId, currentOpenSeq, getPanel]);

  const registerTitle = useCallback((resolvedId: string) => {
    setTitleIds((prev) => [...prev, resolvedId]);
    return () => {
      setTitleIds((prev) => removeIdOnce(prev, resolvedId));
    };
  }, []);

  const registerDescription = useCallback((resolvedId: string) => {
    setDescriptionIds((prev) => [...prev, resolvedId]);
    return () => {
      setDescriptionIds((prev) => removeIdOnce(prev, resolvedId));
    };
  }, []);

  const contextValue = useMemo<DialogContextValue>(
    () => ({
      titleId: defaultTitleId,
      descriptionId: defaultDescriptionId,
      registerTitle,
      registerDescription,
    }),
    [defaultTitleId, defaultDescriptionId, registerTitle, registerDescription],
  );

  if (!open) {
    return null;
  }

  const labelledBy = titleIds.length > 0 ? Array.from(new Set(titleIds)).join(' ') : undefined;
  const describedBy =
    descriptionIds.length > 0 ? Array.from(new Set(descriptionIds)).join(' ') : ariaDescribedBy;

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px] max-[480px]:items-end max-[480px]:p-2"
      onMouseDown={(event) => {
        if (closeOnOverlay && event.target === event.currentTarget) {
          onOpenChange(false);
        }
      }}
    >
      <DialogContext.Provider value={contextValue}>
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-label={ariaLabel}
          tabIndex={-1}
          className={cn(
            'relative flex max-h-[calc(100vh-2rem)] w-full flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl outline-none max-[480px]:max-h-[calc(100vh-1rem)]',
            SIZE_CLASSES[size],
            className,
          )}
        >
          {showCloseButton && (
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label={closeLabel ?? t('actions.close', 'Close')}
              className="absolute right-3 top-3 z-10 inline-flex size-11 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:size-9"
            >
              <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          {children}
        </div>
      </DialogContext.Provider>
    </div>,
    document.body,
  );
}

export function DialogHeader({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex flex-col space-y-1.5 border-b border-[var(--border-default)] px-6 py-4 pr-14',
        className,
      )}
      {...props}
    />
  );
}

export function DialogTitle({ className, id, ref, ...props }: React.ComponentProps<'h2'>) {
  const context = useContext(DialogContext);
  const registerTitle = context?.registerTitle;
  const resolvedId = id ?? context?.titleId;

  useEffect(() => {
    if (!registerTitle || !resolvedId) {
      return;
    }
    return registerTitle(resolvedId);
  }, [registerTitle, resolvedId]);

  return (
    <h2
      ref={ref}
      id={resolvedId}
      className={cn('text-lg font-semibold leading-snug text-[var(--text-primary)]', className)}
      {...props}
    />
  );
}

export function DialogDescription({ className, id, ref, ...props }: React.ComponentProps<'p'>) {
  const context = useContext(DialogContext);
  const registerDescription = context?.registerDescription;
  const resolvedId = id ?? context?.descriptionId;

  useEffect(() => {
    if (!registerDescription || !resolvedId) {
      return;
    }
    return registerDescription(resolvedId);
  }, [registerDescription, resolvedId]);

  return (
    <p
      ref={ref}
      id={resolvedId}
      className={cn('text-sm text-[var(--text-secondary)]', className)}
      {...props}
    />
  );
}

export function DialogFooter({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-default)] px-6 py-4',
        className,
      )}
      {...props}
    />
  );
}
