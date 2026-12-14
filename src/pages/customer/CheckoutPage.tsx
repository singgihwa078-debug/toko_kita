import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    ArrowRight,
    CreditCard,
    Landmark,
    MapPin,
    NotebookPen,
    Phone,
    QrCode,
    ShieldCheck,
    ShoppingBag,
    Truck,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import ProductThumb from '@/components/ui/ProductThumb';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import { Input, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { formatCurrency, formatNumber, paymentMethodLabel } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import type { CheckoutSummary, Order } from '@/types';

const paymentIcons = {
    transfer: Landmark,
    qris: QrCode,
    card: CreditCard,
};

export default function CheckoutPage() {
    const navigate = useNavigate();
    const { refreshCart } = useCart();
    const { notify } = useToast();
    const [data, setData] = useState<CheckoutSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [shippingAddress, setShippingAddress] = useState('');
    const [phone, setPhone] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('transfer');
    const [notes, setNotes] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [submitting, setSubmitting] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<CheckoutSummary>('/customer/checkout');
            setData(response.data);
            setShippingAddress(response.data.customer.address ?? '');
            setPhone(response.data.customer.phone ?? '');
            setPaymentMethod(response.data.payment_methods[0] ?? 'transfer');
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSubmitting(true);
        setErrors({});

        try {
            const response = await api.post<{ message: string; data: Order }>('/customer/checkout', {
                shipping_address: shippingAddress,
                phone,
                payment_method: paymentMethod,
                notes: notes || null,
            });
            notify(response.data.message);
            await refreshCart();
            navigate(`/shop/payment/${response.data.data.id}`);
        } catch (submitError) {
            setErrors(getFieldErrors(submitError));
            notify(getErrorMessage(submitError), 'error');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <PageLoader label="Menyiapkan checkout..." />;
    }

    if (error || !data) {
        return (
            <div className="mx-auto w-full max-w-3xl px-4 py-16">
                <ErrorState message={error} onRetry={load} />
            </div>
        );
    }

    if (!data.cart.items || data.cart.items.length === 0) {
        return (
            <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
                    <ShoppingBag className="h-8 w-8" />
                </span>
                <h1 className="mt-5 text-2xl font-extrabold text-slate-900">Keranjang masih kosong</h1>
                <p className="mt-2 text-sm text-slate-500">Tambahkan produk terlebih dahulu sebelum melakukan checkout.</p>
                <Link to="/shop/catalog" className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white">
                    <ShoppingBag className="h-4 w-4" /> Belanja Sekarang
                </Link>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <Link to="/shop/cart" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-700">
                <ArrowLeft className="h-4 w-4" /> Kembali ke keranjang
            </Link>
            <div className="mt-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Langkah terakhir</p>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Checkout Pesanan</h1>
                <p className="mt-1 text-sm text-slate-500">Periksa alamat pengiriman dan pilih metode pembayaran.</p>
            </div>

            <form onSubmit={submit} className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
                <div className="space-y-5">
                    <section className="card-surface p-5">
                        <div className="mb-4 flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <MapPin className="h-5 w-5" />
                            </span>
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">Alamat Pengiriman</h2>
                                <p className="text-xs text-slate-500">Pastikan alamat dan nomor telepon aktif.</p>
                            </div>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Nama Penerima"
                                name="name"
                                value={data.customer.name}
                                disabled
                                hint="Nama mengikuti profil akun."
                            />
                            <Input
                                label="Nomor Telepon"
                                name="phone"
                                required
                                value={phone}
                                onChange={(event) => setPhone(event.target.value)}
                                error={errors.phone}
                                icon={<Phone className="h-4 w-4" />}
                                placeholder="08xxxxxxxxxx"
                            />
                        </div>
                        <div className="mt-4">
                            <Textarea
                                label="Alamat Lengkap"
                                name="shipping_address"
                                required
                                value={shippingAddress}
                                onChange={(event) => setShippingAddress(event.target.value)}
                                error={errors.shipping_address}
                                placeholder="Jalan, nomor rumah, kelurahan, kecamatan, kota, kode pos..."
                            />
                        </div>
                        <div className="mt-4">
                            <Textarea
                                label="Catatan untuk Penjual"
                                name="notes"
                                value={notes}
                                onChange={(event) => setNotes(event.target.value)}
                                error={errors.notes}
                                placeholder="Contoh: titip di pos keamanan (opsional)..."
                            />
                        </div>
                    </section>

                    <section className="card-surface p-5">
                        <div className="mb-4 flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                                <CreditCard className="h-5 w-5" />
                            </span>
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">Metode Pembayaran</h2>
                                <p className="text-xs text-slate-500">Pilih preferensi. Channel final dipilih di halaman Duitku.</p>
                            </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                            {data.payment_methods.map((method) => {
                                const Icon = paymentIcons[method as keyof typeof paymentIcons] ?? CreditCard;
                                const selected = paymentMethod === method;

                                return (
                                    <button
                                        key={method}
                                        type="button"
                                        onClick={() => setPaymentMethod(method)}
                                        className={
                                            selected
                                                ? 'rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 p-4 text-left shadow-sm transition'
                                                : 'rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-300'
                                        }
                                    >
                                        <span className={selected ? 'flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white' : 'flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500'}>
                                            <Icon className="h-5 w-5" />
                                        </span>
                                        <p className="mt-3 text-xs font-bold text-slate-800">{paymentMethodLabel(method)}</p>
                                        <p className="mt-0.5 text-[10px] text-slate-500">
                                            {method === 'transfer' ? 'Transfer bank via Duitku' : method === 'qris' ? 'QRIS via Duitku' : 'Kartu via Duitku'}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>
                        {errors.payment_method && <p className="mt-2 text-xs font-medium text-rose-600">{errors.payment_method}</p>}
                    </section>

                    <section className="card-surface p-5">
                        <div className="mb-3 flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                <NotebookPen className="h-5 w-5" />
                            </span>
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">Ringkasan Item</h2>
                                <p className="text-xs text-slate-500">{formatNumber(data.summary.item_count)} item dalam pesanan ini.</p>
                            </div>
                        </div>
                        <div className="divide-y divide-slate-50">
                            {data.cart.items.map((item) => (
                                <div key={item.id} className="flex items-center gap-3 py-3">
                                    <ProductThumb product={item.product} className="h-12 w-12 shrink-0 rounded-xl" iconClassName="h-5 w-5" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-bold text-slate-800">{item.product.name}</p>
                                        <p className="text-[10px] text-slate-500">
                                            {item.quantity} × {formatCurrency(item.product.selling_price)}
                                        </p>
                                    </div>
                                    <p className="text-xs font-bold text-slate-800">{formatCurrency(item.line_subtotal)}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <aside className="h-fit space-y-4 lg:sticky lg:top-24">
                    <div className="card-surface p-5">
                        <h2 className="text-sm font-bold text-slate-900">Ringkasan Pembayaran</h2>
                        <div className="mt-4 space-y-2.5 text-xs">
                            <div className="flex justify-between text-slate-500">
                                <span>Subtotal</span>
                                <span className="font-semibold text-slate-700">{formatCurrency(data.summary.subtotal)}</span>
                            </div>
                            <div className="flex justify-between text-slate-500">
                                <span>Ongkos kirim</span>
                                <span className="font-semibold text-emerald-700">
                                    {data.summary.shipping_cost > 0 ? formatCurrency(data.summary.shipping_cost) : 'Gratis'}
                                </span>
                            </div>
                            <div className="flex justify-between text-slate-500">
                                <span>Diskon</span>
                                <span className="font-semibold text-slate-700">-{formatCurrency(data.summary.discount)}</span>
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                                <span className="text-sm font-bold text-slate-800">Total Bayar</span>
                                <span className="text-xl font-extrabold text-slate-900">{formatCurrency(data.summary.total)}</span>
                            </div>
                        </div>
                        <Button type="submit" size="lg" loading={submitting} className="mt-4 w-full" icon={<ArrowRight className="h-4 w-4" />}>
                            Buat Pesanan
                        </Button>
                        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[10px] text-slate-400">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Data transaksi diproses dengan aman
                        </p>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                            <Truck className="h-3.5 w-3.5" /> {data.shipping_note}
                        </p>
                        <p className="mt-1.5 text-[10px] leading-relaxed text-emerald-900/70">
                            Pesanan akan diproses setelah pembayaran dikonfirmasi. Status dapat dipantau di halaman pesanan.
                        </p>
                    </div>
                </aside>
            </form>
        </div>
    );
}
