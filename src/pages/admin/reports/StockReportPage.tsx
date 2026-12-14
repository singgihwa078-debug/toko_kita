import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    AlertTriangle,
    ArrowDownToLine,
    Boxes,
    Download,
    Package,
    Search,
    Warehouse,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import StatCard from '@/components/ui/StatCard';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import ProductThumb from '@/components/ui/ProductThumb';
import api, { getErrorMessage } from '@/lib/api';
import { formatCurrency, formatNumber } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Category, Paginated, StockReport } from '@/types';

export default function StockReportPage() {
    const { notify } = useToast();
    const navigate = useNavigate();
    const [data, setData] = useState<StockReport | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [lowStock, setLowStock] = useState(false);
    const [page, setPage] = useState(1);

    useEffect(() => {
        api.get<Paginated<Category>>('/admin/categories', { params: { per_page: 100 } })
            .then((response) => setCategories(response.data.data))
            .catch(() => undefined);
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<StockReport>('/admin/reports/stock', {
                params: {
                    search: search || undefined,
                    category_id: categoryId || undefined,
                    low_stock: lowStock ? 1 : undefined,
                    page,
                    per_page: 15,
                },
            });
            setData(response.data);
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, [search, categoryId, lowStock, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const exportCsv = () => {
        if (!data) {
            return;
        }

        const header = ['SKU', 'Produk', 'Kategori', 'Stok', 'Stok Minimum', 'Harga Beli', 'Harga Jual', 'Nilai Stok', 'Status'];
        const rows = data.data.map((product) => [
            product.sku,
            product.name,
            product.category?.name ?? '',
            product.stock,
            product.min_stock,
            product.purchase_price ?? 0,
            product.selling_price,
            product.stock * Number(product.purchase_price ?? 0),
            product.stock <= 0 ? 'Habis' : product.is_low_stock ? 'Menipis' : 'Aman',
        ]);
        const csv = [header, ...rows]
            .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `laporan-stok-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        notify('Laporan stok berhasil diunduh.');
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Laporan"
                title="Laporan Stok"
                description="Ringkasan nilai inventori dan ketersediaan seluruh produk."
                actions={
                    <>
                        <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCsv} disabled={!data}>
                            Ekspor CSV
                        </Button>
                        <Button variant="outline" icon={<ArrowDownToLine className="h-4 w-4" />} onClick={() => navigate('/admin/stock/in')}>
                            Stok Masuk
                        </Button>
                    </>
                }
            />

            {loading && !data ? (
                <PageLoader label="Menghitung laporan stok..." />
            ) : error || !data ? (
                <ErrorState message={error} onRetry={load} />
            ) : (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard label="Total Unit Stok" value={formatNumber(data.summary.total_units)} hint={`${data.summary.total_products} produk`} icon={Boxes} tone="emerald" />
                        <StatCard label="Nilai Inventori (Modal)" value={formatCurrency(data.summary.inventory_cost_value)} hint="berdasarkan harga beli" icon={Warehouse} tone="sky" />
                        <StatCard label="Nilai Inventori (Jual)" value={formatCurrency(data.summary.inventory_sale_value)} hint="berdasarkan harga jual" icon={Package} tone="violet" />
                        <StatCard label="Perlu Perhatian" value={formatNumber(data.summary.low_stock_count + data.summary.out_of_stock_count)} hint={`${data.summary.low_stock_count} menipis · ${data.summary.out_of_stock_count} habis`} icon={AlertTriangle} tone="amber" />
                    </div>

                    <section className="card-surface overflow-hidden">
                        <div className="space-y-3 border-b border-slate-100 p-4">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                                <form
                                    className="relative flex-1"
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        setSearch(searchInput.trim());
                                        setPage(1);
                                    }}
                                >
                                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        value={searchInput}
                                        onChange={(event) => setSearchInput(event.target.value)}
                                        placeholder="Cari nama produk atau SKU..."
                                        className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-xs font-semibold text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none"
                                    />
                                </form>
                                <select
                                    value={categoryId}
                                    onChange={(event) => {
                                        setCategoryId(event.target.value);
                                        setPage(1);
                                    }}
                                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                                >
                                    <option value="">Semua kategori</option>
                                    {categories.map((category) => (
                                        <option key={category.id} value={category.id}>
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 shadow-sm">
                                    <input
                                        type="checkbox"
                                        checked={lowStock}
                                        onChange={(event) => {
                                            setLowStock(event.target.checked);
                                            setPage(1);
                                        }}
                                        className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                    />
                                    Hanya stok menipis
                                </label>
                                <span className="text-xs font-medium text-slate-500">{data.meta.total} produk</span>
                            </div>
                        </div>

                        {data.data.length === 0 ? (
                            <EmptyState
                                title="Tidak ada produk"
                                description="Tidak ada produk yang cocok dengan filter saat ini."
                                icon={Package}
                            />
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[980px] text-left">
                                        <thead>
                                            <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                <th className="px-5 py-3">Produk</th>
                                                <th className="px-4 py-3">Kategori</th>
                                                <th className="px-4 py-3 text-center">Stok</th>
                                                <th className="px-4 py-3 text-center">Min.</th>
                                                <th className="px-4 py-3 text-right">Harga Beli</th>
                                                <th className="px-4 py-3 text-right">Harga Jual</th>
                                                <th className="px-4 py-3 text-right">Nilai Stok</th>
                                                <th className="px-5 py-3">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {data.data.map((product) => (
                                                <tr key={product.id} className="transition hover:bg-slate-50/60">
                                                    <td className="px-5 py-3">
                                                        <div className="flex items-center gap-3">
                                                            <ProductThumb product={product} className="h-9 w-9 shrink-0 rounded-lg" iconClassName="h-4 w-4" />
                                                            <div className="min-w-0">
                                                                <Link to={`/admin/products/${product.id}/edit`} className="block truncate text-xs font-bold text-slate-800 hover:text-emerald-700">
                                                                    {product.name}
                                                                </Link>
                                                                <p className="text-[10px] text-slate-400">{product.sku}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-xs text-slate-500">{product.category?.name ?? '-'}</td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className={product.stock <= 0 ? 'text-xs font-bold text-rose-600' : product.is_low_stock ? 'text-xs font-bold text-amber-600' : 'text-xs font-bold text-slate-700'}>
                                                            {formatNumber(product.stock)} {product.unit}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center text-xs text-slate-500">{product.min_stock}</td>
                                                    <td className="px-4 py-3 text-right text-xs text-slate-500">{formatCurrency(product.purchase_price)}</td>
                                                    <td className="px-4 py-3 text-right text-xs text-slate-500">{formatCurrency(product.selling_price)}</td>
                                                    <td className="px-4 py-3 text-right text-xs font-bold text-slate-800">
                                                        {formatCurrency(product.stock * Number(product.purchase_price ?? 0))}
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        {product.stock <= 0 ? (
                                                            <Badge tone="bg-rose-50 text-rose-700 ring-rose-600/20" dot>Habis</Badge>
                                                        ) : product.is_low_stock ? (
                                                            <Badge tone="bg-amber-50 text-amber-700 ring-amber-600/20" dot>Menipis</Badge>
                                                        ) : (
                                                            <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-600/20" dot>Aman</Badge>
                                                        )}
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
                    </section>
                </>
            )}
        </div>
    );
}
