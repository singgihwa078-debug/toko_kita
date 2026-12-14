import { useCallback, useEffect, useState } from 'react';
import {
    ArrowDownLeft,
    CalendarDays,
    Coins,
    PackageCheck,
    PiggyBank,
    TrendingUp,
    Wallet,
} from 'lucide-react';
import {
    Bar,
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import PageHeader from '@/components/ui/PageHeader';
import Badge from '@/components/ui/Badge';
import StatCard from '@/components/ui/StatCard';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import {
    daysAgoISO,
    formatCompactCurrency,
    formatCurrency,
    formatDate,
    formatNumber,
    todayISO,
} from '@/lib/format';
import type { ProfitReport } from '@/types';

export default function ProfitReportPage() {
    const [data, setData] = useState<ProfitReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [from, setFrom] = useState(daysAgoISO(29));
    const [to, setTo] = useState(todayISO());

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<ProfitReport>('/admin/reports/profit', {
                params: { from, to },
            });
            setData(response.data);
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, [from, to]);

    useEffect(() => {
        void load();
    }, [load]);

    const setQuickRange = (days: number) => {
        setFrom(daysAgoISO(days - 1));
        setTo(todayISO());
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Laporan"
                title="Laporan Keuntungan"
                description="Hitung laba kotor dari penjualan POS dan pesanan online setelah dikurangi HPP dan retur."
            />

            <div className="card-surface p-4">
                <div className="flex flex-wrap items-end gap-3">
                    <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">Dari</label>
                        <input
                            type="date"
                            value={from}
                            onChange={(event) => setFrom(event.target.value)}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">Sampai</label>
                        <input
                            type="date"
                            value={to}
                            onChange={(event) => setTo(event.target.value)}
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
                <PageLoader label="Menghitung laporan keuntungan..." />
            ) : error || !data ? (
                <ErrorState message={error} onRetry={load} />
            ) : (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard label="Pendapatan Bersih" value={formatCurrency(data.summary.revenue)} hint={`${formatNumber(data.summary.total_transactions)} transaksi`} icon={Wallet} tone="emerald" />
                        <StatCard label="Harga Pokok Penjualan" value={formatCurrency(data.summary.cost_of_goods)} hint="modal barang terjual" icon={PackageCheck} tone="slate" />
                        <StatCard label="Laba Kotor" value={formatCurrency(data.summary.gross_profit)} hint={`margin ${data.summary.margin_percent.toFixed(1)}%`} icon={PiggyBank} tone="violet" />
                        <StatCard label="Total Retur" value={formatCurrency(data.summary.returns_total)} hint="pengurang laba" icon={ArrowDownLeft} tone="rose" />
                    </div>

                    <div className="grid gap-4 lg:grid-cols-3">
                        <div className="card-surface p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Komposisi Pendapatan</p>
                            <div className="mt-4 space-y-3">
                                <div>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-slate-600">POS / Kasir</span>
                                        <span className="font-bold text-slate-800">{formatCurrency(data.summary.pos_revenue)}</span>
                                    </div>
                                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className="h-full rounded-full bg-emerald-500"
                                            style={{ width: `${data.summary.revenue > 0 ? (data.summary.pos_revenue / data.summary.revenue) * 100 : 0}%` }}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-slate-600">Pesanan Online</span>
                                        <span className="font-bold text-slate-800">{formatCurrency(data.summary.online_revenue)}</span>
                                    </div>
                                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className="h-full rounded-full bg-sky-500"
                                            style={{ width: `${data.summary.revenue > 0 ? (data.summary.online_revenue / data.summary.revenue) * 100 : 0}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="mt-5 rounded-xl bg-emerald-50 px-4 py-3">
                                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Margin Laba Kotor</p>
                                <p className="mt-1 text-2xl font-extrabold text-emerald-800">{data.summary.margin_percent.toFixed(1)}%</p>
                            </div>
                        </div>

                        <section className="card-surface overflow-hidden lg:col-span-2">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900">Tren Laba Harian</h2>
                                    <p className="mt-0.5 text-xs text-slate-500">Pendapatan, HPP, dan laba kotor per hari.</p>
                                </div>
                                <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500">
                                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Pendapatan</span>
                                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-slate-400" /> HPP</span>
                                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-violet-500" /> Laba</span>
                                </div>
                            </div>
                            <div className="h-[280px] px-2 pb-2 pt-5 sm:px-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={data.chart} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={8} />
                                        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={58} tickFormatter={(value) => formatCompactCurrency(Number(value))} />
                                        <Tooltip
                                            formatter={(value, name) => {
                                                const labels: Record<string, string> = {
                                                    revenue: 'Pendapatan',
                                                    cost: 'HPP',
                                                    profit: 'Laba',
                                                };

                                                return [formatCurrency(Number(value)), labels[String(name)] ?? String(name)];
                                            }}
                                            labelStyle={{ fontWeight: 700, color: '#0f172a', fontSize: 12 }}
                                            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                                        />
                                        <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={26} />
                                        <Bar dataKey="cost" fill="#cbd5e1" radius={[4, 4, 0, 0]} maxBarSize={26} />
                                        <Line type="monotone" dataKey="profit" stroke="#8b5cf6" strokeWidth={2.5} dot={false} />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                        </section>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                        <section className="card-surface overflow-hidden">
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900">Produk Paling Menguntungkan</h2>
                                    <p className="mt-0.5 text-xs text-slate-500">Berdasarkan laba kotor pada periode ini.</p>
                                </div>
                                <Badge tone="bg-violet-50 text-violet-700 ring-violet-600/20">Top 5</Badge>
                            </div>
                            {data.top_products.length === 0 ? (
                                <EmptyState title="Belum ada penjualan" description="Belum ada produk terjual pada periode ini." icon={Coins} />
                            ) : (
                                <div className="divide-y divide-slate-50">
                                    {data.top_products.map((product, index) => (
                                        <div key={product.id} className="flex items-center gap-3 px-5 py-3.5">
                                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-[11px] font-bold text-violet-700">
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-bold text-slate-800">{product.name}</p>
                                                <p className="text-[10px] text-slate-400">
                                                    {product.sku} · {formatNumber(product.quantity)} terjual
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs font-bold text-emerald-700">{formatCurrency(product.profit)}</p>
                                                <p className="text-[10px] text-slate-400">dari {formatCurrency(product.revenue)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        <section className="card-surface overflow-hidden">
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900">Retur Terbaru</h2>
                                    <p className="mt-0.5 text-xs text-slate-500">Lima pengembalian terakhir yang tercatat.</p>
                                </div>
                                <Badge tone="bg-rose-50 text-rose-700 ring-rose-600/20" dot>Retur</Badge>
                            </div>
                            {data.recent_returns.length === 0 ? (
                                <EmptyState title="Tidak ada retur" description="Belum ada pengembalian barang yang tercatat." icon={TrendingUp} />
                            ) : (
                                <div className="divide-y divide-slate-50">
                                    {data.recent_returns.map((item) => (
                                        <div key={item.id} className="flex items-center gap-3 px-5 py-3.5">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                                                <ArrowDownLeft className="h-4 w-4" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-bold text-slate-800">{item.return_number}</p>
                                                <p className="truncate text-[10px] text-slate-400">{item.customer}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs font-bold text-rose-600">-{formatCurrency(item.total)}</p>
                                                <p className="text-[10px] text-slate-400">{formatDate(item.return_date)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                </>
            )}
        </div>
    );
}
