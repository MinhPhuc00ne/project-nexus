import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import {
  createCategory,
  getCategoryTree,
  updateAdminProductCategory,
} from '@/features/admin/services/admin';
import { getStoredToken } from '@/features/auth/services/auth';
import { useAuth } from '../../../contexts/AuthContext';
import type { AdminProduct } from '@/features/admin/types/admin-product.types';
import type { CategoryTreeItem } from '@/features/catalog/types/category.types';
import { flattenCategories } from '../../../utils/category-tree';
import { toUserErrorMessage, UserFacingError } from '../../../lib/apiErrors';
import Popup from '../../Popup';
import { Input } from '../../ui/input';
import { Select } from '../../ui/select';
import { Textarea } from '../../ui/textarea';
import { Button } from '../shared/AdminUI';

function insertCategory(tree: CategoryTreeItem[], category: CategoryTreeItem): CategoryTreeItem[] {
  if (!category.parentId) return [...tree, category];
  return tree.map((item) =>
    item.id === category.parentId
      ? { ...item, children: [...(item.children ?? []), category] }
      : { ...item, children: insertCategory(item.children ?? [], category) },
  );
}

export default function ProductCategoryDialog({
  product,
  onClose,
  onSaved,
  onCategoriesChanged,
}: {
  product: AdminProduct;
  onClose: () => void;
  onSaved: (message: string) => void;
  onCategoriesChanged: () => void;
}) {
  const { t } = useTranslation('admin');
  const { token } = useAuth();
  const [categories, setCategories] = useState<CategoryTreeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);
  const [categoryId, setCategoryId] = useState(product.category?.id ?? '');
  const [reason, setReason] = useState('');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [pending, setPending] = useState<'create' | 'save' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const mounted = useRef(false);
  const options = flattenCategories(categories);
  const currentSession = () => mounted.current && getStoredToken() === token;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    void getCategoryTree(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCategories(result);
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setLoadError(toUserErrorMessage(cause, t('management.loadCategoriesError')));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, revision, t]);

  async function addCategory() {
    if (lock.current || loading || loadError) return;
    if (!name.trim()) {
      setError(t('management.newCategoryNameRequired'));
      return;
    }
    const parent = options.find((entry) => entry.category.id === parentId)?.category;
    if (parentId && (!parent || parent.level >= 3)) {
      setError(t('management.parentCategoryRequired'));
      return;
    }
    lock.current = true;
    setPending('create');
    setError('');
    try {
      const created = await createCategory({ name: name.trim(), parentId: parentId || undefined });
      if (currentSession()) {
        setCategories((current) => insertCategory(current, created));
        setCategoryId(created.id);
        setCreating(false);
        setName('');
        setParentId('');
        setNotice(t('management.categoryCreatedHint', { value1: created.name }));
        onCategoriesChanged();
      }
    } catch (cause) {
      if (currentSession())
        setError(toUserErrorMessage(cause, t('management.createCategoryError')));
    } finally {
      lock.current = false;
      if (currentSession()) setPending(null);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (lock.current || loading || loadError || creating) return;
    if (!categoryId || !options.some((entry) => entry.category.id === categoryId)) {
      setError(t('management.validCategoryRequired'));
      return;
    }
    lock.current = true;
    setPending('save');
    setError('');
    try {
      const result = await updateAdminProductCategory(product.id, {
        categoryId,
        reason: reason.trim() || undefined,
      });
      if (!result.success) throw new UserFacingError(t('management.updateCategoryError'));
      if (currentSession()) onSaved(result.message);
    } catch (cause) {
      if (currentSession())
        setError(toUserErrorMessage(cause, t('management.updateCategoryError')));
    } finally {
      lock.current = false;
      if (currentSession()) setPending(null);
    }
  }

  return (
    <Popup
      isOpen
      title={
        product.category
          ? t('management.changeProductCategory')
          : t('management.assignProductCategory')
      }
      onClose={() => {
        if (!lock.current) onClose();
      }}
      closeOnOverlay={!pending}
      closeOnEsc={!pending}
      showCloseButton={!pending}
    >
      <form onSubmit={(event) => void save(event)} className="space-y-4">
        <div className="rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/8 p-3 text-sm">
          <p className="break-words font-semibold text-[var(--text-primary)]">{product.title}</p>
          <p className="mt-1 text-[var(--text-secondary)]">
            {t('management.currentCategory')}{' '}
            {product.category?.name || t('management.uncategorized')}
          </p>
        </div>
        {loading && (
          <p role="status" className="text-sm text-[var(--text-muted)]">
            {t('management.loadingCategories')}
          </p>
        )}
        {loadError && (
          <div role="alert" className="space-y-2 text-sm text-rose-700 dark:text-rose-300">
            <p>{loadError}</p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRevision((value) => value + 1)}
            >
              {t('management.retry')}
            </Button>
          </div>
        )}
        <fieldset
          disabled={!!pending || loading || !!loadError}
          className="space-y-4 disabled:opacity-60"
        >
          <label className="block text-sm font-medium text-[var(--text-primary)]">
            {t('management.productCategory')}
            <Select
              required
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setError('');
              }}
              containerClassName="mt-2"
            >
              <option value="">{t('management.selectCategory')}</option>
              {options.map(({ category, path }) => (
                <option key={category.id} value={category.id}>
                  {path}
                </option>
              ))}
            </Select>
          </label>
          {!creating ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setCreating(true);
                setError('');
                setNotice('');
              }}
            >
              <Plus size={15} aria-hidden="true" /> {t('management.addCategory')}
            </Button>
          ) : (
            <section
              aria-label={t('management.addCategory')}
              className="space-y-3 rounded-lg border border-[var(--border-default)] p-3"
            >
              <label className="block text-sm font-medium text-[var(--text-primary)]">
                {t('management.newCategoryName')}
                <Input
                  autoFocus
                  value={name}
                  maxLength={100}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-2"
                />
              </label>
              <label className="block text-sm font-medium text-[var(--text-primary)]">
                {t('management.parentCategory')}
                <Select
                  value={parentId}
                  onChange={(event) => setParentId(event.target.value)}
                  containerClassName="mt-2"
                >
                  <option value="">{t('management.rootCategory')}</option>
                  {options
                    .filter(({ category }) => category.level < 3)
                    .map(({ category, path }) => (
                      <option key={category.id} value={category.id}>
                        {path}
                      </option>
                    ))}
                </Select>
              </label>
              <div className="flex gap-2">
                <Button type="button" onClick={() => void addCategory()}>
                  {pending === 'create'
                    ? t('management.creating')
                    : t('management.createAndSelect')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setCreating(false);
                    setError('');
                  }}
                >
                  {t('management.cancelCreate')}
                </Button>
              </div>
            </section>
          )}
          <label className="block text-sm font-medium text-[var(--text-primary)]">
            {t('management.sellerNote')}
            <Textarea
              value={reason}
              maxLength={500}
              rows={3}
              onChange={(event) => setReason(event.target.value)}
              className="mt-2"
            />
          </label>
        </fieldset>
        {notice && (
          <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
            {notice}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {error}
          </p>
        )}
        <p className="text-xs text-[var(--text-muted)]">{t('management.sellerCategoryNotice')}</p>
        <div className="flex justify-end gap-2 border-t border-[var(--border-default)] pt-4">
          <Button type="button" variant="secondary" disabled={!!pending} onClick={onClose}>
            {t('management.close')}
          </Button>
          <Button
            type="submit"
            disabled={
              !!pending ||
              loading ||
              !!loadError ||
              creating ||
              !categoryId ||
              categoryId === product.category?.id
            }
          >
            {pending === 'save' ? t('management.saving') : t('management.saveCategory')}
          </Button>
        </div>
      </form>
    </Popup>
  );
}
