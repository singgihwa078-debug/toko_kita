import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    AlertTriangle,
    ArrowDownRight,
    ArrowUpRight,
    Boxes,
    Clock,
    Package,
    ReceiptText,
    ShoppingBag,
    TrendingUp,
    Users,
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
import StatCard from '@/components/ui/StatCard';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import ProductThumb from '@/components/ui/ProductThumb';
import api, { getErrorMessage } from '@/lib/api';
import {
    formatCompactCurrency,
    formatCurrency,
    formatDateTime,
    formatNumber,
    formatTimeAgo,
    paymentMethodLabel,
    statusLabel,
} from '@/lib/format';
import type { DashboardData } from '@/types';

export default function DashboardPage() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<DashboardData>('/admin/dashboard');
            setData(response.data);
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    if (loading) {
        return <PageLoader label="Menyiapkan ringkasan toko..." />;
    }

    if (error || !data) {
        return <ErrorState message={error} onRetry={load} />;
    }

    const { stats } = data;
    const maxTopQuantity = Math.max(...data.top_products.map((product) => product.quantity), 1);

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Ringkasan Hari Ini"
                title="Dashboard"
                description="Pantau performa toko, stok, dan transaksi terbaru dalam satu tampilan."
                actions={
                    <>
                        <Button variant="secondary" icon={<ReceiptText className="h-4 w-4" />} onClick={() => window.location.assign('/admin/sales')}>
                            Lihat Penjualan
                        </Button>
                    </>
                }
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Total Pendapatan"
                    value={formatCurrency(stats.total_revenue)}
                    hint="POS + pesanan online lunas"
                    icon={Wallet}
                    tone="emerald"
                />
                <StatCard
                    label="Pendapatan Hari Ini"
                    value={formatCurrency(stats.today_revenue)}
                    hint={`${formatNumber(stats.total_transactions)} transaksi tercatat`}
                    icon={TrendingUp}
                    tone="sky"
                />
                <StatCard
                    label="Transaksi"
                    value={formatNumber(stats.total_transactions)}
                    hint={`${stats.pending_orders} pesanan menunggu`}
                    icon={ReceiptText}
                    tone="violet"
                />
                <StatCard
                    label="Stok Menipis"
                    value={formatNumber(stats.low_stock_count)}
                    hint="Produk perlu segera diisi"
                    icon={AlertTriangle}
                    tone={stats.low_stock_count > 0 ? 'rose' : 'slate'}
                />
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
                <section className="card-surface overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                        <div>
                            <h2 className="text-sm font-bold text-slate-900">Tren Penjualan 7 Hari</h2>
                            <p className="mt-0.5 text-xs text-slate-500">Perbandingan penjualan kasir dan pesanan online.</p>
                        </div>
                        <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500">
                            <span className="flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" /> POS
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-sky-500" /> Online
                            </span>
                        </div>
                    </div>
                    <div className="h-[300px] w-full px-2 pb-2 pt-5 sm:px-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data.sales_chart} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="posGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="onlineGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.22} />
                                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                                    axisLine={false}
                                    tickLine={false}
                                    dy={8}
                                />
                                <YAxis
                                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={58}
                                    tickFormatter={(value) => formatCompactCurrency(Number(value))}
                                />
                                <Tooltip
                                    formatter={(value, name) => [
                                        formatCurrency(Number(value)),
                                        name === 'pos' ? 'POS' : 'Online',
                                    ]}
                                    labelStyle={{ fontWeight: 700, color: '#0f172a', fontSize: 12 }}
                                    contentStyle={{
                                        borderRadius: 12,
                                        border: '1px solid #e2e8f0',
                                        boxShadow: '0 10px 30px rgba(15,23,42,.08)',
                                        fontSize: 12,
                                    }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="pos"
                                    stroke="#10b981"
                                    strokeWidth={2.5}
                                    fill="url(#posGradient)"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="online"
                                    stroke="#0ea5e9"
                                    strokeWidth={2.5}
                                    fill="url(#onlineGradient)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                <section className="card-surface flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <div>
                            <h2 className="text-sm font-bold text-slate-900">Stok Menipis</h2>
                            <p className="mt-0.5 text-xs text-slate-500">Segera lakukan restock.</p>
                        </div>
                        <Link to="/admin/stock?low_stock=1" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
                            Lihat semua
                        </Link>
                    </div>
                    <div className="flex-1 divide-y divide-slate-50">
                        {data.low_stock_products.length === 0 ? (
                            <EmptyState title="Stok aman" description="Tidak ada produk yang berada di bawah batas minimum." icon={Boxes} />
                        ) : (
                            data.low_stock_products.map((product) => (
                                <div key={product.id} className="flex items-center gap-3 px-5 py-3">
                                    <ProductThumb product={product} className="h-10 w-10 shrink-0 rounded-xl" iconClassName="h-4 w-4" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-bold text-slate-800">{product.name}</p>
                                        <p className="mt-0.5 text-[11px] text-slate-500">
                                            {product.stock} {product.unit} tersisa · min. {product.min_stock}
                                        </p>
                                    </div>
                                    <Badge tone={product.stock <= 0 ? 'bg-rose-50 text-rose-700 ring-rose-600/20' : 'bg-amber-50 text-amber-700 ring-amber-600/20'}>
                                        {product.stock <= 0 ? 'Habis' : 'Rendah'}
                                    </Badge>
                                </div>
                            ))
                        )}
                    </div>
                    <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className="flex items-center gap-1.5">
                                <Package className="h-3.5 w-3.5" /> {formatNumber(stats.total_products)} produk aktif
                            </span>
                            <span className="flex items-center gap-1.5">
                                <Users className="h-3.5 w-3.5" /> {formatNumber(stats.total_customers)} pelanggan
                            </span>
                        </div>
                    </div>
                </section>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
                <section className="card-surface overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <div>
                            <h2 className="text-sm font-bold text-slate-900">Transaksi Terbaru</h2>
                            <p className="mt-0.5 text-xs text-slate-500">Aktivitas penjualan POS dan pesanan online.</p>
                        </div>
                        <Link to="/admin/sales" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
                            Semua transaksi
                        </Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-left">
                            <thead>
                                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    <th className="px-5 py-3">No. Transaksi</th>
                                    <th className="px-4 py-3">Pelanggan</th>
                                    <th className="px-4 py-3">Metode</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-5 py-3 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {data.recent_transactions.length === 0 ? (
                                    <tr>
                                        <td colSpan={5}>
                                            <EmptyState title="Belum ada transaksi" icon={ReceiptText} />
                                        </td>
                                    </tr>
                                ) : (
                                    data.recent_transactions.map((transaction) => (
                                        <tr key={`${transaction.type}-${transaction.id}`} className="transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <Link
                                                    to={transaction.type === 'sale' ? '/admin/sales' : '/admin/orders'}
                                                    className="block text-xs font-bold text-slate-800 hover:text-emerald-700"
                                                >
                                                    {transaction.number}
                                                </Link>
                                                <span className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                                                    {transaction.type === 'sale' ? 'POS' : 'Online'} ·{' '}
                                                    {formatDateTime(transaction.date)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600">{transaction.customer}</td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600">{paymentMethodLabel(transaction.payment_method)}</td>
                                            <td className="px-4 py-3.5">
                                                <StatusBadge status={transaction.status} label={statusLabel(transaction.status)} />
                                            </td>
                                            <td className="px-5 py-3.5 text-right text-xs font-bold text-slate-800">
                                                {formatCurrency(transaction.total)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <div className="space-y-5">
                    <section className="card-surface overflow-hidden">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <h2 className="text-sm font-bold text-slate-900">Produk Terlaris</h2>
                            <Link to="/admin/reports/profit" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
                                Detail
                            </Link>
                        </div>
                        <div className="space-y-3.5 px-5 py-4">
                            {data.top_products.length === 0 ? (
                                <p className="py-6 text-center text-xs text-slate-500">Belum ada data penjualan.</p>
                            ) : (
                                data.top_products.map((product, index) => (
                                    <div key={product.id}>
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex min-w-0 items-center gap-2">
                                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-bold text-slate-500">
                                                    {index + 1}
                                                </span>
                                                <p className="truncate text-xs font-semibold text-slate-700">{product.name}</p>
                                            </div>
                                            <span className="shrink-0 text-[11px] font-bold text-slate-800">
                                                {formatNumber(product.quantity)} pcs
                                            </span>
                                        </div>
                                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                                                style={{ width: `${Math.max(6, (product.quantity / maxTopQuantity) * 100)}%` }}
                                            />
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>

                    <section className="card-surface overflow-hidden">
                        <div className="border-b border-slate-100 px-5 py-4">
                            <h2 className="text-sm font-bold text-slate-900">Aktivitas Stok</h2>
                        </div>
                        <div className="divide-y divide-slate-50">
                            {data.activities.length === 0 ? (
                                <p className="px-5 py-6 text-center text-xs text-slate-500">Belum ada aktivitas stok.</p>
                            ) : (
                                data.activities.map((activity) => (
                                    <div key={activity.id} className="flex items-start gap-3 px-5 py-3">
                                        <span
                                            className={
                                                activity.type === 'in'
                                                    ? 'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600'
                                                    : 'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600'
                                            }
                                        >
                                            {activity.type === 'in' ? (
                                                <ArrowDownRight className="h-3.5 w-3.5" />
                                            ) : (
                                                <ArrowUpRight className="h-3.5 w-3.5" />
                                            )}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[11px] font-semibold text-slate-700">
                                                {activity.product ?? 'Produk'}
                                            </p>
                                            <p className="mt-0.5 text-[10px] text-slate-500">
                                                {activity.type === 'in' ? '+' : '-'}
                                                {activity.quantity} · stok {activity.stock_after}
                                            </p>
                                        </div>
                                        <span className="flex shrink-0 items-center gap-1 text-[10px] text-slate-400">
                                            <Clock className="h-3 w-3" /> {formatTimeAgo(activity.created_at)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                {[
                    { to: '/admin/products/create', label: 'Tambah Produk', desc: 'Daftarkan produk baru', icon: Package },
                    { to: '/admin/purchases', label: 'Catat Pembelian', desc: 'Tambah stok dari supplier', icon: ShoppingBag },
                    { to: '/admin/reports/sales', label: 'Laporan Penjualan', desc: 'Analisis performa toko', icon: TrendingUp },
                ].map((action) => (
                    <Link
                        key={action.to}
                        to={action.to}
                        className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                    >
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                            <action.icon className="h-5 w-5" />
                        </span>
                        <span>
                            <span className="block text-sm font-bold text-slate-800">{action.label}</span>
                            <span className="mt-0.5 block text-xs text-slate-500">{action.desc}</span>
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
