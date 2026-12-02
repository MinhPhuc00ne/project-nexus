import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../i18n/formatters';
import { ArrowLeft as ArrowLeftOutlined } from 'lucide-react';
import {
  Store as ShopOutlined,
  Plus as PlusOutlined,
  Trash2 as DeleteOutlined,
  Tag as TagOutlined,
  Zap as ThunderboltOutlined,
} from 'lucide-react';
import { PageHeading, Panel, SellerButton, SellerLink } from '../../components/seller/SellerUI';
import SellerProductImages from '../../components/seller/SellerProductImages';
import SellerCategoryPicker from '../../components/seller/SellerCategoryPicker';
import useSellerProductForm from '../../components/seller/useSellerProductForm';
import { useParams } from 'react-router-dom';
import { useSellerSession } from '../../components/seller/SellerSession';
import {
  PRESET_OPTION_GROUPS,
  computeEffectiveSale,
} from '@/features/catalog/services/productExtras';

const inputClass =
  'mt-2 min-h-11 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 disabled:bg-[var(--bg-elevated)] disabled:text-[var(--text-muted)] sm:min-h-10';

export default function SellerCreateProductPage() {
  const { id } = useParams<{ id: string }>();
  return <SellerProductFormPage key={id ?? 'new'} productId={id} />;
}

