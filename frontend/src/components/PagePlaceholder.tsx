import { useTranslation } from 'react-i18next';
import { Badge } from './ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from './ui/card';

export interface PagePlaceholderProps {
  area: 'Admin' | 'Buyer' | 'Seller' | 'Staff' | 'Guest' | 'Auth' | string;
  title: string;
  description?: string;
}

export default function PagePlaceholder({ area, title, description }: PagePlaceholderProps) {
  const { t } = useTranslation('common');
  const resolvedDescription = description ?? t('pagePlaceholder.defaultDescription');
  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] px-4 py-10 text-[var(--text-primary)] sm:px-8">
      <Card className="mx-auto w-full max-w-4xl shadow-sm">
        <CardHeader>
          <div className="mb-1">
            <Badge variant="primary" size="md" className="uppercase">
              {area}
            </Badge>
          </div>
          <CardTitle className="text-xl font-bold">{title}</CardTitle>
          <CardDescription>{resolvedDescription}</CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}
