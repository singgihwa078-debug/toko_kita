import { useCallback, useEffect, useState } from 'react';
import {
    ArrowDownToLine,
    CalendarDays,
    Download,
    ReceiptText,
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
import Badge, { StatusBadge } from '@/components/ui/Badge';
import StatCard from '@/components/ui/StatCard';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import {
    daysAgoISO,
    formatCompactCurrency,
    formatCurrency,
    formatDate,
    formatDateTime,
    formatNumber,
    paymentMethodLabel,
    statusLabel,
    todayISO,
} from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { SalesReport } from '@/types';

export default function SalesReportPage() {
    const { notify } = useToast();
    const [data, setData] = useState<SalesReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [from, setFrom] = useState(daysAgoISO(29));
    const [to, setTo] = useState(todayISO());
    const [channel, setChannel] = useState('all');
    const [paymentMethod, setPaymentMethod] = useState('');
    const [page, setPage] = useState(1);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<SalesReport>('/admin/reports/sales', {
                params: {
                    from,
                    to,
                    channel,
                    payment_method: paymentMethod || undefined,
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
    }, [from, to, channel, paymentMethod, page]);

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

        const header = ['Nomor', 'Tanggal', 'Channel', 'Pelanggan', 'Kasir', 'Metode', 'Total', 'Status'];
        const rows = data.data.map((row) => [
            row.number,
            row.date ?? '',
            row.channel,
            row.customer,
            row.cashier ?? '',
            row.payment_method,
            row.total,
            row.status,
        ]);
        const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `laporan-penjualan-${from}-${to}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        notify('Laporan penjualan berhasil diunduh.');
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Laporan"
                title="Laporan Penjualan"
                description="Analisis pendapatan dari penjualan kasir dan pesanan online dalam periode tertentu."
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
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">Channel</label>
                        <select
                            value={channel}
                            onChange={(event) => {
                                setChannel(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none"
                        >
                            <option value="all">Semua</option>
                            <option value="pos">POS</option>
                            <option value="online">Online</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400">Metode</label>
                        <select
                            value={paymentMethod}
                            onChange={(event) => {
                                setPaymentMethod(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none"
                        >
                            <option value="">Semua</option>
                            <option value="cash">Tunai</option>
                            <option value="transfer">Transfer</option>
                            <option value="qris">QRIS</option>
                            <option value="card">Kartu</option>
                        </select>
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
                <PageLoader label="Menghitung laporan penjualan..." />
            ) : error || !data ? (
                <ErrorState message={error} onRetry={load} />
            ) : (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard label="Total Pendapatan" value={formatCurrency(data.summary.total_revenue)} icon={Wallet} tone="emerald" />
                        <StatCard label="Penjualan POS" value={formatCurrency(data.summary.pos_revenue)} hint={`${data.summary.pos_transactions} transaksi`} icon={ReceiptText} tone="sky" />
                        <StatCard label="Pesanan Online" value={formatCurrency(data.summary.online_revenue)} hint={`${data.summary.online_transactions} transaksi lunas`} icon={ArrowDownToLine} tone="violet" />
                        <StatCard label="Rata-rata Transaksi" value={formatCurrency(data.summary.average_transaction)} hint={`${formatNumber(data.summary.total_transactions)} transaksi`} icon={TrendingUp} tone="amber" />
                    </div>

                    <section className="card-surface overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">Grafik Pendapatan</h2>
                                <p className="mt-0.5 text-xs text-slate-500">Pendapatan harian per channel.</p>
                            </div>
                            <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500">
                                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> POS</span>
                                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-500" /> Online</span>
                            </div>
                        </div>
                        <div className="h-[300px] px-2 pb-2 pt-5 sm:px-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={data.chart} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="salesPos" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="salesOnline" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2} />
                                            <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={8} />
                                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={58} tickFormatter={(value) => formatCompactCurrency(Number(value))} />
                                    <Tooltip
                                        formatter={(value, name) => [formatCurrency(Number(value)), name === 'pos' ? 'POS' : 'Online']}
                                        labelStyle={{ fontWeight: 700, color: '#0f172a', fontSize: 12 }}
                                        contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                                    />
                                    <Area type="monotone" dataKey="pos" stroke="#10b981" strokeWidth={2.5} fill="url(#salesPos)" />
                                    <Area type="monotone" dataKey="online" stroke="#0ea5e9" strokeWidth={2.5} fill="url(#salesOnline)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </section>

                    <section className="card-surface overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                            <h2 className="text-sm font-bold text-slate-900">Rincian Transaksi</h2>
                            <div className="flex gap-2">
                                <Badge>Diskon {formatCurrency(data.summary.total_discount)}</Badge>
                            </div>
                        </div>
                        {data.data.length === 0 ? (
                            <EmptyState title="Tidak ada transaksi" description="Tidak ada transaksi pada periode dan filter ini." icon={ReceiptText} />
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[980px] text-left">
                                        <thead>
                                            <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                <th className="px-5 py-3">Nomor</th>
                                                <th className="px-4 py-3">Tanggal</th>
                                                <th className="px-4 py-3">Channel</th>
                                                <th className="px-4 py-3">Pelanggan</th>
                                                <th className="px-4 py-3">Kasir</th>
                                                <th className="px-4 py-3">Metode</th>
                                                <th className="px-4 py-3 text-right">Diskon</th>
                                                <th className="px-4 py-3 text-right">Total</th>
                                                <th className="px-5 py-3">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {data.data.map((row) => (
                                                <tr key={`${row.channel}-${row.id}`} className="transition hover:bg-slate-50/60">
                                                    <td className="px-5 py-3 text-xs font-bold text-slate-800">{row.number}</td>
                                                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(row.date)}</td>
                                                    <td className="px-4 py-3">
                                                        <Badge tone={row.channel === 'pos' ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-sky-50 text-sky-700 ring-sky-600/20'}>
                                                            {row.channel === 'pos' ? 'POS' : 'Online'}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3 text-xs text-slate-600">{row.customer}</td>
                                                    <td className="px-4 py-3 text-xs text-slate-500">{row.cashier ?? '-'}</td>
                                                    <td className="px-4 py-3 text-xs text-slate-500">{paymentMethodLabel(row.payment_method)}</td>
                                                    <td className="px-4 py-3 text-right text-xs text-slate-500">{formatCurrency(row.discount)}</td>
                                                    <td className="px-4 py-3 text-right text-xs font-bold text-slate-800">{formatCurrency(row.total)}</td>
                                                    <td className="px-5 py-3">
                                                        <StatusBadge status={row.status} label={statusLabel(row.status)} />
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