function SellerProductFormPage({ productId }: { productId?: string }) {
  const { t } = useTranslation('seller');
  const user = useSellerSession();
  const editing = Boolean(productId);
  const {
    form,
    setForm,
    saleConfig,
    setSaleConfig,
    optionGroups,
    setOptionGroups,
    files,
    setFiles,
    existingImages,
    setExistingImages,
    productLoading,
    productError,
    retryProduct,
    categoryOptions,
    categoryLoading,
    categoryError,
    retryCategories,
    pending,
    progress,
    error,
    reset,
    submit,
  } = useSellerProductForm(productId);

  const [newOptionInput, setNewOptionInput] = useState<Record<string, string>>({});

  const price = Number(form.price);
  const effectiveSale = computeEffectiveSale(price, saleConfig);
  const priceLabel =
    Number.isFinite(price) && price > 0
      ? formatCurrency(effectiveSale.effectivePrice)
      : t('productForm.noPrice');

  const handleAddPresetOption = (presetName: string, sampleValues: string[]) => {
    if (optionGroups.some((g) => g.name.toLowerCase() === presetName.toLowerCase())) return;
    setOptionGroups((prev) => [
      ...prev,
      {
        id: `opt-${crypto.randomUUID()}`,
        name: presetName,
        values: [...sampleValues],
      },
    ]);
  };

  const handleAddCustomOptionGroup = () => {
    setOptionGroups((prev) => [
      ...prev,
      {
        id: `opt-${crypto.randomUUID()}`,
        name: '',
        values: [],
      },
    ]);
  };

  const handleAddValueToGroup = (groupId: string) => {
    const raw = (newOptionInput[groupId] || '').trim();
    if (!raw) return;
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setOptionGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, values: Array.from(new Set([...g.values, ...parts])) } : g,
      ),
    );
    setNewOptionInput((prev) => ({ ...prev, [groupId]: '' }));
  };

  function handleRemoveValue(groupId: string, value: string) {
    setOptionGroups((groups) =>
      groups.map((group) => {
        if (group.id !== groupId) return group;
        return { ...group, values: group.values.filter((entry) => entry !== value) };
      }),
    );
  }

  if (productLoading)
    return (
      <p role="status" className="p-8 text-sm text-[var(--text-muted)]">
        {t('productForm.loadingProduct')}
      </p>
    );
  if (productError)
    return (
      <div
        role="alert"
        className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
      >
        <p>{productError}</p>
        <SellerButton secondary onClick={retryProduct}>
          {t('productForm.retry')}
        </SellerButton>
        <SellerLink to="/seller/products" secondary>
          {t('productForm.backToList')}
        </SellerLink>
      </div>
    );

  function getSubmitLabel() {
    if (pending) {
      return t('productForm.saving');
    }
    if (editing) {
      return t('productForm.saveChanges');
    }
    return t('productForm.submitPublish');
  }
  return (
    <div className="space-y-6">
      <PageHeading
        title={editing ? t('productForm.editTitle') : t('productForm.createTitle')}
        description={t('productForm.pageDesc')}
        actions={
          <SellerLink to="/seller/products" secondary>
            <ArrowLeftOutlined />
            {t('productForm.backToList')}
          </SellerLink>
        }
      />
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}
      {(!user.isSellerActive || user.isShopSuspended) && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {t('productForm.suspendedBanner')}
        </p>
      )}
      {pending && (
        <p
          role="status"
          className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200"
        >
          {progress || t('productForm.preparingBanner')}
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        aria-busy={pending}
      >
        <fieldset
          disabled={pending || user.isShopSuspended || !user.isSellerActive}
          className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_310px]"
        >
          <div className="min-w-0 space-y-5">
            <Panel title={t('productForm.infoTitle')} subtitle={t('productForm.infoSubtitle')}>
              <div className="space-y-5">
                <label className="block text-sm font-medium text-[var(--text-secondary)]">
                  {t('productForm.titleLabel')} <span className="text-red-500">*</span>
                  <input
                    required
                    maxLength={160}
                    value={form.title}
                    onChange={(event) => setForm({ ...form, title: event.target.value })}
                    className={inputClass}
                    placeholder={t('productForm.titlePlaceholder')}
                  />
                </label>
                <SellerCategoryPicker
                  options={categoryOptions}
                  value={form.categoryId}
                  onChange={(categoryId) => setForm((current) => ({ ...current, categoryId }))}
                  loading={categoryLoading}
                  disabled={
                    pending ||
                    user.isShopSuspended ||
                    !user.isSellerActive ||
                    categoryLoading ||
                    Boolean(categoryError) ||
                    !categoryOptions.length
                  }
                />
                {categoryError && (
                  <div role="alert" className="space-y-2 text-sm text-red-600 dark:text-red-400">
                    <p>{categoryError}</p>
                    <SellerButton secondary onClick={retryCategories}>
                      {t('productForm.reloadCategories')}
                    </SellerButton>
                  </div>
                )}
                {!categoryLoading && !categoryError && !categoryOptions.length && (
                  <p role="status" className="text-sm text-amber-700 dark:text-amber-400">
                    {t('productForm.noCategories')}
                  </p>
                )}
                <label className="block text-sm font-medium text-[var(--text-secondary)]">
                  {t('productForm.descLabel')} <span className="text-red-500">*</span>
                  <textarea
                    required
                    maxLength={5000}
                    rows={6}
                    value={form.description}
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                    className={inputClass}
                    placeholder={t('productForm.descPlaceholder')}
                  />
                  <span className="mt-1 block text-right text-xs font-normal tabular-nums text-[var(--text-muted)]">
                    {t('productForm.charCount', { count: form.description.length })}
                  </span>
                </label>
              </div>
            </Panel>

            <Panel title={t('productForm.imagesTitle')} subtitle={t('productForm.imagesSubtitle')}>
              <SellerProductImages
                files={files}
                onChange={setFiles}
                existingImages={existingImages}
                onExistingImagesChange={setExistingImages}
              />
            </Panel>

            {/* FEATURE #5: PRODUCT VARIANTS / OPTIONS (COLOR, SIZE, EDITION...) */}
            <Panel
              title={t('productForm.optionsTitle')}
              subtitle={t('productForm.optionsSubtitle')}
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {t('productForm.quickAddLabel')}
                  </span>
                  {PRESET_OPTION_GROUPS.map((preset, idx) => {
                    const localizedName = t(`productForm.presetGroups.${idx}.name`, {
                      defaultValue: preset.name,
                    });
                    const localizedValues = preset.sampleValues.map((val, valIdx) =>
                      t(`productForm.presetGroups.${idx}.sampleValues.${valIdx}`, {
                        defaultValue: val,
                      }),
                    );
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => handleAddPresetOption(localizedName, localizedValues)}
                        className="inline-flex min-h-11 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/60 sm:min-h-8"
                      >
                        <PlusOutlined /> {localizedName}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={handleAddCustomOptionGroup}
                    className="inline-flex min-h-11 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)] sm:min-h-8"
                  >
                    <PlusOutlined /> {t('productForm.customOptionBtn')}
                  </button>
                </div>

                {optionGroups.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 text-center text-xs text-[var(--text-muted)]">
                    {t('productForm.noOptionsHint')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {optionGroups.map((group, groupIndex) => {
                      const groupId = group.id ?? `option-${groupIndex}`;
                      return (
                        <div
                          key={groupId}
                          className="space-y-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex-1">
                              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                                {t('productForm.groupNameLabel')}
                                <input
                                  type="text"
                                  value={group.name}
                                  onChange={(e) =>
                                    setOptionGroups((prev) =>
                                      prev.map((g) =>
                                        g.id === groupId ? { ...g, name: e.target.value } : g,
                                      ),
                                    )
                                  }
                                  placeholder={t('productForm.groupNamePlaceholder')}
                                  className="mt-1 min-h-11 w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] sm:min-h-9"
                                />
                              </label>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setOptionGroups((prev) => prev.filter((g) => g.id !== groupId))
                              }
                              className="mt-5 inline-flex min-h-11 items-center gap-1 rounded-md border border-red-200 bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40 sm:min-h-9"
                            >
                              <DeleteOutlined /> {t('productForm.deleteGroup')}
                            </button>
                          </div>

                          <div>
                            <span className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                              {t('productForm.choicesLabel')}
                            </span>
                            <div className="mb-2 flex flex-wrap gap-1.5">
                              {group.values.map((val) => (
                                <span
                                  key={val}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] dark:border-blue-800/60"
                                >
                                  <TagOutlined className="text-[11px] text-[var(--color-primary)]" />
                                  {val}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveValue(groupId, val)}
                                    className="font-bold text-[var(--text-muted)] hover:text-red-600"
                                    aria-label={t('productForm.removeChoiceAria', { val })}
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={newOptionInput[groupId] || ''}
                                onChange={(e) =>
                                  setNewOptionInput((prev) => ({
                                    ...prev,
                                    [groupId]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddValueToGroup(groupId);
                                  }
                                }}
                                placeholder={t('productForm.choicePlaceholder')}
                                className="min-h-11 flex-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] sm:min-h-9"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddValueToGroup(groupId)}
                                className="min-h-11 rounded-md bg-[var(--color-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)] sm:min-h-9"
                              >
                                {t('productForm.addChoiceBtn')}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Panel>

            <Panel
              title={t('productForm.pricingTitle')}
              subtitle={t('productForm.pricingSubtitle')}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-[var(--text-secondary)]">
                  {t('productForm.basePriceLabel')} <span className="text-red-500">*</span>
                  <input
                    required
                    type="number"
                    min={1000}
                    max={999999999999}
                    step={1}
                    value={form.price}
                    onChange={(event) => {
                      const nextPrice = event.target.value;
                      setForm({ ...form, price: nextPrice });
                      const numPrice = Number(nextPrice);
                      if (saleConfig.enabled && Number.isFinite(numPrice) && numPrice > 0) {
                        const nextSalePrice = Math.max(
                          1000,
                          Math.round((numPrice * (100 - saleConfig.discountPercent)) / 100),
                        );
                        setSaleConfig((prev) => ({ ...prev, salePrice: nextSalePrice }));
                      }
                    }}
                    className={inputClass}
                    placeholder={t('productForm.basePricePlaceholder')}
                  />
                </label>
                <label className="text-sm font-medium text-[var(--text-secondary)]">
                  {t('productForm.stockLabel')} <span className="text-red-500">*</span>
                  <input
                    required
                    type="number"
                    min={editing ? 0 : 1}
                    step={1}
                    value={form.quantity}
                    onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                    className={inputClass}
                    placeholder={t('productForm.stockPlaceholder')}
                  />
                </label>
              </div>
            </Panel>

            {/* FEATURE #2: PRODUCT SALE / DISCOUNT CAMPAIGN */}
            <Panel title={t('productForm.saleTitle')} subtitle={t('productForm.saleSubtitle')}>
              <div className="space-y-4">
                <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/60 p-3.5 dark:border-blue-900/60 dark:bg-blue-950/35">
                  <div className="flex items-center gap-2.5">
                    <ThunderboltOutlined className="text-lg text-[var(--color-primary)]" />
                    <div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        {t('productForm.enableSaleTitle')}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {t('productForm.enableSaleDesc')}
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={saleConfig.enabled}
                    onChange={(e) => {
                      const enabled = e.target.checked;
                      const base = Number(form.price) || 0;
                      const pct = saleConfig.discountPercent || 10;
                      const calcPrice =
                        base > 0 ? Math.max(1000, Math.round((base * (100 - pct)) / 100)) : 0;
                      setSaleConfig((prev) => ({
                        ...prev,
                        enabled,
                        discountPercent: pct,
                        salePrice: calcPrice,
                      }));
                    }}
                    className="h-5 w-5 cursor-pointer accent-[var(--color-primary)]"
                  />
                </label>

                {saleConfig.enabled && (
                  <div className="grid gap-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 sm:grid-cols-3">
                    <label className="text-xs font-semibold text-[var(--text-secondary)]">
                      {t('productForm.discountPercent')}
                      <input
                        type="number"
                        min={1}
                        max={95}
                        step={1}
                        value={saleConfig.discountPercent}
                        onChange={(e) => {
                          const pct = Math.max(1, Math.min(95, Number(e.target.value) || 0));
                          const base = Number(form.price) || 0;
                          const calcSalePrice =
                            base > 0 ? Math.max(1000, Math.round((base * (100 - pct)) / 100)) : 0;
                          setSaleConfig((prev) => ({
                            ...prev,
                            discountPercent: pct,
                            salePrice: calcSalePrice,
                          }));
                        }}
                        className={inputClass}
                      />
                    </label>

                    <label className="text-xs font-semibold text-[var(--text-secondary)]">
                      {t('productForm.salePriceLabel')}
                      <input
                        type="number"
                        min={1000}
                        step={1000}
                        value={
                          saleConfig.salePrice ||
                          (Number(form.price) > 0
                            ? Math.round(
                                (Number(form.price) * (100 - saleConfig.discountPercent)) / 100,
                              )
                            : '')
                        }
                        onChange={(e) => {
                          const customSale = Number(e.target.value) || 0;
                          const base = Number(form.price) || 0;
                          const pct =
                            base > 0 && customSale > 0 && customSale < base
                              ? Math.max(
                                  1,
                                  Math.min(95, Math.round(((base - customSale) / base) * 100)),
                                )
                              : saleConfig.discountPercent;
                          setSaleConfig((prev) => ({
                            ...prev,
                            salePrice: customSale,
                            discountPercent: pct,
                          }));
                        }}
                        className={inputClass}
                      />
                    </label>

                    <label className="text-xs font-semibold text-[var(--text-secondary)]">
                      {t('productForm.saleBadgeLabel')}
                      <select
                        value={saleConfig.label || 'FLASH SALE'}
                        onChange={(e) =>
                          setSaleConfig((prev) => ({ ...prev, label: e.target.value }))
                        }
                        className={inputClass}
                      >
                        <option value="FLASH SALE">
                          {t('products.saleModal.badges.FLASH_SALE')}
                        </option>
                        <option value="HOT DEAL">{t('products.saleModal.badges.HOT_DEAL')}</option>
                        <option value="SPECIAL OFFER">
                          {t('products.saleModal.badges.SPECIAL_OFFER')}
                        </option>
                        <option value="CLEARANCE">
                          {t('products.saleModal.badges.CLEARANCE')}
                        </option>
                      </select>
                    </label>

                    {Number(form.price) > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs dark:border-blue-900/60 dark:bg-blue-950/40 sm:col-span-3">
                        <span className="tabular-nums text-[var(--text-secondary)]">
                          {t('productForm.buyerPreview')}{' '}
                          <strong className="text-sm text-[var(--color-primary)]">
                            {formatCurrency(effectiveSale.effectivePrice)}
                          </strong>{' '}
                          <span className="ml-1 line-through text-[var(--text-muted)]">
                            {formatCurrency(Number(form.price))}
                          </span>
                        </span>
                        <span className="rounded bg-[var(--color-primary)] px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                          {saleConfig.label || 'FLASH SALE'} -{effectiveSale.discountPercent}%
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Panel>

            <Panel
              title={t('productForm.shippingTitle')}
              subtitle={t('productForm.shippingSubtitle')}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ['weight', t('productForm.weight')],
                    ['length', t('productForm.length')],
                    ['width', t('productForm.width')],
                    ['height', t('productForm.height')],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="text-sm font-medium text-[var(--text-secondary)]">
                    {label}
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={form[key]}
                      onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                      className={inputClass}
                      placeholder={t('productForm.dimensionPlaceholder')}
                    />
                  </label>
                ))}
              </div>
            </Panel>
            <div className="flex flex-wrap justify-end gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
              <SellerButton secondary onClick={reset}>
                {editing ? t('productForm.resetEdit') : t('productForm.resetCreate')}
              </SellerButton>
              <SellerButton
                type="submit"
                disabled={
                  pending || categoryLoading || Boolean(categoryError) || !categoryOptions.length
                }
              >
                <ShopOutlined />
                {getSubmitLabel()}
              </SellerButton>
            </div>
          </div>
          <aside className="space-y-5 xl:sticky xl:top-24">
            <Panel
              title={t('productForm.previewTitle')}
              subtitle={
                editing ? t('productForm.previewEditSub') : t('productForm.previewCreateSub')
              }
            >
              <div className="space-y-4">
                <div className="flex h-28 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--color-primary)]">
                  <ShopOutlined className="text-4xl" />
                </div>
                <h2 className="break-words text-base font-semibold text-[var(--text-primary)]">
                  {form.title.trim() || t('productForm.untitled')}
                </h2>
                <div>
                  <p className="text-lg font-bold tabular-nums text-[var(--color-primary)]">
                    {priceLabel}
                  </p>
                  {effectiveSale.isOnSale && (
                    <div className="mt-1 flex items-center gap-2 text-xs tabular-nums">
                      <span className="line-through text-[var(--text-muted)]">
                        {formatCurrency(effectiveSale.originalPrice)}
                      </span>
                      <span className="rounded bg-[var(--color-primary)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        -{effectiveSale.discountPercent}%
                      </span>
                    </div>
                  )}
                </div>
                <dl className="space-y-3 text-xs tabular-nums">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)]">{t('productForm.selectedImages')}</dt>
                    <dd className="text-[var(--text-primary)]">
                      {files.length + existingImages.length}/5
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)]">{t('productForm.quantity')}</dt>
                    <dd className="text-[var(--text-primary)]">
                      {form.quantity || t('productForm.dimensionPlaceholder')}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)]">
                      {t('productForm.optionGroupsCount')}
                    </dt>
                    <dd className="font-semibold text-[var(--color-primary)]">
                      {t('productForm.groupsUnit', {
                        count: optionGroups.filter((g) => g.name && g.values.length).length,
                      })}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)]">{t('productForm.saleStatus')}</dt>
                    <dd className="font-semibold text-[var(--color-primary)]">
                      {effectiveSale.isOnSale
                        ? t('productForm.saleActive', { pct: effectiveSale.discountPercent })
                        : t('productForm.saleInactive')}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)]">{t('productForm.statusLabel')}</dt>
                    <dd className="text-[var(--color-primary)]">
                      {editing ? t('productForm.statusEditing') : t('productForm.statusDraft')}
                    </dd>
                  </div>
                </dl>
              </div>
            </Panel>
            <p className="px-1 text-xs leading-6 text-[var(--text-muted)]">
              {editing ? t('productForm.asideEditNote') : t('productForm.asideCreateNote')}
            </p>
          </aside>
        </fieldset>
      </form>
    </div>
  );
}
