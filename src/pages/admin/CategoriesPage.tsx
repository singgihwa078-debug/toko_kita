import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Checkbox, Input, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { cn, formatDate } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Category, Paginated } from '@/types';

const colors = [
    { value: 'emerald', className: 'bg-emerald-500' },
    { value: 'sky', className: 'bg-sky-500' },
    { value: 'rose', className: 'bg-rose-500' },
    { value: 'amber', className: 'bg-amber-500' },
    { value: 'teal', className: 'bg-teal-500' },
    { value: 'slate', className: 'bg-slate-500' },
];

const emptyForm = {
    name: '',
    description: '',
    color: 'emerald',
    is_active: true,
};

export default function CategoriesPage() {
    const { notify } = useToast();
    const [categories, setCategories] = useState<Category[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Category | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Category>>('/admin/categories', {
                params: { search: search || undefined, page, per_page: 10 },
            });
            setCategories(response.data.data);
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
    }, [search, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setErrors({});
        setModalOpen(true);
    };

    const openEdit = (category: Category) => {
        setEditing(category);
        setForm({
            name: category.name,
            description: category.description ?? '',
            color: category.color ?? 'emerald',
            is_active: category.is_active,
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
                await api.put(`/admin/categories/${editing.id}`, form);
                notify('Kategori berhasil diperbarui.');
            } else {
                await api.post('/admin/categories', form);
                notify('Kategori berhasil ditambahkan.');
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
            const response = await api.delete<{ message: string }>(`/admin/categories/${deleteTarget.id}`);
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
                title="Kategori"
                description="Kelompokkan produk agar pelanggan lebih mudah menemukan yang mereka butuhkan."
                actions={
                    <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                        Tambah Kategori
                    </Button>
                }
            />

            <div className="card-surface overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
                    <form
                        className="flex-1"
                        onSubmit={(event) => {
                            event.preventDefault();
                            setPage(1);
                            setSearch(searchInput.trim());
                        }}
                    >
                        <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Cari kategori..." />
                    </form>
                    <p className="text-xs font-medium text-slate-500">{meta.total} kategori terdaftar</p>
                </div>

                {loading ? (
                    <PageLoader label="Memuat kategori..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : categories.length === 0 ? (
                    <EmptyState
                        title="Belum ada kategori"
                        description="Tambahkan kategori pertama untuk mengelompokkan produk."
                        icon={Tags}
                        action={<Button size="sm" onClick={openCreate} icon={<Plus className="h-4 w-4" />}>Tambah Kategori</Button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[760px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">Kategori</th>
                                        <th className="px-4 py-3">Deskripsi</th>
                                        <th className="px-4 py-3 text-center">Produk</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Dibuat</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {categories.map((category) => {
                                        const color = colors.find((item) => item.value === category.color)?.className ?? 'bg-slate-500';

                                        return (
                                            <tr key={category.id} className="transition hover:bg-slate-50/60">
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-3">
                                                        <span className={cn('h-9 w-9 shrink-0 rounded-xl', color)} />
                                                        <div>
                                                            <p className="text-xs font-bold text-slate-800">{category.name}</p>
                                                            <p className="mt-0.5 text-[10px] text-slate-400">{category.slug}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="max-w-[280px] px-4 py-3.5">
                                                    <p className="truncate text-xs text-slate-600">{category.description ?? '-'}</p>
                                                </td>
                                                <td className="px-4 py-3.5 text-center">
                                                    <Badge>{category.products_count ?? 0} produk</Badge>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <Badge
                                                        tone={
                                                            category.is_active
                                                                ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                                : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                                                        }
                                                        dot
                                                    >
                                                        {category.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3.5 text-xs text-slate-500">{formatDate(category.created_at)}</td>
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(category)}
                                                            className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"
                                                            aria-label="Edit kategori"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteTarget(category)}
                                                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                                            aria-label="Hapus kategori"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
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
                title={editing ? 'Edit Kategori' : 'Tambah Kategori'}
                subtitle="Kategori membantu pelanggan menelusuri katalog."
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
                            Batal
                        </Button>
                        <Button onClick={save} loading={saving}>
                            {editing ? 'Simpan Perubahan' : 'Simpan Kategori'}
                        </Button>
                    </>
                }
            >
                <form onSubmit={save} className="space-y-4">
                    <Input
                        label="Nama Kategori"
                        name="name"
                        required
                        value={form.name}
                        onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                        error={errors.name}
                        placeholder="Contoh: Elektronik"
                    />
                    <Textarea
                        label="Deskripsi"
                        name="description"
                        value={form.description}
                        onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                        error={errors.description}
                        placeholder="Deskripsi singkat kategori..."
                    />
                    <div>
                        <p className="mb-2 text-sm font-semibold text-slate-700">Warna Kategori</p>
                        <div className="flex flex-wrap gap-2">
                            {colors.map((color) => (
                                <button
                                    key={color.value}
                                    type="button"
                                    onClick={() => setForm((current) => ({ ...current, color: color.value }))}
                                    className={cn(
                                        'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition',
                                        form.color === color.value
                                            ? 'border-slate-900 bg-slate-900 text-white'
                                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
                                    )}
                                >
                                    <span className={cn('h-3 w-3 rounded-full', color.className)} />
                                    {color.value}
                                </button>
                            ))}
                        </div>
                    </div>
                    <Checkbox
                        label="Kategori aktif"
                        description="Tampilkan kategori ini di katalog pelanggan."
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
                title="Hapus kategori?"
                message={`Kategori "${deleteTarget?.name ?? ''}" akan dihapus. Kategori yang masih memiliki produk tidak dapat dihapus.`}
                confirmLabel="Hapus kategori"
            />
        </div>
    );
}
