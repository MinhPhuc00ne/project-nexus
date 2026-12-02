import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, Plus, AlertCircle, Home } from 'lucide-react';
import { Button, Card, CardContent, EmptyState, Skeleton } from '@/components/ui';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { useToast } from '../../components/ToastNotification';
import { toUserErrorMessage } from '@/lib/apiErrors';
import AddressFormModal, { type AddressFormData } from '../../components/address/AddressFormModal';
import AddressCard from '../../components/address/AddressCard';
import {
  getAddresses,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
  type UserAddress,
  type CreateAddressDto,
} from '@/features/account/services/address';

const initialForm: AddressFormData = {
  recipientName: '',
  phone: '',
  city: 'TP. Hồ Chí Minh',
  district: '',
  ward: '',
  street: '',
  isDefault: false,
};

export default function BuyerAddressesPage() {
  const { t } = useTranslation(['buyer', 'commerce']);
  const toast = useToast();
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(null);
  const [form, setForm] = useState<AddressFormData>(initialForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);
  const [pendingDeleteAddress, setPendingDeleteAddress] = useState<UserAddress | null>(null);

  const fetchAddresses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAddresses();
      setAddresses(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(toUserErrorMessage(err, t('buyer:addresses.loadError')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void fetchAddresses();
  }, [fetchAddresses]);

  const handleOpenAdd = () => {
    setEditingAddress(null);
    setForm({
      ...initialForm,
      isDefault: addresses.length === 0,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (addr: UserAddress) => {
    setEditingAddress(addr);
    setForm({
      recipientName: addr.recipientName,
      phone: addr.phone,
      city: addr.city,
      district: addr.district || '',
      ward: addr.ward || '',
      street: addr.street,
      isDefault: addr.isDefault,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingRef.current || saving) return;

    if (
      !form.recipientName.trim() ||
      !form.phone.trim() ||
      !form.street.trim() ||
      !form.city.trim()
    ) {
      setFormError(t('buyer:addresses.requiredFieldsError'));
      return;
    }

    if (!/^\+?\d{9,15}$/.test(form.phone.trim())) {
      setFormError(t('buyer:addresses.invalidPhoneError'));
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setFormError('');

    const dto: CreateAddressDto = {
      recipientName: form.recipientName.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      district: form.district.trim(),
      ward: form.ward.trim(),
      street: form.street.trim(),
      isDefault: form.isDefault,
    };

    try {
      if (editingAddress) {
        const updated = await updateAddress(editingAddress.id, dto);
        setAddresses((prev) =>
          prev.map((a) => {
            if (a.id === updated.id) return updated;
            if (updated.isDefault) return { ...a, isDefault: false };
            return a;
          }),
        );
        toast.success(t('buyer:addresses.updatedToast'));
      } else {
        const created = await createAddress(dto);
        setAddresses((prev) => {
          if (created.isDefault) {
            return [created, ...prev.map((a) => ({ ...a, isDefault: false }))];
          }
          return [created, ...prev];
        });
        toast.success(t('buyer:addresses.addedToast'));
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      setFormError(toUserErrorMessage(err, t('buyer:addresses.actionFailed')));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    if (settingDefaultId) return;
    setSettingDefaultId(id);
    try {
      await setDefaultAddress(id);
      setAddresses((prev) =>
        prev.map((addr) => ({
          ...addr,
          isDefault: addr.id === id,
        })),
      );
      toast.success(t('buyer:addresses.setDefaultToast'));
    } catch (err: unknown) {
      toast.error(toUserErrorMessage(err, t('buyer:addresses.setDefaultError')));
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteAddress || deletingId) return;
    const id = pendingDeleteAddress.id;
    setDeletingId(id);
    try {
      await deleteAddress(id);
      setAddresses((prev) => prev.filter((addr) => addr.id !== id));
      toast.success(t('buyer:addresses.deletedToast'));
      setPendingDeleteAddress(null);
    } catch (err: unknown) {
      toast.error(toUserErrorMessage(err, t('buyer:addresses.deleteError')));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Card>
      <CardContent className="p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-default)] pb-5">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
              <MapPin className="text-[var(--color-primary)]" size={22} aria-hidden="true" />
              {t('buyer:addresses.title')}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t('buyer:addresses.subtitle')}
            </p>
          </div>
          <Button type="button" onClick={handleOpenAdd}>
            <Plus size={16} aria-hidden="true" />
            <span>{t('buyer:addresses.addNew')}</span>
          </Button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-danger)]/40 bg-red-500/12 p-4 text-xs text-red-700 dark:text-red-300"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => void fetchAddresses()}>
              {t('buyer:addresses.retry')}
            </Button>
          </div>
        )}

        {loading && (
          <div
            role="status"
            aria-busy="true"
            aria-label={t('buyer:addresses.loading')}
            className="space-y-4"
          >
            <span className="sr-only">{t('buyer:addresses.loading')}</span>
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center"
              >
                <div className="flex-1 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <Skeleton variant="text" className="h-4 w-36" />
                    <Skeleton variant="text" className="h-4 w-24" />
                  </div>
                  <Skeleton variant="text" className="h-3.5 w-3/4" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-9 w-20 rounded-md" />
                  <Skeleton className="h-9 w-28 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && addresses.length === 0 && (
          <EmptyState
            icon={<Home size={26} aria-hidden="true" />}
            title={t('buyer:addresses.emptyTitle')}
            description={t('buyer:addresses.emptyDesc')}
            action={
              <Button type="button" onClick={handleOpenAdd}>
                <Plus size={16} aria-hidden="true" />
                <span>{t('buyer:addresses.addNow')}</span>
              </Button>
            }
          />
        )}

        {!loading && addresses.length > 0 && (
          <div className="space-y-4">
            {addresses.map((addr) => (
              <AddressCard
                key={addr.id}
                addr={addr}
                onEdit={handleOpenEdit}
                onSetDefault={(id) => void handleSetDefault(id)}
                onDelete={(id) => {
                  const found = addresses.find((item) => item.id === id) ?? null;
                  setPendingDeleteAddress(found);
                }}
                deletingId={deletingId}
                settingDefaultId={settingDefaultId}
              />
            ))}
          </div>
        )}

        <AddressFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          editingAddress={editingAddress}
          form={form}
          setForm={setForm}
          formError={formError}
          saving={saving}
          onSubmit={(e) => void handleSubmit(e)}
        />

        <ConfirmDialog
          open={Boolean(pendingDeleteAddress)}
          onOpenChange={(nextOpen) => {
            if (!nextOpen && !deletingId) {
              setPendingDeleteAddress(null);
            }
          }}
          title={t('commerce:addressExtra.confirmDeleteTitle')}
          description={t('commerce:addressExtra.confirmDeleteDesc', {
            name: pendingDeleteAddress?.recipientName ?? '',
          })}
          confirmLabel={t('commerce:addressExtra.confirmDeleteAction')}
          variant="destructive"
          loading={Boolean(deletingId)}
          onConfirm={handleConfirmDelete}
        />
      </CardContent>
    </Card>
  );
}
