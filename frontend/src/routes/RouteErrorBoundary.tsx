import { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../components/ui/button';
import i18n from '../i18n';

export default class RouteErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main
        role="alert"
        className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[var(--bg-canvas)] p-6 text-center text-[var(--text-primary)]"
      >
        <AlertTriangle
          className="size-10 text-[var(--color-danger)]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <h1 className="text-xl font-semibold">{i18n.t('common:errorBoundary.title')}</h1>
        <p className="max-w-md text-sm text-[var(--text-secondary)]">
          {i18n.t('common:errorBoundary.description')}
        </p>
        <Button onClick={() => window.location.reload()}>
          {i18n.t('common:errorBoundary.reload')}
        </Button>
      </main>
    );
  }
}
