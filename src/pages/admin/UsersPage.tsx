import { useCallback, useEffect, useState } from 'react';
import {
    BadgeCheck,
    KeyRound,
    Pencil,
    Plus,
    ShieldCheck,
    Trash2,
    UserCog,
    UserRound,
    Users,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { formatDateTime, initials, roleLabels } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Paginated, User } from '@/types';

interface UserForm {
    name: string;
    email: string;
    password: string;
    role: 'admin' | 'kasir' | 'customer';
    phone: string;
    address: string;
    is_active: boolean;
}

const emptyForm: UserForm = {
    name: '',
    email: '',
    password: '',
    role: 'customer',
    phone: '',
    address: '',
    is_active: true,
};

export default function UsersPage() {
    const { user: currentUser } = useAuth();
    const { notify } = useToast();
    const [users, setUsers] = useState<User[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [role, setRole] = useState('');
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<User | null>(null);
    const [form, setForm] = useState<UserForm>(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [togglingId, setTogglingId] = useState<number | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<User>>('/admin/users', {
                params: {
                    search: search || undefined,
                    role: role || undefined,
                    status: status || undefined,
                    page,
                    per_page: 15,
                },
            });
            setUsers(response.data.data);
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
    }, [search, role, status, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setErrors({});
        setModalOpen(true);
    };

    const openEdit = (user: User) => {
        setEditing(user);
        setForm({
            name: user.name,
            email: user.email,
            password: '',
            role: user.role,
            phone: user.phone ?? '',
            address: user.address ?? '',
            is_active: user.is_active,
        });
        setErrors({});
        setModalOpen(true);
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setErrors({});

        try {
            const payload = {
                name: form.name,
                email: form.email,
                password: form.password || undefined,
                role: form.role,
                phone: form.phone || null,
                address: form.address || null,
                is_active: form.is_active,
            };

            if (editing) {
                await api.put(`/admin/users/${editing.id}`, payload);
                notify('Pengguna berhasil diperbarui.');
            } else {
                await api.post('/admin/users', payload);
                notify('Pengguna berhasil ditambahkan.');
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

    const toggleUser = async (user: User) => {
        setTogglingId(user.id);

        try {
            const response = await api.patch<{ message: string }>(`/admin/users/${user.id}/toggle`);
            notify(response.data.message);
            await load();
        } catch (toggleError) {
            notify(getErrorMessage(toggleError), 'error');
        } finally {
            setTogglingId(null);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);

        try {
            const response = await api.delete<{ message: string }>(`/admin/users/${deleteTarget.id}`);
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
                eyebrow="Sistem"
                title="Manajemen Pengguna"
                description="Kelola akun administrator dan pelanggan yang dapat mengakses NexaStore."
                actions={
                    <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                        Tambah Pengguna
                    </Button>
                }
            />

            <div className="card-surface overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
                    <form
                        className="flex-1"
                        onSubmit={(event) => {
                            event.preventDefault();
                            setSearch(searchInput.trim());
                            setPage(1);
                        }}
                    >
                        <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Cari nama atau email pengguna..." />
                    </form>
                    <select
                        value={role}
                        onChange={(event) => {
                            setRole(event.target.value);
                            setPage(1);
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                    >
                        <option value="">Semua role</option>
                        <option value="admin">Administrator</option>
                        <option value="kasir">Kasir</option>
                        <option value="customer">Pelanggan</option>
                    </select>
                    <select
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                    >
                        <option value="">Semua status</option>
                        <option value="active">Aktif</option>
                        <option value="inactive">Nonaktif</option>
                    </select>
                    <span className="text-xs font-medium text-slate-500">{meta.total} pengguna</span>
                </div>

                {loading ? (
                    <PageLoader label="Memuat pengguna..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : users.length === 0 ? (
                    <EmptyState
                        title="Tidak ada pengguna"
                        description="Tidak ada pengguna yang cocok dengan pencarian atau filter."
                        icon={Users}
                        action={<Button size="sm" onClick={openCreate} icon={<Plus className="h-4 w-4" />}>Tambah Pengguna</Button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[920px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">Pengguna</th>
                                        <th className="px-4 py-3">Role</th>
                                        <th className="px-4 py-3">Kontak</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Login Terakhir</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {users.map((user) => (
                                        <tr key={user.id} className="transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <span className={user.role === 'admin' ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-[11px] font-bold text-white' : user.role === 'kasir' ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[11px] font-bold text-amber-700' : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[11px] font-bold text-emerald-700'}>
                                                        {initials(user.name)}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                                            <span className="truncate">{user.name}</span>
                                                            {currentUser?.id === user.id && (
                                                                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500">Anda</span>
                                                            )}
                                                        </p>
                                                        <p className="truncate text-[10px] text-slate-400">{user.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <Badge
                                                    tone={user.role === 'admin' ? 'bg-navy-50 text-navy-800 ring-navy-600/20' : user.role === 'kasir' ? 'bg-amber-50 text-amber-700 ring-amber-600/20' : 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'}
                                                    dot
                                                >
                                                    {user.role === 'admin' ? <ShieldCheck className="h-3 w-3" /> : <UserRound className="h-3 w-3" />}
                                                    {roleLabels[user.role]}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-500">{user.phone ?? '-'}</td>
                                            <td className="px-4 py-3.5">
                                                <StatusBadge status={user.is_active ? 'active' : 'inactive'} label={user.is_active ? 'Aktif' : 'Nonaktif'} />
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-500">
                                                {user.last_login_at ? formatDateTime(user.last_login_at) : 'Belum pernah'}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(user)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                                        aria-label="Edit pengguna"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleUser(user)}
                                                        disabled={currentUser?.id === user.id || togglingId === user.id}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-30"
                                                        aria-label={user.is_active ? 'Nonaktifkan pengguna' : 'Aktifkan pengguna'}
                                                    >
                                                        <BadgeCheck className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(user)}
                                                        disabled={currentUser?.id === user.id}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                                                        aria-label="Hapus pengguna"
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
                title={editing ? 'Edit Pengguna' : 'Tambah Pengguna'}
                subtitle={editing ? 'Perbarui informasi akun pengguna.' : 'Akun baru dapat langsung digunakan untuk masuk.'}
                size="lg"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
                            Batal
                        </Button>
                        <Button onClick={submit} loading={saving} icon={<UserCog className="h-4 w-4" />}>
                            {editing ? 'Simpan Perubahan' : 'Tambah Pengguna'}
                        </Button>
                    </>
                }
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Nama Lengkap"
                            name="name"
                            required
                            value={form.name}
                            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                            error={errors.name}
                            placeholder="Nama pengguna"
                        />
                        <Input
                            label="Email"
                            name="email"
                            type="email"
                            required
                            value={form.email}
                            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                            error={errors.email}
                            placeholder="nama@email.com"
                        />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label={editing ? 'Password Baru' : 'Password'}
                            name="password"
                            type="password"
                            required={!editing}
                            value={form.password}
                            onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                            error={errors.password}
                            hint={editing ? 'Kosongkan jika tidak ingin mengubah password.' : 'Minimal 8 karakter.'}
                            icon={<KeyRound className="h-4 w-4" />}
                        />
                        <Select
                            label="Role"
                            name="role"
                            required
                            value={form.role}
                            onChange={(event) => setForm((current) => ({ ...current, role: event.target.value as UserForm['role'] }))}
                            error={errors.role}
                            options={[
                                { value: 'admin', label: 'Administrator' },
                                { value: 'kasir', label: 'Kasir' },
                                { value: 'customer', label: 'Pelanggan' },
                            ]}
                        />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Nomor Telepon"
                            name="phone"
                            value={form.phone}
                            onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                            error={errors.phone}
                            placeholder="08xxxxxxxxxx"
                        />
                        <div className="flex items-end">
                            <Checkbox
                                label="Akun aktif"
                                description="Pengguna dapat masuk ke aplikasi."
                                name="is_active"
                                checked={form.is_active}
                                onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))}
                                className="w-full"
                            />
                        </div>
                    </div>
                    <Textarea
                        label="Alamat"
                        name="address"
                        value={form.address}
                        onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
                        error={errors.address}
                        placeholder="Alamat lengkap (opsional)..."
                    />
                </form>
            </Modal>

            <ConfirmDialog
                open={deleteTarget !== null}
                onClose={() => setDeleteTarget(null)}
                title="Hapus Pengguna"
                message={`Yakin ingin menghapus akun ${deleteTarget?.name ?? ''}? Jika pengguna memiliki riwayat transaksi, akun akan dinonaktifkan alih-alih dihapus.`}
                confirmLabel="Ya, hapus"
                loading={deleting}
                onConfirm={confirmDelete}
            />
        </div>
    );
}
