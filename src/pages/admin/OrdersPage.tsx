import { useCallback, useEffect, useState } from 'react';
import {
    Ban,
    CalendarDays,
    Eye,
    PackageCheck,
    ShoppingBag,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import api, { getErrorMessage } from '@/lib/api';
import {
    formatCurrency,
    formatDateTime,
    paymentMethodLabel,
    statusLabel,
} from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Order, Paginated } from '@/types';

const orderStatuses = [
    { value: 'pending', label: 'Menunggu' },
    { value: 'processing', label: 'Diproses' },
    { value: 'shipped', label: 'Dikirim' },
    { value: 'completed', label: 'Selesai' },
    { value: 'cancelled', label: 'Dibatalkan' },
];

export default function OrdersPage() {
    const { notify } = useToast();
    const [orders, setOrders] = useState<Order[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [paymentStatus, setPaymentStatus] = useState('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [detail, setDetail] = useState<Order | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [nextStatus, setNextStatus] = useState('pending');
    const [updating, setUpdating] = useState(false);
    const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
    const [cancelling, setCancelling] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Order>>('/admin/orders', {
                params: {
                    search: search || undefined,
                    status: status || undefined,
                    payment_status: paymentStatus || undefined,
                    from: from || undefined,
                    to: to || undefined,
                    page,
                    per_page: 15,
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
    }, [search, status, paymentStatus, from, to, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const openDetail = async (order: Order) => {
        setDetail(order);
        setNextStatus(order.status);
        setDetailLoading(true);

        try {
            const response = await api.get<{ data: Order }>(`/admin/orders/${order.id}`);
            setDetail(response.data.data);
            setNextStatus(response.data.data.status);
        } catch (detailError) {
            notify(getErrorMessage(detailError), 'error');
        } finally {
            setDetailLoading(false);
        }
    };

    const updateStatus = async () => {
        if (!detail) {
            return;
        }

        setUpdating(true);

        try {
            const response = await api.patch<{ message: string; data: Order }>(
                `/admin/orders/${detail.id}/status`,
                { status: nextStatus },
            );
            notify(response.data.message);
            setDetail(response.data.data);
            await load();
        } catch (updateError) {
            notify(getErrorMessage(updateError), 'error');
        } finally {
            setUpdating(false);
        }
    };

    const cancelOrder = async () => {
        if (!cancelTarget) {
            return;
        }

        setCancelling(true);

        try {
            const response = await api.post<{ message: string }>(`/admin/orders/${cancelTarget.id}/cancel`);
            notify(response.data.message);
            setCancelTarget(null);
            setDetail(null);
            await load();
        } catch (cancelError) {
            notify(getErrorMessage(cancelError), 'error');
        } finally {
            setCancelling(false);
        }
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Transaksi"
                title="Pesanan Online"
                description="Kelola pesanan dari katalog pelanggan, perbarui status, dan tangani pembatalan."
            />

            <div className="card-surface overflow-hidden">
                <div className="space-y-3 border-b border-slate-100 p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <form
                            className="flex-1"
                            onSubmit={(event) => {
                                event.preventDefault();
                                setPage(1);
                                setSearch(searchInput.trim());
                            }}
                        >
                            <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Cari nomor pesanan atau pelanggan..." />
                        </form>
                        <select
                            value={status}
                            onChange={(event) => {
                                setStatus(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                        >
                            <option value="">Semua status</option>
                            {orderStatuses.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                        <select
                            value={paymentStatus}
                            onChange={(event) => {
                                setPaymentStatus(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                        >
                            <option value="">Semua pembayaran</option>
                            <option value="paid">Lunas</option>
                            <option value="unpaid">Belum Bayar</option>
                            <option value="failed">Gagal</option>
                            <option value="refunded">Dikembalikan</option>
                        </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                            <CalendarDays className="h-3.5 w-3.5" /> Rentang tanggal
                        </span>
                        <input
                            type="date"
                            value={from}
                            onChange={(event) => {
                                setFrom(event.target.value);
                                setPage(1);
                            }}
                            className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-600 shadow-sm focus:outline-none"
                        />
                        <span className="text-xs text-slate-400">s/d</span>
                        <input
                            type="date"
                            value={to}
                            onChange={(event) => {
                                setTo(event.target.value);
                                setPage(1);
                            }}
                            className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-600 shadow-sm focus:outline-none"
                        />
                        <span className="ml-auto text-xs font-medium text-slate-500">{meta.total} pesanan</span>
                    </div>
                </div>

                {loading ? (
                    <PageLoader label="Memuat pesanan..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : orders.length === 0 ? (
                    <EmptyState title="Belum ada pesanan" description="Pesanan online pelanggan akan muncul di sini." icon={ShoppingBag} />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[980px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">Pesanan</th>
                                        <th className="px-4 py-3">Pelanggan</th>
                                        <th className="px-4 py-3 text-center">Item</th>
                                        <th className="px-4 py-3 text-right">Total</th>
                                        <th className="px-4 py-3">Pembayaran</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {orders.map((order) => (
                                        <tr key={order.id} className="transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openDetail(order)}
                                                    className="text-xs font-bold text-slate-800 hover:text-emerald-700"
                                                >
                                                    {order.order_number}
                                                </button>
                                                <p className="mt-0.5 text-[10px] text-slate-400">{formatDateTime(order.placed_at)}</p>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <p className="text-xs font-semibold text-slate-700">
                                                    {order.customer?.name ?? order.user?.name ?? 'Pelanggan'}
                                                </p>
                                                <p className="mt-0.5 text-[10px] text-slate-400">{order.phone}</p>
                                            </td>
                                            <td className="px-4 py-3.5 text-center text-xs font-semibold text-slate-700">
                                                {order.details_count ?? '-'}
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-xs font-bold text-slate-800">
                                                {formatCurrency(order.total)}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="space-y-1">
                                                    <StatusBadge
                                                        status={order.payment_status}
                                                        label={statusLabel(order.payment_status)}
                                                    />
                                                    <p className="text-[10px] text-slate-400">
                                                        {paymentMethodLabel(order.payment_method)}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <StatusBadge status={order.status} label={statusLabel(order.status)} />
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => openDetail(order)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                                        aria-label="Detail pesanan"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    {order.status !== 'cancelled' && order.status !== 'completed' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setCancelTarget(order)}
                                                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                                            aria-label="Batalkan pesanan"
                                                        >
                                                            <Ban className="h-4 w-4" />
                                                        </button>
                                                    )}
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
                open={detail !== null}
                onClose={() => setDetail(null)}
                title="Detail Pesanan"
                subtitle={detail?.order_number}
                size="xl"
                footer={
                    detail && (
                        <>
                            <Button variant="secondary" onClick={() => setDetail(null)}>
                                Tutup
                            </Button>
                            {detail.status !== 'cancelled' && (
                                <Button variant="danger" onClick={() => setCancelTarget(detail)} icon={<Ban className="h-4 w-4" />}>
                                    Batalkan
                                </Button>
                            )}
                        </>
                    )
                }
            >
                {detail && (
                    <div className="space-y-5">
                        {detailLoading ? (
                            <PageLoader label="Memuat detail..." />
                        ) : (
                            <>
                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Pelanggan</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">
                                            {detail.customer?.name ?? detail.user?.name ?? '-'}
                                        </p>
                                        <p className="text-[10px] text-slate-500">{detail.phone}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Pembayaran</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">
                                            {paymentMethodLabel(detail.payment_method)}
                                        </p>
                                        <p className="text-[10px] text-slate-500">{statusLabel(detail.payment_status)}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Tanggal</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">{formatDateTime(detail.placed_at)}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Total</p>
                                        <p className="mt-1 text-sm font-extrabold text-emerald-700">{formatCurrency(detail.total)}</p>
                                    </div>
                                </div>

                                <div className="rounded-xl border border-slate-200 px-4 py-3">
                                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Alamat Pengiriman</p>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{detail.shipping_address}</p>
                                    {detail.notes && <p className="mt-2 text-[11px] text-slate-500">Catatan: {detail.notes}</p>}
                                </div>

                                <div className="overflow-hidden rounded-xl border border-slate-200">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                                <th className="px-4 py-2.5">Produk</th>
                                                <th className="px-3 py-2.5 text-center">Qty</th>
                                                <th className="px-3 py-2.5 text-right">Harga</th>
                                                <th className="px-4 py-2.5 text-right">Subtotal</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {(detail.details ?? []).map((item) => (
                                                <tr key={item.id}>
                                                    <td className="px-4 py-2.5 text-xs font-semibold text-slate-700">
                                                        {item.product_name}
                                                        <span className="ml-1 text-[10px] font-normal text-slate-400">{item.sku}</span>
                                                    </td>
                                                    <td className="px-3 py-2.5 text-center text-xs text-slate-600">{item.quantity}</td>
                                                    <td className="px-3 py-2.5 text-right text-xs text-slate-600">
                                                        {formatCurrency(item.unit_price)}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right text-xs font-semibold text-slate-800">
                                                        {formatCurrency(item.subtotal)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                                    <div className="w-full max-w-xs space-y-1.5 text-xs">
                                        <div className="flex justify-between text-slate-500">
                                            <span>Subtotal</span>
                                            <span>{formatCurrency(detail.subtotal)}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-500">
                                            <span>Ongkir</span>
                                            <span>{formatCurrency(detail.shipping_cost)}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-500">
                                            <span>Diskon</span>
                                            <span>-{formatCurrency(detail.discount)}</span>
                                        </div>
                                        <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                                            <span>Total</span>
                                            <span>{formatCurrency(detail.total)}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-end gap-2">
                                        <div>
                                            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                                Perbarui Status
                                            </p>
                                            <select
                                                value={nextStatus}
                                                onChange={(event) => setNextStatus(event.target.value)}
                                                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                                            >
                                                {orderStatuses.map((item) => (
                                                    <option key={item.value} value={item.value}>
                                                        {item.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <Button
                                            onClick={updateStatus}
                                            loading={updating}
                                            icon={<PackageCheck className="h-4 w-4" />}
                                        >
                                            Simpan Status
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={cancelTarget !== null}
                onClose={() => setCancelTarget(null)}
                onConfirm={cancelOrder}
                loading={cancelling}
                title="Batalkan pesanan?"
                message={`Pesanan ${cancelTarget?.order_number ?? ''} akan dibatalkan dan stok produk akan dikembalikan.`}
                confirmLabel="Batalkan pesanan"
            />
        </div>
    );
}
