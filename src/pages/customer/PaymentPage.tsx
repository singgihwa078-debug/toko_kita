import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    ClipboardCheck,
    Clock3,
    CreditCard,
    Package,
    RefreshCw,
    ShieldCheck,
    ShoppingBag,
    Truck,
    XCircle,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import { ConfirmDialog } from '@/components/ui/Modal';
import api, { getErrorMessage } from '@/lib/api';
import { formatCurrency, formatDateTime, statusLabel } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { DuitkuPaymentMethod, DuitkuTransaction, Order } from '@/types';

export default function PaymentPage() {
    const { orderId } = useParams<{ orderId: string }>();
    const { notify } = useToast();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [methods, setMethods] = useState<DuitkuPaymentMethod[]>([]);
    const [methodsLoading, setMethodsLoading] = useState(false);
    const [methodsError, setMethodsError] = useState('');
    const [method, setMethod] = useState('');
    const [paying, setPaying] = useState(false);
    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    const load = useCallback(async () => {
        if (!orderId) {
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await api.get<{ data: Order }>(`/customer/orders/${orderId}`);
            setOrder(response.data.data);
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, [orderId]);

    useEffect(() => {
        void load();
    }, [load]);

    const loadMethods = useCallback(async (id: number) => {
        setMethodsLoading(true);
        setMethodsError('');

        try {
            const response = await api.get<{ data: DuitkuPaymentMethod[] }>(`/customer/orders/${id}/payment-methods`);
            setMethods(response.data.data);
            setMethod((current) => {
                if (current && response.data.data.some((item) => item.code === current)) {
                    return current;
                }

                return response.data.data[0]?.code ?? '';
            });
        } catch (methodsLoadError) {
            setMethodsError(getErrorMessage(methodsLoadError));
        } finally {
            setMethodsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (order && order.payment_status !== 'paid' && order.status !== 'cancelled') {
            void loadMethods(order.id);
        }
    }, [order?.id, order?.payment_status, order?.status, loadMethods]);

    const pay = async () => {
        if (!order) {
            return;
        }

        if (!method) {
            notify('Pilih metode pembayaran terlebih dahulu.', 'error');

            return;
        }

        setPaying(true);

        try {
            const response = await api.post<{ message: string; data: DuitkuTransaction }>(
                `/customer/orders/${order.id}/duitku`,
                { payment_method: method },
            );
            notify(response.data.message);
            window.location.href = response.data.data.payment_url;
        } catch (payError) {
            notify(getErrorMessage(payError), 'error');
            setPaying(false);
        }
    };

    const cancel = async () => {
        if (!order) {
            return;
        }

        setCancelling(true);

        try {
            const response = await api.post<{ message: string; data: Order }>(`/customer/orders/${order.id}/cancel`);
            setOrder(response.data.data);
            notify(response.data.message);
            setCancelOpen(false);
        } catch (cancelError) {
            notify(getErrorMessage(cancelError), 'error');
        } finally {
            setCancelling(false);
        }
    };

    if (loading) {
        return <PageLoader label="Memuat pembayaran..." />;
    }

    if (error || !order) {
        return (
            <div className="mx-auto w-full max-w-3xl px-4 py-16">
                <ErrorState message={error} onRetry={load} />
            </div>
        );
    }

    const isPaid = order.payment_status === 'paid';
    const isCancelled = order.status === 'cancelled';
    const steps = [
        { label: 'Pesanan dibuat', done: true, icon: ClipboardCheck },
        { label: 'Pembayaran', done: isPaid, icon: CreditCard },
        { label: 'Diproses', done: ['processing', 'shipped', 'completed'].includes(order.status), icon: Package },
        { label: 'Dikirim / Selesai', done: ['shipped', 'completed'].includes(order.status), icon: Truck },
    ];

    return (
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <Link to="/shop/orders" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-700">
                <ArrowLeft className="h-4 w-4" /> Riwayat pesanan
            </Link>

            <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Pembayaran Pesanan</p>
                        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">{order.order_number}</h1>
                        <p className="mt-1 text-xs text-slate-500">Dibuat {formatDateTime(order.placed_at)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <StatusBadge status={order.status} label={statusLabel(order.status)} />
                        <StatusBadge status={order.payment_status} label={statusLabel(order.payment_status)} />
                    </div>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-4">
                    {steps.map((step, index) => {
                        const Icon = step.icon;

                        return (
                            <div key={step.label} className="relative rounded-2xl border border-slate-200 px-3.5 py-3">
                                <span className={step.done ? 'flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white' : 'flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-400'}>
                                    <Icon className="h-4 w-4" />
                                </span>
                                <p className={step.done ? 'mt-2 text-[11px] font-bold text-slate-800' : 'mt-2 text-[11px] font-semibold text-slate-400'}>{step.label}</p>
                                {index < steps.length - 1 && (
                                    <span className="absolute -right-2 top-6 hidden h-px w-4 bg-slate-200 sm:block" />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {isCancelled ? (
                <div className="mt-5 rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center">
                    <XCircle className="mx-auto h-12 w-12 text-rose-500" />
                    <h2 className="mt-3 text-xl font-extrabold text-rose-900">Pesanan dibatalkan</h2>
                    <p className="mt-1 text-sm text-rose-900/70">Pesanan ini telah dibatalkan. Stok produk sudah dikembalikan ke toko.</p>
                    <Link to="/shop/catalog" className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-bold text-white">
                        <ShoppingBag className="h-4 w-4" /> Belanja Lagi
                    </Link>
                </div>
            ) : isPaid ? (
                <div className="mt-5 rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-center">
                    <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                    <h2 className="mt-3 text-xl font-extrabold text-emerald-950">Pembayaran berhasil!</h2>
                    <p className="mt-1 text-sm text-emerald-900/70">
                        Terima kasih, pembayaran sebesar <span className="font-bold">{formatCurrency(order.total)}</span> telah diterima.
                        Pesanan sedang diproses oleh toko.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                        <Link to={`/shop/orders/${order.id}/status`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white">
                            <Truck className="h-4 w-4" /> Lacak Pesanan
                        </Link>
                        <Link to="/shop/orders" className="inline-flex h-11 items-center gap-2 rounded-xl border border-emerald-300 bg-white px-5 text-sm font-bold text-emerald-800">
                            Riwayat Pesanan
                        </Link>
                    </div>
                </div>
            ) : (
                <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
                    <div className="space-y-5">
                        <section className="card-surface p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900">Pilih Metode Pembayaran</h2>
                                    <p className="mt-0.5 text-xs text-slate-500">Pembayaran diproses aman oleh Duitku.</p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
                                    <ShieldCheck className="h-3.5 w-3.5" /> Duitku
                                </span>
                            </div>

                            {methodsLoading ? (
                                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                                    {[0, 1, 2].map((item) => (
                                        <div key={item} className="h-24 animate-pulse rounded-2xl bg-slate-100" />
                                    ))}
                                </div>
                            ) : methodsError ? (
                                <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4">
                                    <p className="text-xs font-semibold leading-relaxed text-rose-800">{methodsError}</p>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        className="mt-3"
                                        onClick={() => void loadMethods(order.id)}
                                        icon={<RefreshCw className="h-4 w-4" />}
                                    >
                                        Coba Lagi
                                    </Button>
                                </div>
                            ) : methods.length === 0 ? (
                                <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
                                    Tidak ada metode pembayaran yang tersedia untuk pesanan ini.
                                </p>
                            ) : (
                                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                                    {methods.map((item) => {
                                        const selected = method === item.code;

                                        return (
                                            <button
                                                key={item.code}
                                                type="button"
                                                onClick={() => setMethod(item.code)}
                                                className={
                                                    selected
                                                        ? 'rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 p-4 text-left transition'
                                                        : 'rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-300'
                                                }
                                            >
                                                <span className="flex h-10 items-center justify-start">
                                                    {item.image ? (
                                                        <img src={item.image} alt={item.name} className="h-8 max-w-[88px] object-contain" />
                                                    ) : (
                                                        <span className={selected ? 'flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white' : 'flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500'}>
                                                            <CreditCard className="h-5 w-5" />
                                                        </span>
                                                    )}
                                                </span>
                                                <p className="mt-3 text-xs font-bold text-slate-800">{item.name}</p>
                                                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{item.code}</p>
                                                <p className="mt-1 text-[10px] text-slate-400">
                                                    {item.fee > 0 ? `Biaya admin ${formatCurrency(item.fee)}` : 'Tanpa biaya admin'}
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        <section className="card-surface p-5">
                            <h2 className="text-sm font-bold text-slate-900">Instruksi Pembayaran</h2>
                            <div className="mt-4 space-y-3">
                                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-600">Total pembayaran</span>
                                        <span className="text-lg font-extrabold text-emerald-700">{formatCurrency(order.total)}</span>
                                    </div>
                                    <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                                        Biaya admin (jika ada) ditampilkan pada masing-masing metode dan ditagihkan oleh Duitku.
                                    </p>
                                </div>
                                <ul className="space-y-2 text-[11px] leading-relaxed text-slate-500">
                                    <li className="flex gap-2">
                                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                                        Tekan tombol bayar, lalu kamu akan diarahkan ke halaman pembayaran Duitku.
                                    </li>
                                    <li className="flex gap-2">
                                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                                        Selesaikan pembayaran sesuai channel yang dipilih (VA, QRIS, e-wallet, atau kartu).
                                    </li>
                                    <li className="flex gap-2">
                                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                                        Status pesanan diperbarui otomatis setelah Duitku mengirim notifikasi pembayaran.
                                    </li>
                                </ul>
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                                <Button variant="ghost" size="sm" onClick={() => setCancelOpen(true)}>
                                    Batalkan pesanan
                                </Button>
                                <Button
                                    size="lg"
                                    loading={paying}
                                    onClick={pay}
                                    disabled={!method || methodsLoading}
                                    icon={<ArrowRight className="h-4 w-4" />}
                                >
                                    Bayar dengan Duitku
                                </Button>
                            </div>
                            <p className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-slate-400">
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Pembayaran diproses secara aman oleh Duitku
                            </p>
                        </section>
                    </div>

                    <aside className="h-fit space-y-4 lg:sticky lg:top-24">
                        <div className="card-surface p-5">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-bold text-slate-900">Rincian Pesanan</h2>
                                <Badge>{order.details?.length ?? 0} item</Badge>
                            </div>
                            <div className="mt-3 divide-y divide-slate-50">
                                {(order.details ?? []).map((detail) => (
                                    <div key={detail.id} className="flex items-start justify-between gap-3 py-2.5">
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-semibold text-slate-700">{detail.product_name}</p>
                                            <p className="text-[10px] text-slate-400">{detail.quantity} × {formatCurrency(detail.unit_price)}</p>
                                        </div>
                                        <p className="shrink-0 text-xs font-bold text-slate-800">{formatCurrency(detail.subtotal)}</p>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
                                <div className="flex justify-between text-slate-500">
                                    <span>Subtotal</span>
                                    <span className="font-semibold text-slate-700">{formatCurrency(order.subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-slate-500">
                                    <span>Ongkir</span>
                                    <span className="font-semibold text-emerald-700">{order.shipping_cost > 0 ? formatCurrency(order.shipping_cost) : 'Gratis'}</span>
                                </div>
                                <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                                    <span className="text-sm font-bold text-slate-800">Total</span>
                                    <span className="text-lg font-extrabold text-slate-900">{formatCurrency(order.total)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
                            <p className="flex items-center gap-1.5 font-bold text-slate-700">
                                <Clock3 className="h-3.5 w-3.5 text-emerald-600" /> Status pesanan
                            </p>
                            <p className="mt-1.5 leading-relaxed">
                                Pesanan akan diproses setelah pembayaran terkonfirmasi. Kamu dapat memantau status di
                                halaman detail pesanan.
                            </p>
                        </div>
                    </aside>
                </div>
            )}

            <ConfirmDialog
                open={cancelOpen}
                onClose={() => setCancelOpen(false)}
                title="Batalkan Pesanan"
                message="Pesanan akan dibatalkan dan stok produk dikembalikan. Tindakan ini tidak dapat dibatalkan."
                confirmLabel="Ya, batalkan"
                loading={cancelling}
                onConfirm={cancel}
            />
        </div>
    );
}
