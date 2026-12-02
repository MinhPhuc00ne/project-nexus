import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader } from '../../components/ui/card';
import { ROUTES } from '../../routes/paths';

export default function NotFoundPage() {
  const { t } = useTranslation('guest');
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[var(--bg-canvas)] px-4 py-16 sm:px-8">
      <Card className="mx-auto w-full max-w-lg text-center shadow-sm dark:shadow-none">
        <CardHeader>
          <div className="mb-2">
            <span className="text-6xl font-extrabold text-[var(--color-primary)] tabular-nums">
              404
            </span>
          </div>
          <h1 className="text-2xl font-bold leading-snug text-[var(--text-primary)]">
            {t('notFound.title')}
          </h1>
          <CardDescription>{t('notFound.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to={ROUTES.HOME}
              className="inline-flex h-10 min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10"
            >
              {t('notFound.backHome')}
            </Link>
            <Link
              to={ROUTES.SEARCH}
              className="inline-flex h-10 min-h-11 items-center justify-center gap-2 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] sm:min-h-10"
            >
              {t('notFound.browseCatalog')}
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
