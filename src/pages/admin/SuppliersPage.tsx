import { useCallback, useEffect, useState } from 'react';
import { Mail, Pencil, Phone, Plus, Trash2, Truck } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Checkbox, Input, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Paginated, Supplier } from '@/types';

const emptyForm = {
    name: '',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
    is_active: true,
};

export default function SuppliersPage() {
    const { notify } = useToast();
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Supplier | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Supplier>>('/admin/suppliers', {
                params: { search: search || undefined, status: status || undefined, page, per_page: 10 },
            });
            setSuppliers(response.data.data);
            setMeta({
                current_page: response.data.meta.current_page,
                last_page: response.data.meta.last_page,
                total: response.data.meta.total,
                from: response.data.meta.from ?? 0,
                to: response.data.meta.to ?? 0,
            });
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, [search, status, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setErrors({});
        setModalOpen(true);
    };

    const openEdit = (supplier: Supplier) => {
        setEditing(supplier);
        setForm({
            name: supplier.name,
            contact_person: supplier.contact_person ?? '',
            phone: supplier.phone ?? '',
            email: supplier.email ?? '',
            address: supplier.address ?? '',
            is_active: supplier.is_active,
        });
        setErrors({});
        setModalOpen(true);
    };

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setErrors({});

        try {
            if (editing) {
                await api.put(`/admin/suppliers/${editing.id}`, form);
                notify('Supplier berhasil diperbarui.');
            } else {
                await api.post('/admin/suppliers', form);
                notify('Supplier berhasil ditambahkan.');
            }

            setModalOpen(false);
            await load();
        } catch (saveError) {
            setErrors(getFieldErrors(saveError));
            notify(getErrorMessage(saveError), 'error');
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);

        try {
            const response = await api.delete<{ message: string }>(`/admin/suppliers/${deleteTarget.id}`);
            notify(response.data.message);
            setDeleteTarget(null);
            await load();
        } catch (deleteError) {
            notify(getErrorMessage(deleteError), 'error');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Katalog Produk"
                title="Supplier"
                description="Kelola mitra pemasok dan informasi kontak untuk kebutuhan pembelian stok."
                actions={
                    <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                        Tambah Supplier
                    </Button>
                }
            />

            <div className="card-surface overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
                    <form
                        className="flex-1"
                        onSubmit={(event) => {
                            event.preventDefault();
                            setPage(1);
                            setSearch(searchInput.trim());
                        }}
                    >
                        <SearchInput
                            value={searchInput}
                            onChange={setSearchInput}
                            placeholder="Cari supplier, kontak, atau telepon..."
                        />
                    </form>
                    <select
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                    >
                        <option value="">Semua status</option>
                        <option value="active">Aktif</option>
                        <option value="inactive">Nonaktif</option>
                    </select>
                    <p className="text-xs font-medium text-slate-500">{meta.total} supplier</p>
                </div>

                {loading ? (
                    <PageLoader label="Memuat supplier..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : suppliers.length === 0 ? (
                    <EmptyState
                        title="Belum ada supplier"
                        description="Tambahkan supplier untuk mempermudah pencatatan pembelian."
                        icon={Truck}
                        action={<Button size="sm" onClick={openCreate} icon={<Plus className="h-4 w-4" />}>Tambah Supplier</Button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[860px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">Supplier</th>
                                        <th className="px-4 py-3">Kontak</th>
                                        <th className="px-4 py-3">Telepon / Email</th>
                                        <th className="px-4 py-3 text-center">Produk</th>
                                        <th className="px-4 py-3 text-center">Pembelian</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {suppliers.map((supplier) => (
                                        <tr key={supplier.id} className="transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                                                        <Truck className="h-5 w-5" />
                                                    </span>
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-800">{supplier.name}</p>
                                                        <p className="mt-0.5 max-w-[240px] truncate text-[10px] text-slate-400">
                                                            {supplier.address ?? 'Alamat belum diisi'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600">{supplier.contact_person ?? '-'}</td>
                                            <td className="px-4 py-3.5">
                                                <div className="space-y-1 text-[11px] text-slate-500">
                                                    {supplier.phone && (
                                                        <p className="flex items-center gap-1.5">
                                                            <Phone className="h-3 w-3" /> {supplier.phone}
                                                        </p>
                                                    )}
                                                    {supplier.email && (
                                                        <p className="flex items-center gap-1.5">
                                                            <Mail className="h-3 w-3" /> {supplier.email}
                                                        </p>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <Badge>{supplier.products_count ?? 0}</Badge>
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <Badge>{supplier.purchases_count ?? 0}</Badge>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <Badge
                                                    tone={
                                                        supplier.is_active
                                                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                            : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                                                    }
                                                    dot
                                                >
                                                    {supplier.is_active ? 'Aktif' : 'Nonaktif'}
                                                </Badge>
                                                <p className="mt-1 text-[10px] text-slate-400">{formatDate(supplier.created_at)}</p>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(supplier)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"
                                                        aria-label="Edit supplier"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(supplier)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                                        aria-label="Hapus supplier"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            currentPage={meta.current_page}
                            lastPage={meta.last_page}
                            total={meta.total}
                            from={meta.from}
                            to={meta.to}
                            onPageChange={setPage}
                        />
                    </>
                )}
            </div>

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Supplier' : 'Tambah Supplier'}
                subtitle="Lengkapi informasi mitra pemasok Anda."
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
                            Batal
                        </Button>
                        <Button onClick={save} loading={saving}>
                            {editing ? 'Simpan Perubahan' : 'Simpan Supplier'}
                        </Button>
                    </>
                }
            >
                <form onSubmit={save} className="space-y-4">
                    <Input
                        label="Nama Supplier"
                        name="name"
                        required
                        value={form.name}
                        onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                        error={errors.name}
                        placeholder="PT Nusantara Elektronik"
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Nama Kontak"
                            name="contact_person"
                            value={form.contact_person}
                            onChange={(event) => setForm((current) => ({ ...current, contact_person: event.target.value }))}
                            error={errors.contact_person}
                            placeholder="Hendra Gunawan"
                        />
                        <Input
                            label="Telepon"
                            name="phone"
                            value={form.phone}
                            onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                            error={errors.phone}
                            placeholder="021-7001-2211"
                        />
                    </div>
                    <Input
                        label="Email"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                        error={errors.email}
                        placeholder="sales@supplier.co.id"
                    />
                    <Textarea
                        label="Alamat"
                        name="address"
                        value={form.address}
                        onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
                        error={errors.address}
                        placeholder="Alamat lengkap supplier..."
                    />
                    <Checkbox
                        label="Supplier aktif"
                        description="Supplier aktif dapat dipilih saat mencatat pembelian."
                        checked={form.is_active}
                        onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))}
                    />
                </form>
            </Modal>

            <ConfirmDialog
                open={deleteTarget !== null}
                onClose={() => setDeleteTarget(null)}
                onConfirm={remove}
                loading={deleting}
                title="Hapus supplier?"
                message={`Supplier "${deleteTarget?.name ?? ''}" akan dihapus. Supplier yang masih memiliki produk atau riwayat pembelian tidak dapat dihapus.`}
                confirmLabel="Hapus supplier"
            />
        </div>
    );
}
