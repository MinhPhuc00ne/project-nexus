import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCategoriesApi, type CategoryNode } from '@/features/catalog/services/products.service';
import { DEFAULT_CATEGORY_IMAGE, getCategoryImageUrl } from '../../constants/categoryImages';
import { ROUTES } from '../../routes/paths';
import { SafeImage } from '../common/SafeImage';

export default function HomeCategoriesSection() {
  const { t } = useTranslation('guest');
  const [categories, setCategories] = useState<CategoryNode[]>([]);

  useEffect(() => {
    let isMounted = true;
    async function loadCategories() {
      try {
        const data = await getCategoriesApi();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setCategories(data);
        }
      } catch (error) {
        // Nothing to show is the honest answer; the section hides itself.
        console.warn('Unable to load categories:', error);
      }
    }

    void loadCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  const displayCategories = categories.slice(0, 6);

  return (
    <section className="mt-5 rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] pb-4">
        <div className="flex items-center gap-2">
          <span className="text-[var(--color-primary)]">
            <ShoppingCart size={18} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h2 className="text-[15px] font-extrabold uppercase tracking-[0.05em] text-[var(--text-primary)]">
            {t('home.categoriesSection.title')}
          </h2>
        </div>

        <Link
          to={ROUTES.CATEGORY}
          className="inline-flex min-h-11 items-center text-xs font-semibold text-[var(--color-primary)] transition hover:underline sm:min-h-0"
        >
          {t('home.categoriesSection.viewAll')}
        </Link>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {displayCategories.map((category) => {
          const imageUrl = getCategoryImageUrl(category);
          const searchUrl = `${ROUTES.SEARCH}?categoryId=${encodeURIComponent(category.id)}&categoryName=${encodeURIComponent(category.name)}`;

          return (
            <Link
              key={category.id}
              to={searchUrl}
              className="group block rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 text-center transition-[transform,box-shadow,border-color] duration-[180ms] ease-in-out hover:-translate-y-0.5 hover:border-[var(--color-primary)] hover:bg-[var(--bg-muted)] hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none"
            >
              <SafeImage
                src={imageUrl}
                alt={category.name}
                fallbackSrc={DEFAULT_CATEGORY_IMAGE}
                loading="lazy"
                aspectRatio="square"
                containerClassName="mx-auto h-20 w-20 rounded-[14px]"
                className="transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
              />

              <h3 className="mt-3 text-[13px] font-bold leading-5 text-[var(--text-primary)] transition-colors group-hover:text-[var(--color-primary)]">
                {category.name}
              </h3>

              <p className="mt-1 text-[11px] tabular-nums text-[var(--text-muted)]">
                {category.children && category.children.length > 0
                  ? t('home.categoriesSection.subcategoriesCount', {
                      count: category.children.length,
                    })
                  : t('home.categoriesSection.manyProducts')}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
