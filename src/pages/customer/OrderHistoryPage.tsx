import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, CreditCard, Package, Search, ShoppingBag } from 'lucide-react';
import { StatusBadge } from '@/components/ui/Badge';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import { formatCurrency, formatDateTime, paymentMethodLabel, statusLabel } from '@/lib/format';
import type { Order, Paginated } from '@/types';

const statusOptions = [
    { value: '', label: 'Semua status' },
    { value: 'pending', label: 'Menunggu' },
    { value: 'processing', label: 'Diproses' },
    { value: 'shipped', label: 'Dikirim' },
    { value: 'completed', label: 'Selesai' },
    { value: 'cancelled', label: 'Dibatalkan' },
];

export default function OrderHistoryPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [paymentStatus, setPaymentStatus] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Order>>('/customer/orders', {
                params: {
                    search: search || undefined,
                    status: status || undefined,
                    payment_status: paymentStatus || undefined,
                    page,
                    per_page: 10,
                },
            });
            setOrders(response.data.data);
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
    }, [search, status, paymentStatus, page]);

    useEffect(() => {
        void load();
    }, [load]);

    return (
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Akun Saya</p>
                    <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Riwayat Pesanan</h1>
                    <p className="mt-1 text-sm text-slate-500">Pantau status pembayaran dan pengiriman semua pesananmu.</p>
                </div>
                <Link to="/shop/catalog" className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white">
                    <ShoppingBag className="h-4 w-4" /> Belanja Lagi
                </Link>
            </div>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
                            placeholder="Cari nomor pesanan..."
                            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                        />
                    </form>
                    <select
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 focus:outline-none"
                    >
                        {statusOptions.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                    <select
                        value={paymentStatus}
                        onChange={(event) => {
                            setPaymentStatus(event.target.value);
                            setPage(1);
                        }}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 focus:outline-none"
                    >
                        <option value="">Semua pembayaran</option>
                        <option value="unpaid">Belum bayar</option>
                        <option value="paid">Lunas</option>
                        <option value="refunded">Dikembalikan</option>
                        <option value="failed">Gagal</option>
                    </select>
                </div>
            </div>

            <div className="mt-5">
                {loading ? (
                    <PageLoader label="Memuat riwayat pesanan..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : orders.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white">
                        <EmptyState
                            title="Belum ada pesanan"
                            description={search || status || paymentStatus ? 'Tidak ada pesanan yang cocok dengan filter.' : 'Pesanan yang kamu buat akan muncul di sini.'}
                            icon={ClipboardList}
                            action={<Link to="/shop/catalog" className="inline-flex h-10 items-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white">Mulai Belanja</Link>}
                        />
                    </div>
                ) : (
                    <>
                        <div className="space-y-3">
                            {orders.map((order) => (
                                <div key={order.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-200 sm:p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                                        <div>
                                            <Link to={`/shop/orders/${order.id}`} className="text-sm font-extrabold text-slate-900 hover:text-emerald-700">
                                                {order.order_number}
                                            </Link>
                                            <p className="mt-0.5 text-[11px] text-slate-500">{formatDateTime(order.placed_at)}</p>
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            <StatusBadge status={order.status} label={statusLabel(order.status)} />
                                            <StatusBadge status={order.payment_status} label={statusLabel(order.payment_status)} />
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-4 py-3">
                                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                            <Package className="h-4 w-4 text-slate-400" />
                                            {order.details?.length ?? 0} produk
                                        </span>
                                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                            <CreditCard className="h-4 w-4 text-slate-400" />
                                            {order.payment_method ? paymentMethodLabel(order.payment_method) : 'Belum dipilih'}
                                        </span>
                                        <span className="ml-auto text-sm font-extrabold text-slate-900">{formatCurrency(order.total)}</span>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                                        <p className="line-clamp-1 text-[11px] text-slate-500">
                                            {order.details?.map((detail) => detail.product_name).join(', ') || 'Tidak ada detail produk'}
                                        </p>
                                        <div className="flex items-center gap-2">
                                            {order.payment_status !== 'paid' && order.status !== 'cancelled' && (
                                                <Link
                                                    to={`/shop/payment/${order.id}`}
                                                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-[11px] font-bold text-white"
                                                >
                                                    <CreditCard className="h-3.5 w-3.5" /> Bayar
                                                </Link>
                                            )}
                                            <Link
                                                to={`/shop/orders/${order.id}/status`}
                                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50"
                                            >
                                                Lacak
                                            </Link>
                                            <Link
                                                to={`/shop/orders/${order.id}`}
                                                className="inline-flex h-9 items-center gap-1 rounded-xl px-3 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-50"
                                            >
                                                Detail <ArrowRight className="h-3.5 w-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-2 rounded-2xl border border-slate-200 bg-white">
                            <Pagination
                                currentPage={meta.current_page}
                                lastPage={meta.last_page}
                                total={meta.total}
                                from={meta.from}
                                to={meta.to}
                                onPageChange={setPage}
                            />
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
