import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    CalendarDays,
    CreditCard,
    MapPin,
    Phone,
    ReceiptText,
    ShoppingBag,
    Truck,
    XCircle,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import { ConfirmDialog } from '@/components/ui/Modal';
import api, { getErrorMessage } from '@/lib/api';
import { formatCurrency, formatDateTime, paymentMethodLabel, statusLabel } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Order } from '@/types';

export default function OrderDetailPage() {
    const { orderId } = useParams<{ orderId: string }>();
    const { notify } = useToast();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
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
        return <PageLoader label="Memuat detail pesanan..." />;
    }

    if (error || !order) {
        return (
            <div className="mx-auto w-full max-w-3xl px-4 py-16">
                <ErrorState message={error} onRetry={load} />
            </div>
        );
    }

    const canCancel = order.status === 'pending' && order.payment_status !== 'paid';
    const canPay = order.payment_status !== 'paid' && order.status !== 'cancelled';
    const paidPayment = order.payments?.find((payment) => payment.status === 'paid');

    return (
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <Link to="/shop/orders" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-700">
                <ArrowLeft className="h-4 w-4" /> Riwayat pesanan
            </Link>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Detail Pesanan</p>
                    <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">{order.order_number}</h1>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5" /> {formatDateTime(order.placed_at)}
                    </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                    <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={order.status} label={statusLabel(order.status)} />
                        <StatusBadge status={order.payment_status} label={statusLabel(order.payment_status)} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {canPay && (
                            <Link
                                to={`/shop/payment/${order.id}`}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-[11px] font-bold text-white"
                            >
                                <CreditCard className="h-3.5 w-3.5" /> Bayar Sekarang
                            </Link>
                        )}
                        <Link
                            to={`/shop/orders/${order.id}/status`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                        >
                            <Truck className="h-3.5 w-3.5" /> Lacak Status
                        </Link>
                        {canCancel && (
                            <Button variant="ghost" size="sm" onClick={() => setCancelOpen(true)} icon={<XCircle className="h-3.5 w-3.5" />}>
                                Batalkan
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
                <div className="space-y-5">
                    <section className="card-surface overflow-hidden">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <h2 className="text-sm font-bold text-slate-900">Produk Dipesan</h2>
                            <span className="text-xs text-slate-500">{order.details?.length ?? 0} item</span>
                        </div>
                        <div className="divide-y divide-slate-50">
                            {(order.details ?? []).map((detail) => (
                                <div key={detail.id} className="flex items-center gap-4 px-5 py-4">
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                        <ShoppingBag className="h-5 w-5" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold text-slate-800">{detail.product_name}</p>
                                        <p className="mt-0.5 text-[11px] text-slate-500">
                                            {detail.sku} · {detail.quantity} × {formatCurrency(detail.unit_price)}
                                        </p>
                                    </div>
                                    <p className="shrink-0 text-sm font-extrabold text-slate-900">{formatCurrency(detail.subtotal)}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="card-surface p-5">
                        <h2 className="text-sm font-bold text-slate-900">Informasi Pengiriman</h2>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div className="rounded-xl bg-slate-50 p-4">
                                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                    <MapPin className="h-3.5 w-3.5" /> Alamat
                                </p>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{order.shipping_address}</p>
                            </div>
                            <div className="rounded-xl bg-slate-50 p-4">
                                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                    <Phone className="h-3.5 w-3.5" /> Kontak
                                </p>
                                <p className="mt-1.5 text-xs text-slate-700">{order.phone}</p>
                                {order.notes && (
                                    <p className="mt-2 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                                        <span className="font-bold text-slate-600">Catatan: </span>{order.notes}
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>
                </div>

                <aside className="space-y-4">
                    <section className="card-surface p-5">
                        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <ReceiptText className="h-4 w-4 text-emerald-600" /> Ringkasan Pembayaran
                        </h2>
                        <div className="mt-4 space-y-2.5 text-xs">
                            <div className="flex justify-between text-slate-500">
                                <span>Subtotal</span>
                                <span className="font-semibold text-slate-700">{formatCurrency(order.subtotal)}</span>
                            </div>
                            <div className="flex justify-between text-slate-500">
                                <span>Ongkos kirim</span>
                                <span className="font-semibold text-slate-700">{order.shipping_cost > 0 ? formatCurrency(order.shipping_cost) : 'Gratis'}</span>
                            </div>
                            <div className="flex justify-between text-slate-500">
                                <span>Diskon</span>
                                <span className="font-semibold text-slate-700">-{formatCurrency(order.discount)}</span>
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                                <span className="text-sm font-bold text-slate-800">Total</span>
                                <span className="text-xl font-extrabold text-slate-900">{formatCurrency(order.total)}</span>
                            </div>
                        </div>
                        <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-xs">
                            <div className="flex justify-between text-slate-500">
                                <span>Metode</span>
                                <span className="font-semibold text-slate-700">{paymentMethodLabel(order.payment_method)}</span>
                            </div>
                            {paidPayment && (
                                <>
                                    <div className="mt-1.5 flex justify-between text-slate-500">
                                        <span>Referensi</span>
                                        <span className="font-semibold text-slate-700">{paidPayment.reference}</span>
                                    </div>
                                    <div className="mt-1.5 flex justify-between text-slate-500">
                                        <span>Dibayar</span>
                                        <span className="font-semibold text-slate-700">{formatDateTime(paidPayment.paid_at)}</span>
                                    </div>
                                </>
                            )}
                        </div>
                    </section>

                    <Link to="/shop/catalog" className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100">
                        <ShoppingBag className="h-4 w-4" /> Belanja lagi
                    </Link>
                </aside>
            </div>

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
