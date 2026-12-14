import { useCallback, useEffect, useState } from 'react';
import {
    CalendarDays,
    ClipboardList,
    Download,
    Percent,
    ShoppingBasket,
    TrendingUp,
    Wallet,
} from 'lucide-react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import StatCard from '@/components/ui/StatCard';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import {
    daysAgoISO,
    formatCompactCurrency,
    formatCurrency,
    formatDate,
    formatNumber,
    statusLabel,
    todayISO,
} from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Paginated, PurchaseReport, Supplier } from '@/types';

export default function PurchasesReportPage() {
    const { notify } = useToast();
    const [data, setData] = useState<PurchaseReport | null>(null);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [from, setFrom] = useState(daysAgoISO(29));
    const [to, setTo] = useState(todayISO());
    const [supplierId, setSupplierId] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);

    useEffect(() => {
        api.get<Paginated<Supplier>>('/admin/suppliers', { params: { per_page: 100 } })
            .then((response) => setSuppliers(response.data.data))
            .catch(() => undefined);
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<PurchaseReport>('/admin/reports/purchases', {
                params: {
                    from,
                    to,
                    supplier_id: supplierId || undefined,
                    search: search || undefined,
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
    }, [from, to, supplierId, search, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const setQuickRange = (days: number) => {
        setFrom(daysAgoISO(days - 1));
        setTo(todayISO());
        setPage(1);
    };

    const exportCsv = () => {
        if (!data) {
            return;
        }

        const header = ['Invoice', 'Tanggal', 'Supplier', 'Petugas', 'Diskon', 'Total', 'Status'];
        const rows = data.data.map((row) => [
            row.invoice_number,
            row.purchase_date ?? '',
            row.supplier?.name ?? '',
            row.user?.name ?? '',
            row.discount,
            row.total,
            row.status,
        ]);
        const csv = [header, ...rows]
            .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `laporan-pembelian-${from}-${to}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        notify('Laporan pembelian berhasil diunduh.');
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Laporan"
                title="Laporan Pembelian"
                description="Analisis pengeluaran pembelian stok dari supplier dalam periode tertentu."
                actions={
                    <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCsv} disabled={!data}>
                        Ekspor CSV
                    </Button>
                }
            />

            <div className="card-surface p-4">
                <div className="flex flex-wrap items-end gap-3">
                    <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">Dari</label>
                        <input
                            type="date"
                            value={from}
                            onChange={(event) => {
                                setFrom(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">Sampai</label>
                        <input
                            type="date"
                            value={to}
                            onChange={(event) => {
                                setTo(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">Supplier</label>
                        <select
                            value={supplierId}
                            onChange={(event) => {
                                setSupplierId(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none"
                        >
                            <option value="">Semua supplier</option>
                            {suppliers.map((supplier) => (
                                <option key={supplier.id} value={supplier.id}>
                                    {supplier.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">Cari invoice</label>
                        <input
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    setSearch(searchInput.trim());
                                    setPage(1);
                                }
                            }}
                            placeholder="INV-..."
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none"
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {[7, 30, 90].map((days) => (
                            <button
                                key={days}
                                type="button"
                                onClick={() => setQuickRange(days)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[10px] font-bold text-slate-600 transition hover:bg-slate-50"
                            >
                                {days} hari
                            </button>
                        ))}
                    </div>
                    <span className="ml-auto flex items-center gap-1.5 text-[11px] text-slate-400">
                        <CalendarDays className="h-3.5 w-3.5" /> {formatDate(from)} – {formatDate(to)}
                    </span>
                </div>
            </div>

            {loading ? (
                <PageLoader label="Menghitung laporan pembelian..." />
            ) : error || !data ? (
                <ErrorState message={error} onRetry={load} />
            ) : (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard label="Total Pengeluaran" value={formatCurrency(data.summary.total_spend)} icon={Wallet} tone="emerald" />
                        <StatCard label="Jumlah Pembelian" value={formatNumber(data.summary.total_purchases)} hint="invoice pada periode ini" icon={ClipboardList} tone="sky" />
                        <StatCard label="Rata-rata Pembelian" value={formatCurrency(data.summary.average_purchase)} hint="per invoice" icon={TrendingUp} tone="violet" />
                        <StatCard label="Total Diskon" value={formatCurrency(data.summary.total_discount)} hint="potongan dari supplier" icon={Percent} tone="amber" />
                    </div>

                    <section className="card-surface overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">Grafik Pengeluaran</h2>
                                <p className="mt-0.5 text-xs text-slate-500">Total nilai pembelian harian.</p>
                            </div>
                            <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-600/20" dot>
                                {formatCurrency(data.summary.total_spend)}
                            </Badge>
                        </div>
                        <div className="h-[300px] px-2 pb-2 pt-5 sm:px-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={data.chart} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="purchaseSpend" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={8} />
                                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={58} tickFormatter={(value) => formatCompactCurrency(Number(value))} />
                                    <Tooltip
                                        formatter={(value) => [formatCurrency(Number(value)), 'Pembelian']}
                                        labelStyle={{ fontWeight: 700, color: '#0f172a', fontSize: 12 }}
                                        contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                                    />
                                    <Area type="monotone" dataKey="total" stroke="#10b981" strokeWidth={2.5} fill="url(#purchaseSpend)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </section>

                    <section className="card-surface overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                            <h2 className="text-sm font-bold text-slate-900">Rincian Pembelian</h2>
                            <span className="text-xs text-slate-500">{data.meta.total} invoice</span>
                        </div>
                        {data.data.length === 0 ? (
                            <EmptyState
                                title="Tidak ada pembelian"
                                description="Tidak ada pembelian pada periode dan filter ini."
                                icon={ShoppingBasket}
                            />
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[900px] text-left">
                                        <thead>
                                            <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                <th className="px-5 py-3">Invoice</th>
                                                <th className="px-4 py-3">Tanggal</th>
                                                <th className="px-4 py-3">Supplier</th>
                                                <th className="px-4 py-3">Petugas</th>
                                                <th className="px-4 py-3 text-right">Subtotal</th>
                                                <th className="px-4 py-3 text-right">Diskon</th>
                                                <th className="px-4 py-3 text-right">Total</th>
                                                <th className="px-5 py-3">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {data.data.map((row) => (
                                                <tr key={row.id} className="transition hover:bg-slate-50/60">
                                                    <td className="px-5 py-3 text-xs font-bold text-slate-800">{row.invoice_number}</td>
                                                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(row.purchase_date)}</td>
                                                    <td className="px-4 py-3 text-xs text-slate-600">{row.supplier?.name ?? '-'}</td>
                                                    <td className="px-4 py-3 text-xs text-slate-500">{row.user?.name ?? '-'}</td>
                                                    <td className="px-4 py-3 text-right text-xs text-slate-500">{formatCurrency(row.subtotal)}</td>
                                                    <td className="px-4 py-3 text-right text-xs text-slate-500">{formatCurrency(row.discount)}</td>
                                                    <td className="px-4 py-3 text-right text-xs font-bold text-slate-800">{formatCurrency(row.total)}</td>
                                                    <td className="px-5 py-3">
                                                        <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-600/20" dot>
                                                            {statusLabel(row.status)}
                                                        </Badge>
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
