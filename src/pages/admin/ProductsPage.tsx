import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    AlertTriangle,
    Eye,
    Filter,
    Package,
    PackagePlus,
    Pencil,
    Power,
    Trash2,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import ProductThumb from '@/components/ui/ProductThumb';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import api, { getErrorMessage } from '@/lib/api';
import { formatCurrency, formatDate, formatNumber, statusLabel } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Category, Paginated, Product } from '@/types';

export default function ProductsPage() {
    const navigate = useNavigate();
    const { notify } = useToast();
    const [searchParams, setSearchParams] = useSearchParams();
    const [products, setProducts] = useState<Product[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '');
    const [detail, setDetail] = useState<Product | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [togglingId, setTogglingId] = useState<number | null>(null);

    const search = searchParams.get('search') ?? '';
    const categoryId = searchParams.get('category_id') ?? '';
    const status = searchParams.get('status') ?? '';
    const lowStock = searchParams.get('low_stock') === '1';
    const page = Number(searchParams.get('page') ?? 1);

    useEffect(() => {
        setSearchInput(search);
    }, [search]);

    useEffect(() => {
        api.get<Paginated<Category>>('/admin/categories', { params: { per_page: 100 } })
            .then((response) => setCategories(response.data.data))
            .catch(() => setCategories([]));
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Product>>('/admin/products', {
                params: {
                    search: search || undefined,
                    category_id: categoryId || undefined,
                    status: status || undefined,
                    low_stock: lowStock ? 1 : undefined,
                    page,
                    per_page: 10,
                },
            });
            setProducts(response.data.data);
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
    }, [search, categoryId, status, lowStock, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const updateParam = (key: string, value: string) => {
        const next = new URLSearchParams(searchParams);

        if (value) {
            next.set(key, value);
        } else {
            next.delete(key);
        }

        next.delete('page');
        setSearchParams(next);
    };

    const submitSearch = (event: React.FormEvent) => {
        event.preventDefault();
        updateParam('search', searchInput.trim());
    };

    const handleToggle = async (product: Product) => {
        setTogglingId(product.id);

        try {
            const response = await api.patch<{ message: string; data: Product }>(`/admin/products/${product.id}/toggle`);
            notify(response.data.message);
            setProducts((current) =>
                current.map((item) => (item.id === product.id ? response.data.data : item)),
            );
        } catch (toggleError) {
            notify(getErrorMessage(toggleError), 'error');
        } finally {
            setTogglingId(null);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);

        try {
            const response = await api.delete<{ message: string }>(`/admin/products/${deleteTarget.id}`);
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
                title="Produk"
                description="Kelola seluruh produk, harga, dan ketersediaan stok toko."
                actions={
                    <Button
                        icon={<PackagePlus className="h-4 w-4" />}
                        onClick={() => navigate('/admin/products/create')}
                    >
                        Tambah Produk
                    </Button>
                }
            />

            <div className="card-surface overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
                    <form onSubmit={submitSearch} className="flex-1">
                        <SearchInput
                            value={searchInput}
                            onChange={setSearchInput}
                            placeholder="Cari nama produk atau SKU..."
                        />
                    </form>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 shadow-sm">
                            <Filter className="h-3.5 w-3.5 text-slate-400" />
                            <select
                                value={categoryId}
                                onChange={(event) => updateParam('category_id', event.target.value)}
                                className="h-9 bg-transparent text-xs font-semibold text-slate-600 focus:outline-none"
                            >
                                <option value="">Semua kategori</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <select
                            value={status}
                            onChange={(event) => updateParam('status', event.target.value)}
                            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                        >
                            <option value="">Semua status</option>
                            <option value="active">Aktif</option>
                            <option value="inactive">Nonaktif</option>
                        </select>
                        <button
                            type="button"
                            onClick={() => updateParam('low_stock', lowStock ? '' : '1')}
                            className={
                                lowStock
                                    ? 'flex h-9 items-center gap-1.5 rounded-xl bg-amber-100 px-3 text-xs font-bold text-amber-700 ring-1 ring-inset ring-amber-300/50'
                                    : 'flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50'
                            }
                        >
                            <AlertTriangle className="h-3.5 w-3.5" /> Stok rendah
                        </button>
                    </div>
                </div>

                {loading ? (
                    <PageLoader label="Memuat produk..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : products.length === 0 ? (
                    <EmptyState
                        title="Produk tidak ditemukan"
                        description="Coba ubah kata kunci atau filter, atau tambahkan produk baru."
                        icon={Package}
                        action={
                            <Button size="sm" onClick={() => navigate('/admin/products/create')} icon={<PackagePlus className="h-4 w-4" />}>
                                Tambah Produk
                            </Button>
                        }
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">Produk</th>
                                        <th className="px-4 py-3">Kategori</th>
                                        <th className="px-4 py-3 text-right">Harga Beli</th>
                                        <th className="px-4 py-3 text-right">Harga Jual</th>
                                        <th className="px-4 py-3 text-center">Stok</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {products.map((product) => (
                                        <tr key={product.id} className="group transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <ProductThumb
                                                        product={product}
                                                        className="h-11 w-11 shrink-0 rounded-xl"
                                                        iconClassName="h-5 w-5"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="max-w-[240px] truncate text-xs font-bold text-slate-800">
                                                            {product.name}
                                                        </p>
                                                        <p className="mt-0.5 text-[10px] font-medium text-slate-400">
                                                            {product.sku} · {product.unit}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <span className="text-xs text-slate-600">{product.category?.name ?? '-'}</span>
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-xs text-slate-600">
                                                {formatCurrency(product.purchase_price)}
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-xs font-bold text-slate-800">
                                                {formatCurrency(product.selling_price)}
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <span
                                                    className={
                                                        product.stock <= 0
                                                            ? 'inline-flex min-w-14 items-center justify-center rounded-lg bg-rose-50 px-2 py-1 text-xs font-bold text-rose-700'
                                                            : product.is_low_stock
                                                              ? 'inline-flex min-w-14 items-center justify-center rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700'
                                                              : 'inline-flex min-w-14 items-center justify-center rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700'
                                                    }
                                                >
                                                    {formatNumber(product.stock)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <StatusBadge
                                                    status={product.is_active ? 'active' : 'inactive'}
                                                    label={statusLabel(product.is_active ? 'active' : 'inactive')}
                                                />
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDetail(product)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                                        aria-label="Lihat detail"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    <Link
                                                        to={`/admin/products/${product.id}/edit`}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"
                                                        aria-label="Edit produk"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggle(product)}
                                                        disabled={togglingId === product.id}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
                                                        aria-label={product.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                    >
                                                        <Power className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(product)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                                        aria-label="Hapus produk"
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
                            onPageChange={(nextPage) => {
                                const next = new URLSearchParams(searchParams);
                                next.set('page', String(nextPage));
                                setSearchParams(next);
                            }}
                        />
                    </>
                )}
            </div>

            <Modal
                open={detail !== null}
                onClose={() => setDetail(null)}
                title="Detail Produk"
                subtitle={detail?.sku}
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
                                    navigate(`/admin/products/${detail.id}/edit`);
                                }}
                                icon={<Pencil className="h-4 w-4" />}
                            >
                                Edit Produk
                            </Button>
                        </>
                    )
                }
            >
                {detail && (
                    <div className="space-y-5">
                        <div className="flex items-start gap-4">
                            <ProductThumb product={detail} className="h-24 w-24 shrink-0 rounded-2xl" iconClassName="h-10 w-10" />
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold text-slate-900">{detail.name}</h3>
                                <p className="mt-1 text-xs text-slate-500">{detail.category?.name ?? '-'}</p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    <Badge tone={detail.is_active ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-slate-100 text-slate-600 ring-slate-500/20'}>
                                        {detail.is_active ? 'Aktif' : 'Nonaktif'}
                                    </Badge>
                                    {detail.is_low_stock && (
                                        <Badge tone="bg-amber-50 text-amber-700 ring-amber-600/20">Stok rendah</Badge>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            {[
                                ['Harga Beli', formatCurrency(detail.purchase_price)],
                                ['Harga Jual', formatCurrency(detail.selling_price)],
                                ['Stok Saat Ini', `${formatNumber(detail.stock)} ${detail.unit}`],
                                ['Stok Minimum', `${formatNumber(detail.min_stock)} ${detail.unit}`],
                                ['Supplier', detail.supplier?.name ?? '-'],
                                ['Ditambahkan', formatDate(detail.created_at)],
                            ].map(([label, value]) => (
                                <div key={label} className="rounded-xl bg-slate-50 px-4 py-3">
                                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
                                    <p className="mt-1 text-sm font-semibold text-slate-800">{value}</p>
                                </div>
                            ))}
                        </div>

                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Deskripsi</p>
                            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                                {detail.description ?? 'Belum ada deskripsi produk.'}
                            </p>
                        </div>
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={deleteTarget !== null}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Hapus produk?"
                message={`Produk "${deleteTarget?.name ?? ''}" akan dihapus. Jika produk sudah memiliki riwayat transaksi atau pergerakan stok, produk akan dinonaktifkan agar riwayat tetap aman.`}
                confirmLabel="Hapus produk"
            />
        </div>
    );
}
