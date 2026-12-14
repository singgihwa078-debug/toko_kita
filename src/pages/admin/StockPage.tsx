import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
    AlertTriangle,
    ArrowDownToLine,
    ArrowUpFromLine,
    Boxes,
    CircleDollarSign,
    Package,
    SlidersHorizontal,
    Warehouse,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import StatCard from '@/components/ui/StatCard';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import ProductThumb from '@/components/ui/ProductThumb';
import Modal from '@/components/ui/Modal';
import { Input, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage } from '@/lib/api';
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Category, Paginated, Product, StockMovement, StockOverview } from '@/types';

export default function StockPage() {
    const { notify } = useToast();
    const [searchParams] = useSearchParams();
    const [data, setData] = useState<StockOverview | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [movements, setMovements] = useState<StockMovement[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [lowStock, setLowStock] = useState(searchParams.get('low_stock') === '1');
    const [page, setPage] = useState(1);
    const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
    const [newStock, setNewStock] = useState('0');
    const [notes, setNotes] = useState('');
    const [adjusting, setAdjusting] = useState(false);

    useEffect(() => {
        api.get<Paginated<Category>>('/admin/categories', { params: { per_page: 100 } })
            .then((response) => setCategories(response.data.data))
            .catch(() => undefined);
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const [stockResponse, movementResponse] = await Promise.all([
                api.get<StockOverview>('/admin/stock', {
                    params: {
                        search: search || undefined,
                        category_id: categoryId || undefined,
                        low_stock: lowStock ? 1 : undefined,
                        page,
                        per_page: 15,
                    },
                }),
                api.get<Paginated<StockMovement>>('/admin/stock/movements', { params: { per_page: 6 } }),
            ]);
            setData(stockResponse.data);
            setMovements(movementResponse.data.data);
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, [search, categoryId, lowStock, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const openAdjust = (product: Product) => {
        setAdjustTarget(product);
        setNewStock(String(product.stock));
        setNotes('');
    };

    const submitAdjust = async () => {
        if (!adjustTarget) {
            return;
        }

        setAdjusting(true);

        try {
            const response = await api.post<{ message: string }>('/admin/stock/adjust', {
                product_id: adjustTarget.id,
                new_stock: Number(newStock),
                notes: notes || null,
            });
            notify(response.data.message);
            setAdjustTarget(null);
            await load();
        } catch (adjustError) {
            notify(getErrorMessage(adjustError), 'error');
        } finally {
            setAdjusting(false);
        }
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Inventori"
                title="Manajemen Stok"
                description="Pantau ketersediaan produk dan lakukan penyesuaian stok dengan aman."
                actions={
                    <>
                        <Button
                            variant="secondary"
                            icon={<ArrowDownToLine className="h-4 w-4" />}
                            onClick={() => (window.location.href = '/admin/stock/in')}
                        >
                            Stok Masuk
                        </Button>
                        <Button
                            icon={<ArrowUpFromLine className="h-4 w-4" />}
                            onClick={() => (window.location.href = '/admin/stock/out')}
                        >
                            Stok Keluar
                        </Button>
                    </>
                }
            />

            {data && (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard label="Total Produk" value={formatNumber(data.summary.total_products)} icon={Package} tone="sky" />
                    <StatCard label="Total Unit" value={formatNumber(data.summary.total_units)} icon={Warehouse} tone="emerald" />
                    <StatCard
                        label="Nilai Inventori"
                        value={formatCurrency(data.summary.inventory_value)}
                        hint="Berdasarkan harga beli"
                        icon={CircleDollarSign}
                        tone="violet"
                    />
                    <StatCard
                        label="Stok Menipis"
                        value={formatNumber(data.summary.low_stock_count)}
                        hint={`${data.summary.out_of_stock_count} produk habis`}
                        icon={AlertTriangle}
                        tone={data.summary.low_stock_count > 0 ? 'rose' : 'slate'}
                    />
                </div>
            )}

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
                        <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Cari produk atau SKU..." />
                    </form>
                    <select
                        value={categoryId}
                        onChange={(event) => {
                            setCategoryId(event.target.value);
                            setPage(1);
                        }}
                        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                    >
                        <option value="">Semua kategori</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={() => {
                            setLowStock((current) => !current);
                            setPage(1);
                        }}
                        className={
                            lowStock
                                ? 'flex h-9 items-center gap-1.5 rounded-xl bg-amber-100 px-3 text-xs font-bold text-amber-700 ring-1 ring-inset ring-amber-300/50'
                                : 'flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50'
                        }
                    >
                        <AlertTriangle className="h-3.5 w-3.5" /> Stok rendah
                    </button>
                </div>

                {loading ? (
                    <PageLoader label="Memuat data stok..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : !data || data.data.length === 0 ? (
                    <EmptyState title="Tidak ada produk" description="Tidak ada produk yang cocok dengan filter saat ini." icon={Boxes} />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">Produk</th>
                                        <th className="px-4 py-3">Kategori</th>
                                        <th className="px-4 py-3 text-center">Stok</th>
                                        <th className="px-4 py-3 text-center">Minimum</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Nilai Stok</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {data.data.map((product) => (
                                        <tr key={product.id} className="transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <ProductThumb product={product} className="h-10 w-10 shrink-0 rounded-xl" iconClassName="h-4 w-4" />
                                                    <div>
                                                        <p className="max-w-[220px] truncate text-xs font-bold text-slate-800">{product.name}</p>
                                                        <p className="mt-0.5 text-[10px] text-slate-400">{product.sku}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600">{product.category?.name ?? '-'}</td>
                                            <td className="px-4 py-3.5 text-center">
                                                <span
                                                    className={
                                                        product.stock <= 0
                                                            ? 'inline-flex min-w-14 justify-center rounded-lg bg-rose-50 px-2 py-1 text-xs font-bold text-rose-700'
                                                            : product.is_low_stock
                                                              ? 'inline-flex min-w-14 justify-center rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700'
                                                              : 'inline-flex min-w-14 justify-center rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700'
                                                    }
                                                >
                                                    {formatNumber(product.stock)} {product.unit}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-center text-xs text-slate-500">{product.min_stock}</td>
                                            <td className="px-4 py-3.5">
                                                <Badge
                                                    tone={
                                                        product.stock <= 0
                                                            ? 'bg-rose-50 text-rose-700 ring-rose-600/20'
                                                            : product.is_low_stock
                                                              ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
                                                              : 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                    }
                                                    dot
                                                >
                                                    {product.stock <= 0 ? 'Habis' : product.is_low_stock ? 'Menipis' : 'Aman'}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-xs font-semibold text-slate-700">
                                                {formatCurrency(product.stock * (product.purchase_price ?? 0))}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Link
                                                        to={`/admin/stock/in?product_id=${product.id}`}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"
                                                        aria-label="Stok masuk"
                                                    >
                                                        <ArrowDownToLine className="h-4 w-4" />
                                                    </Link>
                                                    <Link
                                                        to={`/admin/stock/out?product_id=${product.id}`}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                                        aria-label="Stok keluar"
                                                    >
                                                        <ArrowUpFromLine className="h-4 w-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => openAdjust(product)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-700"
                                                        aria-label="Sesuaikan stok"
                                                    >
                                                        <SlidersHorizontal className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            currentPage={data.meta.current_page}
                            lastPage={data.meta.last_page}
                            total={data.meta.total}
                            from={data.meta.from}
                            to={data.meta.to}
                            onPageChange={setPage}
                        />
                    </>
                )}
            </div>

            <section className="card-surface overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div>
                        <h2 className="text-sm font-bold text-slate-900">Pergerakan Stok Terbaru</h2>
                        <p className="mt-0.5 text-xs text-slate-500">Aktivitas stok masuk, keluar, dan penyesuaian.</p>
                    </div>
                    <Link to="/admin/stock/in" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
                        Lihat riwayat
                    </Link>
                </div>
                {movements.length === 0 ? (
                    <EmptyState title="Belum ada pergerakan stok" icon={Boxes} />
                ) : (
                    <div className="divide-y divide-slate-50">
                        {movements.map((movement) => (
                            <div key={movement.id} className="flex items-center gap-3 px-5 py-3">
                                <span
                                    className={
                                        movement.type === 'in'
                                            ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600'
                                            : movement.type === 'out'
                                              ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600'
                                              : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600'
                                    }
                                >
                                    {movement.type === 'in' ? (
                                        <ArrowDownToLine className="h-4 w-4" />
                                    ) : movement.type === 'out' ? (
                                        <ArrowUpFromLine className="h-4 w-4" />
                                    ) : (
                                        <SlidersHorizontal className="h-4 w-4" />
                                    )}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold text-slate-800">
                                        {movement.product?.name ?? 'Produk'}
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-slate-500">
                                        {movement.type === 'in' ? '+' : movement.type === 'out' ? '-' : '→'} {movement.quantity} · stok {movement.stock_before} → {movement.stock_after}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <Badge
                                        tone={
                                            movement.type === 'in'
                                                ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                : movement.type === 'out'
                                                  ? 'bg-rose-50 text-rose-700 ring-rose-600/20'
                                                  : 'bg-sky-50 text-sky-700 ring-sky-600/20'
                                        }
                                    >
                                        {movement.type === 'in' ? 'Masuk' : movement.type === 'out' ? 'Keluar' : 'Sesuaikan'}
                                    </Badge>
                                    <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(movement.created_at)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <Modal
                open={adjustTarget !== null}
                onClose={() => setAdjustTarget(null)}
                title="Sesuaikan Stok"
                subtitle={adjustTarget?.name}
                size="sm"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setAdjustTarget(null)} disabled={adjusting}>
                            Batal
                        </Button>
                        <Button onClick={submitAdjust} loading={adjusting}>
                            Simpan Penyesuaian
                        </Button>
                    </>
                }
            >
                {adjustTarget && (
                    <div className="space-y-4">
                        <div className="rounded-xl bg-slate-50 px-4 py-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Stok Saat Ini</p>
                            <p className="mt-1 text-2xl font-extrabold text-slate-900">
                                {adjustTarget.stock} <span className="text-sm font-semibold text-slate-500">{adjustTarget.unit}</span>
                            </p>
                        </div>
                        <Input
                            label="Stok Baru"
                            name="new_stock"
                            type="number"
                            min={0}
                            required
                            value={newStock}
                            onChange={(event) => setNewStock(event.target.value)}
                            hint="Masukkan jumlah stok akhir setelah penyesuaian."
                        />
                        <Textarea
                            label="Catatan"
                            name="notes"
                            value={notes}
                            onChange={(event) => setNotes(event.target.value)}
                            placeholder="Contoh: Hasil stock opname mingguan..."
                        />
                    </div>
                )}
            </Modal>
        </div>
    );
}
