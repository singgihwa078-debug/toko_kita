import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    CheckCircle2,
    Clock3,
    CreditCard,
    MapPin,
    Package,
    Phone,
    ShoppingBag,
    Truck,
    XCircle,
} from 'lucide-react';
import { StatusBadge } from '@/components/ui/Badge';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import {
    cn,
    formatCurrency,
    formatDateTime,
    paymentMethodLabel,
    statusLabel,
} from '@/lib/format';
import type { Order } from '@/types';

export default function OrderStatusPage() {
    const { orderId } = useParams<{ orderId: string }>();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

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

    if (loading) {
        return <PageLoader label="Memuat status pesanan..." />;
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
        {
            title: 'Pesanan dibuat',
            description: 'Pesanan berhasil diterima dan menunggu pembayaran.',
            done: true,
            active: !isPaid && !isCancelled,
            icon: ShoppingBag,
        },
        {
            title: 'Pembayaran dikonfirmasi',
            description: isPaid ? `Dibayar via ${paymentMethodLabel(order.payment_method)}.` : 'Menunggu konfirmasi pembayaran.',
            done: isPaid,
            active: isPaid && order.status === 'processing',
            icon: CreditCard,
        },
        {
            title: 'Pesanan diproses',
            description: 'Tim toko menyiapkan dan mengemas pesananmu.',
            done: ['processing', 'shipped', 'completed'].includes(order.status),
            active: order.status === 'processing',
            icon: Package,
        },
        {
            title: 'Pesanan dikirim',
            description: 'Pesanan dalam perjalanan ke alamat tujuan.',
            done: ['shipped', 'completed'].includes(order.status),
            active: order.status === 'shipped',
            icon: Truck,
        },
        {
            title: 'Pesanan selesai',
            description: 'Pesanan diterima. Terima kasih telah berbelanja!',
            done: order.status === 'completed',
            active: order.status === 'completed',
            icon: CheckCircle2,
        },
    ];

    return (
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <Link to="/shop/orders" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-700">
                <ArrowLeft className="h-4 w-4" /> Riwayat pesanan
            </Link>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Status Pesanan</p>
                    <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">{order.order_number}</h1>
                    <p className="mt-1 text-xs text-slate-500">Dibuat {formatDateTime(order.placed_at)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <StatusBadge status={order.status} label={statusLabel(order.status)} />
                    <StatusBadge status={order.payment_status} label={statusLabel(order.payment_status)} />
                </div>
            </div>

            {isCancelled && (
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4">
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
                    <div>
                        <p className="text-sm font-bold text-rose-900">Pesanan dibatalkan</p>
                        <p className="mt-0.5 text-xs text-rose-900/70">Stok produk telah dikembalikan. Silakan buat pesanan baru jika masih membutuhkan produk ini.</p>
                    </div>
                </div>
            )}

            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
                <section className="card-surface p-5">
                    <h2 className="text-sm font-bold text-slate-900">Perjalanan Pesanan</h2>
                    <div className="mt-5">
                        {steps.map((step, index) => {
                            const Icon = step.icon;
                            const last = index === steps.length - 1;

                            return (
                                <div key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
                                    {!last && (
                                        <span
                                            className={cn(
                                                'absolute left-[17px] top-9 h-[calc(100%-24px)] w-0.5',
                                                step.done ? 'bg-emerald-500' : 'bg-slate-200',
                                            )}
                                        />
                                    )}
                                    <span
                                        className={cn(
                                            'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-4 ring-white',
                                            step.done
                                                ? 'bg-emerald-600 text-white'
                                                : step.active
                                                    ? 'bg-emerald-50 text-emerald-600 ring-emerald-50'
                                                    : 'bg-slate-100 text-slate-400',
                                        )}
                                    >
                                        <Icon className="h-4 w-4" />
                                    </span>
                                    <div className="pt-0.5">
                                        <p className={cn('text-sm font-bold', step.done || step.active ? 'text-slate-900' : 'text-slate-400')}>
                                            {step.title}
                                        </p>
                                        <p className={cn('mt-0.5 text-xs leading-relaxed', step.done || step.active ? 'text-slate-500' : 'text-slate-400')}>
                                            {step.description}
                                        </p>
                                        {step.active && !isCancelled && (
                                            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                                <Clock3 className="h-3 w-3" /> Status saat ini
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <aside className="space-y-4">
                    <div className="card-surface p-5">
                        <h2 className="text-sm font-bold text-slate-900">Alamat Pengiriman</h2>
                        <div className="mt-3 space-y-2.5 text-xs text-slate-600">
                            <p className="flex items-start gap-2">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                <span>{order.shipping_address}</span>
                            </p>
                            <p className="flex items-center gap-2">
                                <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                                <span>{order.phone}</span>
                            </p>
                        </div>
                        {order.notes && (
                            <div className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-800">
                                <span className="font-bold">Catatan: </span>{order.notes}
                            </div>
                        )}
                    </div>

                    <div className="card-surface p-5">
                        <h2 className="text-sm font-bold text-slate-900">Rincian Pembayaran</h2>
                        <div className="mt-3 space-y-2 text-xs">
                            <div className="flex justify-between text-slate-500">
                                <span>Metode</span>
                                <span className="font-semibold text-slate-700">{paymentMethodLabel(order.payment_method)}</span>
                            </div>
                            <div className="flex justify-between text-slate-500">
                                <span>Subtotal</span>
                                <span className="font-semibold text-slate-700">{formatCurrency(order.subtotal)}</span>
                            </div>
                            <div className="flex justify-between text-slate-500">
                                <span>Ongkir</span>
                                <span className="font-semibold text-slate-700">{order.shipping_cost > 0 ? formatCurrency(order.shipping_cost) : 'Gratis'}</span>
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                                <span className="text-sm font-bold text-slate-800">Total</span>
                                <span className="text-lg font-extrabold text-slate-900">{formatCurrency(order.total)}</span>
                            </div>
                        </div>
                        {!isPaid && !isCancelled && (
                            <Link
                                to={`/shop/payment/${order.id}`}
                                className="mt-4 flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white"
                            >
                                <CreditCard className="h-4 w-4" /> Bayar Sekarang
                            </Link>
                        )}
                        <Link
                            to={`/shop/orders/${order.id}`}
                            className="mt-2 flex h-11 items-center justify-center rounded-xl border border-slate-200 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                        >
                            Lihat Detail Pesanan
                        </Link>
                    </div>
                </aside>
            </div>
        </div>
    );
}
