import { useCallback, useEffect, useState } from 'react';
import { Eye, Mail, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Input, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { formatCurrency, formatDate, formatDateTime, initials, statusLabel } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Customer, Paginated } from '@/types';

interface CustomerDetail {
    data: Customer;
    recent_orders: {
        id: number;
        order_number: string;
        total: number;
        status: string;
        payment_status: string;
        placed_at: string | null;
    }[];
    recent_sales: {
        id: number;
        invoice_number: string;
        total: number;
        status: string;
        sale_date: string | null;
    }[];
}

const emptyForm = {
    name: '',
    email: '',
    phone: '',
    address: '',
    notes: '',
};

export default function CustomersPage() {
    const { notify } = useToast();
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Customer | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);
    const [detail, setDetail] = useState<CustomerDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Customer>>('/admin/customers', {
                params: { search: search || undefined, page, per_page: 15 },
            });
            setCustomers(response.data.data);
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

    const openEdit = (customer: Customer) => {
        setEditing(customer);
        setForm({
            name: customer.name,
            email: customer.email ?? '',
            phone: customer.phone ?? '',
            address: customer.address ?? '',
            notes: customer.notes ?? '',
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
                await api.put(`/admin/customers/${editing.id}`, form);
                notify('Pelanggan berhasil diperbarui.');
            } else {
                await api.post('/admin/customers', form);
                notify('Pelanggan berhasil ditambahkan.');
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

    const openDetail = async (customer: Customer) => {
        setDetail({ data: customer, recent_orders: [], recent_sales: [] });
        setDetailLoading(true);

        try {
            const response = await api.get<CustomerDetail>(`/admin/customers/${customer.id}`);
            setDetail(response.data);
        } catch (detailError) {
            notify(getErrorMessage(detailError), 'error');
        } finally {
            setDetailLoading(false);
        }
    };

    const remove = async () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);

        try {
            const response = await api.delete<{ message: string }>(`/admin/customers/${deleteTarget.id}`);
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
                eyebrow="Transaksi"
                title="Pelanggan"
                description="Data pelanggan toko dan online, lengkap dengan riwayat transaksi."
                actions={
                    <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                        Tambah Pelanggan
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
                        <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Cari nama, telepon, atau email..." />
                    </form>
                    <p className="text-xs font-medium text-slate-500">{meta.total} pelanggan</p>
                </div>

                {loading ? (
                    <PageLoader label="Memuat pelanggan..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : customers.length === 0 ? (
                    <EmptyState
                        title="Belum ada pelanggan"
                        description="Tambahkan pelanggan walk-in atau pelanggan akan otomatis tercatat dari pesanan online."
                        icon={Users}
                        action={<Button size="sm" onClick={openCreate} icon={<Plus className="h-4 w-4" />}>Tambah Pelanggan</Button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">Pelanggan</th>
                                        <th className="px-4 py-3">Kontak</th>
                                        <th className="px-4 py-3">Alamat</th>
                                        <th className="px-4 py-3 text-center">Pesanan</th>
                                        <th className="px-4 py-3 text-center">Penjualan</th>
                                        <th className="px-4 py-3">Terdaftar</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {customers.map((customer) => (
                                        <tr key={customer.id} className="transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-xs font-bold text-emerald-700">
                                                        {initials(customer.name)}
                                                    </span>
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-800">{customer.name}</p>
                                                        <p className="mt-0.5 text-[10px] text-slate-400">
                                                            {customer.user_id ? 'Akun online' : 'Pelanggan toko'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="space-y-1 text-[11px] text-slate-500">
                                                    {customer.phone && (
                                                        <p className="flex items-center gap-1.5">
                                                            <Phone className="h-3 w-3" /> {customer.phone}
                                                        </p>
                                                    )}
                                                    {customer.email && (
                                                        <p className="flex items-center gap-1.5">
                                                            <Mail className="h-3 w-3" /> {customer.email}
                                                        </p>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="max-w-[260px] px-4 py-3.5">
                                                <p className="truncate text-xs text-slate-600">{customer.address ?? '-'}</p>
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <Badge>{customer.orders_count ?? 0}</Badge>
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <Badge>{customer.sales_count ?? 0}</Badge>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-500">{formatDate(customer.created_at)}</td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => openDetail(customer)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                                        aria-label="Detail pelanggan"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(customer)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"
                                                        aria-label="Edit pelanggan"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(customer)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                                        aria-label="Hapus pelanggan"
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
                title={editing ? 'Edit Pelanggan' : 'Tambah Pelanggan'}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
                            Batal
                        </Button>
                        <Button onClick={save} loading={saving}>
                            {editing ? 'Simpan Perubahan' : 'Simpan Pelanggan'}
                        </Button>
                    </>
                }
            >
                <form onSubmit={save} className="space-y-4">
                    <Input
                        label="Nama Lengkap"
                        name="name"
                        required
                        value={form.name}
                        onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                        error={errors.name}
                        placeholder="Nama pelanggan"
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Telepon"
                            name="phone"
                            value={form.phone}
                            onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                            error={errors.phone}
                            placeholder="0812-3456-7890"
                        />
                        <Input
                            label="Email"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                            error={errors.email}
                            placeholder="pelanggan@email.com"
                        />
                    </div>
                    <Textarea
                        label="Alamat"
                        name="address"
                        value={form.address}
                        onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
                        error={errors.address}
                        placeholder="Alamat lengkap..."
                    />
                    <Textarea
                        label="Catatan"
                        name="notes"
                        value={form.notes}
                        onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                        error={errors.notes}
                        placeholder="Catatan internal tentang pelanggan..."
                    />
                </form>
            </Modal>

            <Modal
                open={detail !== null}
                onClose={() => setDetail(null)}
                title="Detail Pelanggan"
                subtitle={detail?.data.name}
                size="lg"
                footer={
                    detail && (
                        <>
                            <Button variant="secondary" onClick={() => setDetail(null)}>
                                Tutup
                            </Button>
                            <Button
                                onClick={() => {
                                    setDetail(null);
                                    openEdit(detail.data);
                                }}
                                icon={<Pencil className="h-4 w-4" />}
                            >
                                Edit Pelanggan
                            </Button>
                        </>
                    )
                }
            >
                {detail && (
                    <div className="space-y-5">
                        <div className="flex items-center gap-4">
                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-base font-bold text-emerald-700">
                                {initials(detail.data.name)}
                            </span>
                            <div>
                                <h3 className="text-base font-bold text-slate-900">{detail.data.name}</h3>
                                <p className="mt-0.5 text-xs text-slate-500">{detail.data.email ?? 'Tanpa email'}</p>
                                <p className="text-xs text-slate-500">{detail.data.phone ?? 'Tanpa telepon'}</p>
                            </div>
                        </div>

                        {detail.data.address && (
                            <div className="rounded-xl bg-slate-50 px-4 py-3">
                                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Alamat</p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">{detail.data.address}</p>
                            </div>
                        )}

                        {detailLoading ? (
                            <PageLoader label="Memuat riwayat..." />
                        ) : (
                            <div className="grid gap-4 lg:grid-cols-2">
                                <div>
                                    <h4 className="mb-2 text-xs font-bold text-slate-800">Pesanan Terbaru</h4>
                                    <div className="overflow-hidden rounded-xl border border-slate-200">
                                        {detail.recent_orders.length === 0 ? (
                                            <p className="px-4 py-6 text-center text-[11px] text-slate-400">Belum ada pesanan.</p>
                                        ) : (
                                            <div className="divide-y divide-slate-50">
                                                {detail.recent_orders.map((order) => (
                                                    <div key={order.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                                                        <div>
                                                            <p className="text-[11px] font-bold text-slate-700">{order.order_number}</p>
                                                            <p className="text-[10px] text-slate-400">{formatDateTime(order.placed_at)}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-[11px] font-bold text-slate-800">{formatCurrency(order.total)}</p>
                                                            <StatusBadge status={order.status} label={statusLabel(order.status)} />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <h4 className="mb-2 text-xs font-bold text-slate-800">Penjualan Terbaru</h4>
                                    <div className="overflow-hidden rounded-xl border border-slate-200">
                                        {detail.recent_sales.length === 0 ? (
                                            <p className="px-4 py-6 text-center text-[11px] text-slate-400">Belum ada penjualan.</p>
                                        ) : (
                                            <div className="divide-y divide-slate-50">
                                                {detail.recent_sales.map((sale) => (
                                                    <div key={sale.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                                                        <div>
                                                            <p className="text-[11px] font-bold text-slate-700">{sale.invoice_number}</p>
                                                            <p className="text-[10px] text-slate-400">{formatDateTime(sale.sale_date)}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-[11px] font-bold text-slate-800">{formatCurrency(sale.total)}</p>
                                                            <StatusBadge status={sale.status} label={statusLabel(sale.status)} />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {detail.data.notes && (
                            <div className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
                                <span className="font-bold">Catatan: </span>
                                {detail.data.notes}
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={deleteTarget !== null}
                onClose={() => setDeleteTarget(null)}
                onConfirm={remove}
                loading={deleting}
                title="Hapus pelanggan?"
                message={`Pelanggan "${deleteTarget?.name ?? ''}" akan dihapus. Pelanggan yang memiliki riwayat transaksi tidak dapat dihapus.`}
                confirmLabel="Hapus pelanggan"
            />
        </div>
    );
}
