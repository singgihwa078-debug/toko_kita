import { useCallback, useEffect, useState } from 'react';
import {
    Ban,
    CalendarDays,
    Eye,
    Printer,
    ReceiptText,
    Search,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import ReceiptModal from '@/components/ui/ReceiptModal';
import api, { getErrorMessage } from '@/lib/api';
import {
    formatCurrency,
    formatDateTime,
    paymentMethodLabel,
    statusLabel,
} from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Paginated, Sale, StoreSetting } from '@/types';

export default function SalesPage() {
    const { notify } = useToast();
    const [sales, setSales] = useState<Sale[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [method, setMethod] = useState('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [detail, setDetail] = useState<Sale | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [receipt, setReceipt] = useState<Sale | null>(null);
    const [store, setStore] = useState<StoreSetting | null>(null);
    const [cancelTarget, setCancelTarget] = useState<Sale | null>(null);
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        api.get<{ data: StoreSetting }>('/admin/settings')
            .then((response) => setStore(response.data.data))
            .catch(() => undefined);
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Sale>>('/admin/sales', {
                params: {
                    search: search || undefined,
                    status: status || undefined,
                    payment_method: method || undefined,
                    from: from || undefined,
                    to: to || undefined,
                    page,
                    per_page: 15,
                },
            });
            setSales(response.data.data);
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
    }, [search, status, method, from, to, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const openDetail = async (sale: Sale) => {
        setDetail(sale);
        setDetailLoading(true);

        try {
            const response = await api.get<{ data: Sale }>(`/admin/sales/${sale.id}`);
            setDetail(response.data.data);
        } catch (detailError) {
            notify(getErrorMessage(detailError), 'error');
        } finally {
            setDetailLoading(false);
        }
    };

    const openReceipt = async (sale: Sale) => {
        try {
            const response = await api.get<{ data: Sale }>(`/admin/sales/${sale.id}`);
            setReceipt(response.data.data);
        } catch (receiptError) {
            notify(getErrorMessage(receiptError), 'error');
        }
    };

    const cancelSale = async () => {
        if (!cancelTarget) {
            return;
        }

        setCancelling(true);

        try {
            const response = await api.post<{ message: string }>(`/admin/sales/${cancelTarget.id}/cancel`);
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
                title="Penjualan"
                description="Riwayat transaksi kasir, detail item, dan pembatalan penjualan."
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
                            <SearchInput
                                value={searchInput}
                                onChange={setSearchInput}
                                placeholder="Cari nomor invoice..."
                            />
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
                            <option value="cancelled">Dibatalkan</option>
                            <option value="refunded">Dikembalikan</option>
                        </select>
                        <select
                            value={method}
                            onChange={(event) => {
                                setMethod(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                        >
                            <option value="">Semua metode</option>
                            <option value="cash">Tunai</option>
                            <option value="transfer">Transfer Bank</option>
                            <option value="qris">QRIS</option>
                            <option value="card">Kartu</option>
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
                        {(from || to || search || status || method) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setFrom('');
                                    setTo('');
                                    setSearch('');
                                    setSearchInput('');
                                    setStatus('');
                                    setMethod('');
                                    setPage(1);
                                }}
                                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800"
                            >
                                Reset filter
                            </button>
                        )}
                        <span className="ml-auto text-xs font-medium text-slate-500">{meta.total} transaksi</span>
                    </div>
                </div>

                {loading ? (
                    <PageLoader label="Memuat transaksi penjualan..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : sales.length === 0 ? (
                    <EmptyState
                        title="Belum ada transaksi"
                        description="Transaksi dari kasir akan muncul di sini."
                        icon={ReceiptText}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[980px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">Invoice</th>
                                        <th className="px-4 py-3">Tanggal</th>
                                        <th className="px-4 py-3">Pelanggan</th>
                                        <th className="px-4 py-3">Kasir</th>
                                        <th className="px-4 py-3">Metode</th>
                                        <th className="px-4 py-3 text-center">Item</th>
                                        <th className="px-4 py-3 text-right">Total</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {sales.map((sale) => (
                                        <tr key={sale.id} className="transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openDetail(sale)}
                                                    className="text-xs font-bold text-slate-800 hover:text-emerald-700"
                                                >
                                                    {sale.invoice_number}
                                                </button>
                                                <p className="mt-0.5 text-[10px] text-slate-400">{formatDateTime(sale.sale_date)}</p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-500">{formatDateTime(sale.sale_date)}</td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600">{sale.customer?.name ?? 'Pelanggan Umum'}</td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600">{sale.user?.name ?? '-'}</td>
                                            <td className="px-4 py-3.5">
                                                <Badge>{paymentMethodLabel(sale.payment_method)}</Badge>
                                            </td>
                                            <td className="px-4 py-3.5 text-center text-xs font-semibold text-slate-700">
                                                {sale.details_count ?? '-'}
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-xs font-bold text-slate-800">
                                                {formatCurrency(sale.total)}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <StatusBadge status={sale.status} label={statusLabel(sale.status)} />
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => openDetail(sale)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                                        aria-label="Detail"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openReceipt(sale)}
                                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-700"
                                                        aria-label="Cetak struk"
                                                    >
                                                        <Printer className="h-4 w-4" />
                                                    </button>
                                                    {sale.status === 'completed' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setCancelTarget(sale)}
                                                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                                            aria-label="Batalkan"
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
                title="Detail Penjualan"
                subtitle={detail?.invoice_number}
                size="lg"
                footer={
                    detail && (
                        <>
                            <Button variant="secondary" onClick={() => setDetail(null)}>
                                Tutup
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => openReceipt(detail)}
                                icon={<Printer className="h-4 w-4" />}
                            >
                                Struk
                            </Button>
                            {detail.status === 'completed' && (
                                <Button
                                    variant="danger"
                                    onClick={() => setCancelTarget(detail)}
                                    icon={<Ban className="h-4 w-4" />}
                                >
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
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Pelanggan</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">
                                            {detail.customer?.name ?? 'Pelanggan Umum'}
                                        </p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Kasir</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">{detail.user?.name ?? '-'}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Pembayaran</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">
                                            {paymentMethodLabel(detail.payment_method)}
                                        </p>
                                    </div>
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

                                <div className="ml-auto max-w-xs space-y-1.5 text-xs">
                                    <div className="flex justify-between text-slate-500">
                                        <span>Subtotal</span>
                                        <span>{formatCurrency(detail.subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-slate-500">
                                        <span>Diskon</span>
                                        <span>-{formatCurrency(detail.discount)}</span>
                                    </div>
                                    <div className="flex justify-between text-slate-500">
                                        <span>Pajak</span>
                                        <span>{formatCurrency(detail.tax)}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                                        <span>Total</span>
                                        <span>{formatCurrency(detail.total)}</span>
                                    </div>
                                    <div className="flex justify-between text-slate-500">
                                        <span>Dibayar</span>
                                        <span>{formatCurrency(detail.paid)}</span>
                                    </div>
                                    <div className="flex justify-between text-slate-500">
                                        <span>Kembalian</span>
                                        <span>{formatCurrency(detail.change)}</span>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </Modal>

            <ReceiptModal open={receipt !== null} onClose={() => setReceipt(null)} sale={receipt} store={store} />

            <ConfirmDialog
                open={cancelTarget !== null}
                onClose={() => setCancelTarget(null)}
                onConfirm={cancelSale}
                loading={cancelling}
                title="Batalkan transaksi?"
                message={`Transaksi ${cancelTarget?.invoice_number ?? ''} akan dibatalkan dan stok produk akan dikembalikan. Tindakan ini tidak dapat dibatalkan.`}
                confirmLabel="Batalkan transaksi"
            />
        </div>
    );
}
