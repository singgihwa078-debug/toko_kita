import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    CalendarDays,
    Eye,
    Plus,
    RotateCcw,
    ShoppingBag,
    ReceiptText,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import Modal from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { cn, formatCurrency, formatDateTime, formatNumber, statusLabel } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Order, Paginated, ProductReturn, Sale } from '@/types';

interface SourceItem {
    id: number;
    product_id: number | null;
    product_name: string | null;
    sku: string | null;
    quantity: number;
    unit_price: number;
}

interface ReturnLine {
    product_id: number;
    product_name: string;
    sku: string | null;
    sold: number;
    unit_price: number;
    quantity: number;
}

export default function ReturnsPage() {
    const { notify } = useToast();
    const [returns, setReturns] = useState<ProductReturn[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [detail, setDetail] = useState<ProductReturn | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [sourceType, setSourceType] = useState<'sale' | 'order'>('sale');
    const [sales, setSales] = useState<Sale[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [transactionId, setTransactionId] = useState('');
    const [sourceItems, setSourceItems] = useState<ReturnLine[]>([]);
    const [loadingSource, setLoadingSource] = useState(false);
    const [reason, setReason] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get<Paginated<Sale>>('/admin/sales', { params: { per_page: 100, status: 'completed' } })
            .then((response) => setSales(response.data.data))
            .catch(() => undefined);
        api.get<Paginated<Order>>('/admin/orders', { params: { per_page: 100, payment_status: 'paid' } })
            .then((response) => setOrders(response.data.data))
            .catch(() => undefined);
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<ProductReturn>>('/admin/returns', {
                params: {
                    search: search || undefined,
                    status: status || undefined,
                    from: from || undefined,
                    to: to || undefined,
                    page,
                    per_page: 15,
                },
            });
            setReturns(response.data.data);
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
    }, [search, status, from, to, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const openCreate = () => {
        setSourceType('sale');
        setTransactionId('');
        setSourceItems([]);
        setReason('');
        setErrors({});
        setModalOpen(true);
    };

    const loadSource = async (type: 'sale' | 'order', id: string) => {
        setTransactionId(id);
        setSourceItems([]);

        if (!id) {
            return;
        }

        setLoadingSource(true);

        try {
            const response =
                type === 'sale'
                    ? await api.get<{ data: Sale }>(`/admin/sales/${id}`)
                    : await api.get<{ data: Order }>(`/admin/orders/${id}`);
            const details: SourceItem[] = (response.data.data.details ?? []).map((detail) => ({
                id: detail.id,
                product_id: detail.product_id,
                product_name: detail.product_name,
                sku: detail.sku,
                quantity: detail.quantity,
                unit_price: detail.unit_price,
            }));
            setSourceItems(
                details
                    .filter((detail) => detail.product_id !== null)
                    .map((detail) => ({
                        product_id: detail.product_id as number,
                        product_name: detail.product_name ?? 'Produk',
                        sku: detail.sku,
                        sold: detail.quantity,
                        unit_price: detail.unit_price,
                        quantity: 0,
                    })),
            );
        } catch (sourceError) {
            notify(getErrorMessage(sourceError), 'error');
        } finally {
            setLoadingSource(false);
        }
    };

    const updateQuantity = (productId: number, quantity: number) => {
        setSourceItems((current) =>
            current.map((item) =>
                item.product_id === productId
                    ? { ...item, quantity: Math.min(Math.max(quantity, 0), item.sold) }
                    : item,
            ),
        );
    };

    const selectedLines = sourceItems.filter((item) => item.quantity > 0);
    const returnTotal = selectedLines.reduce((total, item) => total + item.unit_price * item.quantity, 0);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!transactionId) {
            notify('Pilih transaksi yang akan dikembalikan.', 'error');

            return;
        }

        if (selectedLines.length === 0) {
            notify('Pilih minimal satu produk dan jumlah pengembalian.', 'error');

            return;
        }

        setSaving(true);
        setErrors({});

        try {
            await api.post('/admin/returns', {
                sale_id: sourceType === 'sale' ? Number(transactionId) : null,
                order_id: sourceType === 'order' ? Number(transactionId) : null,
                reason,
                items: selectedLines.map((item) => ({
                    product_id: item.product_id,
                    quantity: item.quantity,
                })),
            });
            notify('Pengembalian barang berhasil dicatat dan stok telah dikembalikan.');
            setModalOpen(false);
            await load();
        } catch (saveError) {
            setErrors(getFieldErrors(saveError));
            notify(getErrorMessage(saveError), 'error');
        } finally {
            setSaving(false);
        }
    };

    const openDetail = async (productReturn: ProductReturn) => {
        setDetail(productReturn);
        setDetailLoading(true);

        try {
            const response = await api.get<{ data: ProductReturn }>(`/admin/returns/${productReturn.id}`);
            setDetail(response.data.data);
        } catch (detailError) {
            notify(getErrorMessage(detailError), 'error');
        } finally {
            setDetailLoading(false);
        }
    };

    const transactionLabel = useMemo(() => {
        if (sourceType === 'sale') {
            return sales.map((sale) => ({
                value: sale.id,
                label: `${sale.invoice_number} · ${sale.customer?.name ?? 'Pelanggan Umum'} · ${formatCurrency(sale.total)}`,
            }));
        }

        return orders.map((order) => ({
            value: order.id,
            label: `${order.order_number} · ${order.customer?.name ?? order.user?.name ?? 'Pelanggan'} · ${formatCurrency(order.total)}`,
        }));
    }, [sourceType, sales, orders]);

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Transaksi"
                title="Pengembalian Barang"
                description="Catat pengembalian dari penjualan kasir atau pesanan online, stok otomatis bertambah."
                actions={
                    <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                        Catat Pengembalian
                    </Button>
                }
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
                            <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Cari nomor pengembalian..." />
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
                            <option value="completed">Selesai</option>
                            <option value="pending">Menunggu</option>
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
                        <span className="ml-auto text-xs font-medium text-slate-500">{meta.total} pengembalian</span>
                    </div>
                </div>

                {loading ? (
                    <PageLoader label="Memuat pengembalian..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : returns.length === 0 ? (
                    <EmptyState
                        title="Belum ada pengembalian"
                        description="Pengembalian barang dari pelanggan akan tercatat di sini."
                        icon={RotateCcw}
                        action={<Button size="sm" onClick={openCreate} icon={<Plus className="h-4 w-4" />}>Catat Pengembalian</Button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">No. Pengembalian</th>
                                        <th className="px-4 py-3">Tanggal</th>
                                        <th className="px-4 py-3">Transaksi</th>
                                        <th className="px-4 py-3">Pelanggan</th>
                                        <th className="px-4 py-3">Alasan</th>
                                        <th className="px-4 py-3 text-center">Item</th>
                                        <th className="px-4 py-3 text-right">Total</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {returns.map((item) => (
                                        <tr key={item.id} className="transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openDetail(item)}
                                                    className="text-xs font-bold text-slate-800 hover:text-emerald-700"
                                                >
                                                    {item.return_number}
                                                </button>
                                                <p className="mt-0.5 text-[10px] text-slate-400">
                                                    oleh {item.user?.name ?? '-'}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-500">{formatDateTime(item.return_date)}</td>
                                            <td className="px-4 py-3.5">
                                                <span className="flex items-center gap-1.5 text-xs text-slate-600">
                                                    {item.sale ? (
                                                        <>
                                                            <ReceiptText className="h-3.5 w-3.5 text-emerald-600" />
                                                            {item.sale.invoice_number}
                                                        </>
                                                    ) : item.order ? (
                                                        <>
                                                            <ShoppingBag className="h-3.5 w-3.5 text-sky-600" />
                                                            {item.order.order_number}
                                                        </>
                                                    ) : (
                                                        '-'
                                                    )}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600">
                                                {item.customer?.name ?? 'Pelanggan Umum'}
                                            </td>
                                            <td className="max-w-[220px] px-4 py-3.5">
                                                <p className="truncate text-xs text-slate-500">{item.reason}</p>
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <Badge>{item.details_count ?? '-'}</Badge>
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-xs font-bold text-slate-800">
                                                {formatCurrency(item.total)}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <StatusBadge status={item.status} label={statusLabel(item.status)} />
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => openDetail(item)}
                                                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                                    aria-label="Detail pengembalian"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>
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
                title="Catat Pengembalian"
                subtitle="Pilih transaksi, tentukan item, dan stok akan otomatis bertambah."
                size="lg"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
                            Batal
                        </Button>
                        <Button onClick={submit} loading={saving} disabled={selectedLines.length === 0}>
                            Simpan Pengembalian
                        </Button>
                    </>
                }
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="flex rounded-xl bg-slate-100 p-1">
                        <button
                            type="button"
                            onClick={() => {
                                setSourceType('sale');
                                setTransactionId('');
                                setSourceItems([]);
                            }}
                            className={cn(
                                'flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition',
                                sourceType === 'sale' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500',
                            )}
                        >
                            <ReceiptText className="h-4 w-4" /> Penjualan Kasir
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setSourceType('order');
                                setTransactionId('');
                                setSourceItems([]);
                            }}
                            className={cn(
                                'flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition',
                                sourceType === 'order' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500',
                            )}
                        >
                            <ShoppingBag className="h-4 w-4" /> Pesanan Online
                        </button>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                            Transaksi <span className="text-rose-500">*</span>
                        </label>
                        <select
                            value={transactionId}
                            onChange={(event) => loadSource(sourceType, event.target.value)}
                            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none"
                        >
                            <option value="">Pilih transaksi</option>
                            {transactionLabel.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        {errors.sale_id && <p className="mt-1 text-xs font-medium text-rose-600">{errors.sale_id}</p>}
                        {errors.order_id && <p className="mt-1 text-xs font-medium text-rose-600">{errors.order_id}</p>}
                    </div>

                    {loadingSource ? (
                        <PageLoader label="Memuat item transaksi..." />
                    ) : sourceItems.length > 0 ? (
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <p className="text-sm font-semibold text-slate-700">Item yang Dikembalikan</p>
                                <p className="text-[11px] text-slate-500">Total: {formatCurrency(returnTotal)}</p>
                            </div>
                            <div className="space-y-2">
                                {sourceItems.map((item) => (
                                    <div
                                        key={item.product_id}
                                        className={cn(
                                            'flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2.5',
                                            item.quantity > 0
                                                ? 'border-emerald-200 bg-emerald-50/40'
                                                : 'border-slate-200 bg-white',
                                        )}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-bold text-slate-800">{item.product_name}</p>
                                            <p className="mt-0.5 text-[10px] text-slate-500">
                                                {item.sku} · dibeli {item.sold} · {formatCurrency(item.unit_price)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <input
                                                type="number"
                                                min={0}
                                                max={item.sold}
                                                value={item.quantity}
                                                onChange={(event) => updateQuantity(item.product_id, Number(event.target.value))}
                                                className="h-9 w-20 rounded-lg border border-slate-200 bg-white px-2 text-center text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
                                            />
                                            <span className="text-[10px] text-slate-400">/ {formatNumber(item.sold)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : transactionId ? (
                        <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-700">
                            Transaksi ini tidak memiliki item yang dapat dikembalikan.
                        </p>
                    ) : null}

                    <Textarea
                        label="Alasan Pengembalian"
                        name="reason"
                        required
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        error={errors.reason}
                        placeholder="Contoh: Produk rusak saat diterima, ukuran tidak sesuai..."
                    />
                </form>
            </Modal>

            <Modal
                open={detail !== null}
                onClose={() => setDetail(null)}
                title="Detail Pengembalian"
                subtitle={detail?.return_number}
                size="lg"
                footer={
                    <Button variant="secondary" onClick={() => setDetail(null)}>
                        Tutup
                    </Button>
                }
            >
                {detail && (
                    <div className="space-y-5">
                        {detailLoading ? (
                            <PageLoader label="Memuat detail..." />
                        ) : (
                            <>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Transaksi</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">
                                            {detail.sale?.invoice_number ?? detail.order?.order_number ?? '-'}
                                        </p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Pelanggan</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">
                                            {detail.customer?.name ?? 'Pelanggan Umum'}
                                        </p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Tanggal</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">
                                            {formatDateTime(detail.return_date)}
                                        </p>
                                    </div>
                                </div>

                                <div className="rounded-xl bg-amber-50 px-4 py-3">
                                    <p className="text-[10px] font-bold uppercase tracking-wide text-amber-600">Alasan</p>
                                    <p className="mt-1 text-xs leading-relaxed text-amber-800">{detail.reason}</p>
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
                                                        {item.product_name ?? 'Produk'}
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

                                <div className="ml-auto flex max-w-xs justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                                    <span>Total Pengembalian</span>
                                    <span>{formatCurrency(detail.total)}</span>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </Modal>
        </div>
    );
}
