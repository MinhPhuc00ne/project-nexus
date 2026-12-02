/** Header and sidebar styles shared across the Seller and Admin dashboards. */
export const dashboardChrome = {
  header:
    'z-20 flex min-h-20 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-md sm:px-7',
  headerActions: 'flex shrink-0 items-center gap-2 sm:gap-3',
  menuButton:
    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-[var(--color-primary)] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] lg:hidden',
  sidebar:
    'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[var(--border-default)] bg-[var(--bg-surface)] transition-transform lg:translate-x-0',
  sidebarBrand:
    'flex h-20 shrink-0 items-center gap-3 border-b border-[var(--border-default)] px-6',
  sidebarLabel: 'mb-2 px-3 text-[10px] font-semibold tracking-wider text-[var(--text-muted)]',
  navItem:
    'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10',
  navActive: 'bg-[var(--color-primary)] text-white shadow-sm',
  navIdle:
    'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--color-primary)]',
  sidebarBackdrop: 'fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-[1px] lg:hidden',
  accountButton:
    'flex min-h-11 items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:p-2',
  avatar:
    'flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-primary)] text-xs font-bold text-white',
  accountMenu:
    'absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-2 shadow-lg',
  notificationButton:
    'relative grid min-h-11 min-w-11 place-items-center rounded-lg border-0 bg-transparent p-2 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10 sm:min-w-10',
} as const;
