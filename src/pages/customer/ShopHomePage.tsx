import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    Clock3,
    Headphones,
    Package,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Truck,
    Wallet,
} from 'lucide-react';
import ProductCard from '@/components/ui/ProductCard';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import { cn, formatCurrency, formatDateTime, formatNumber, productGradient, statusLabel } from '@/lib/format';
import type { CustomerHomeData } from '@/types';

const perks = [
    { icon: Truck, title: 'Gratis Ongkir', description: 'Belanja min. Rp500.000' },
    { icon: ShieldCheck, title: 'Pembayaran Aman', description: 'Transfer, QRIS, kartu' },
    { icon: Headphones, title: 'Bantuan Cepat', description: 'Senin–Sabtu, 08–21 WIB' },
    { icon: Clock3, title: 'Pengiriman Cepat', description: 'Diproses hari yang sama' },
];

export default function ShopHomePage() {
    const [data, setData] = useState<CustomerHomeData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<CustomerHomeData>('/customer/dashboard');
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
        return <PageLoader label="Menyiapkan etalase toko..." />;
    }

    if (error || !data) {
        return <ErrorState message={error} onRetry={load} />;
    }

    return (
        <div>
            <section className="relative overflow-hidden bg-gradient-to-br from-cream-100 via-cream-50 to-emerald-50">
                <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-amber-200/30 blur-3xl" />
                <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-20">
                    <div className="animate-fade-up">
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700 backdrop-blur">
                            <Sparkles className="h-3.5 w-3.5" />
                            Kebutuhan harian, kualitas premium
                        </span>
                        <h1 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
                            Belanja lebih <span className="text-emerald-600">cerdas</span>, hidup lebih mudah.
                        </h1>
                        <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
                            Temukan kebutuhan rumah, elektronik, dan gaya hidup pilihan dari {data.store.store_name}.
                            Harga bersahabat, stok selalu terbaru, dan pengiriman cepat.
                        </p>
                        <div className="mt-7 flex flex-wrap items-center gap-3">
                            <Link
                                to="/shop/catalog"
                                className="inline-flex h-12 items-center gap-2 rounded-2xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700"
                            >
                                Mulai Belanja <ArrowRight className="h-4 w-4" />
                            </Link>
                            <Link
                                to="/shop/orders"
                                className="inline-flex h-12 items-center gap-2 rounded-2xl border border-slate-300 bg-white/80 px-5 text-sm font-bold text-slate-700 backdrop-blur transition hover:border-slate-400 hover:bg-white"
                            >
                                <ShoppingBag className="h-4 w-4" /> Lacak Pesanan
                            </Link>
                        </div>
                        <div className="mt-8 grid max-w-md grid-cols-3 gap-3">
                            <div className="rounded-2xl border border-white/70 bg-white/70 px-4 py-3 backdrop-blur">
                                <p className="text-lg font-extrabold text-slate-900">{formatNumber(data.stats.total_orders)}</p>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Pesanan</p>
                            </div>
                            <div className="rounded-2xl border border-white/70 bg-white/70 px-4 py-3 backdrop-blur">
                                <p className="text-lg font-extrabold text-slate-900">{formatNumber(data.stats.active_orders)}</p>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Aktif</p>
                            </div>
                            <div className="rounded-2xl border border-white/70 bg-white/70 px-4 py-3 backdrop-blur">
                                <p className="text-lg font-extrabold text-slate-900">{formatCurrency(data.stats.total_spent)}</p>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Belanja</p>
                            </div>
                        </div>
                    </div>

                    <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-3 sm:gap-4">
                        {data.featured_products.slice(0, 4).map((product, index) => (
                            <Link
                                key={product.id}
                                to={`/shop/product/${product.id}`}
                                className={cn(
                                    'group overflow-hidden rounded-3xl border border-white/80 bg-white/90 p-3 shadow-xl shadow-emerald-900/5 backdrop-blur transition hover:-translate-y-1',
                                    index % 2 === 1 && 'translate-y-6',
                                )}
                            >
                                <div className={cn('flex aspect-square items-center justify-center rounded-2xl bg-gradient-to-br', productGradient(product.category?.color))}>
                                    <Package className="h-12 w-12 opacity-50 transition group-hover:scale-110" />
                                </div>
                                <div className="px-1 pb-1 pt-3">
                                    <p className="line-clamp-1 text-xs font-bold text-slate-800">{product.name}</p>
                                    <p className="mt-0.5 text-sm font-extrabold text-emerald-700">{formatCurrency(product.selling_price)}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            <section className="border-y border-slate-200/70 bg-white">
                <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-4 px-4 py-5 sm:px-6 lg:grid-cols-4 lg:px-8">
                    {perks.map((perk) => {
                        const Icon = perk.icon;

                        return (
                            <div key={perk.title} className="flex items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                    <Icon className="h-5 w-5" />
                                </span>
                                <div>
                                    <p className="text-xs font-bold text-slate-800">{perk.title}</p>
                                    <p className="text-[11px] text-slate-500">{perk.description}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            <div className="mx-auto w-full max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
                <section>
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Jelajahi</p>
                            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Belanja per Kategori</h2>
                            <p className="mt-1 text-sm text-slate-500">Pilih kategori favorit dan temukan produk yang kamu butuhkan.</p>
                        </div>
                        <Link to="/shop/catalog" className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 transition hover:text-emerald-800">
                            Semua Produk <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                        {data.categories.map((category) => (
                            <Link
                                key={category.id}
                                to={`/shop/category/${category.id}`}
                                className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                            >
                                <span className={cn('flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br', productGradient(category.color))}>
                                    <Package className="h-5 w-5" />
                                </span>
                                <p className="mt-3 line-clamp-1 text-xs font-bold text-slate-800 group-hover:text-emerald-700">{category.name}</p>
                                <p className="mt-0.5 text-[10px] text-slate-500">{category.products_count ?? 0} produk</p>
                            </Link>
                        ))}
                    </div>
                </section>

                <section>
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Pilihan Kami</p>
                            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Produk Terbaru</h2>
                            <p className="mt-1 text-sm text-slate-500">Produk segar dari rak kami, siap dikirim ke rumahmu.</p>
                        </div>
                        <Link to="/shop/catalog" className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 transition hover:text-emerald-800">
                            Lihat Semua <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {data.featured_products.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </section>

                <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                    <div className="overflow-hidden rounded-3xl bg-navy-900 p-7 text-white sm:p-9">
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">Pesanan Terakhir</p>
                        <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight">Lanjutkan dari yang terakhir</h2>
                        <p className="mt-1 text-sm text-slate-400">Pantau status pembayaran dan pengiriman pesananmu.</p>
                        <div className="mt-6 space-y-2.5">
                            {data.recent_orders.length === 0 ? (
                                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-6 text-center">
                                    <ShoppingBag className="mx-auto h-8 w-8 text-slate-500" />
                                    <p className="mt-2 text-sm font-semibold text-slate-300">Belum ada pesanan</p>
                                    <Link to="/shop/catalog" className="mt-3 inline-flex text-xs font-bold text-emerald-400 hover:text-emerald-300">
                                        Mulai belanja sekarang →
                                    </Link>
                                </div>
                            ) : (
                                data.recent_orders.slice(0, 3).map((order) => (
                                    <Link
                                        key={order.id}
                                        to={`/shop/orders/${order.id}`}
                                        className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition hover:border-emerald-400/30 hover:bg-white/10"
                                    >
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                                            <ShoppingBag className="h-4 w-4" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-bold text-white">{order.order_number}</p>
                                            <p className="text-[10px] text-slate-400">{formatDateTime(order.placed_at)}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs font-bold text-white">{formatCurrency(order.total)}</p>
                                            <p className="text-[10px] text-emerald-400">{statusLabel(order.status)}</p>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                        <Link to="/shop/orders" className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300">
                            Semua pesanan <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>

                    <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-7 sm:p-9">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
                            <Wallet className="h-6 w-6" />
                        </span>
                        <h2 className="mt-5 text-xl font-extrabold tracking-tight text-emerald-950">Belanja hemat, bayar fleksibel</h2>
                        <p className="mt-2 text-sm leading-relaxed text-emerald-900/70">
                            Pilih pembayaran transfer bank, QRIS, atau kartu debit/kredit. Semua transaksi diproses
                            dengan aman dan status pesanan dapat dilacak secara real-time.
                        </p>
                        <div className="mt-5 space-y-2.5">
                            {['Transfer bank tanpa biaya tambahan', 'QRIS untuk pembayaran instan', 'Kartu debit & kredit didukung'].map((item) => (
                                <p key={item} className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                                    <ShieldCheck className="h-4 w-4 text-emerald-600" /> {item}
                                </p>
                            ))}
                        </div>
                        <Link
                            to="/shop/catalog"
                            className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white transition hover:bg-emerald-800"
                        >
                            Mulai Belanja <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </section>

                <section>
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Riwayat</p>
                            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Pesanan Terakhir</h2>
                        </div>
                        <Link to="/shop/orders" className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 transition hover:text-emerald-800">
                            Riwayat Lengkap <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                    {data.recent_orders.length === 0 ? (
                        <div className="mt-5">
                            <EmptyState
                                title="Belum ada pesanan"
                                description="Yuk mulai belanja dan pesananmu akan muncul di sini."
                                icon={ShoppingBag}
                                action={<Link to="/shop/catalog" className="inline-flex h-10 items-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white">Lihat Katalog</Link>}
                            />
                        </div>
                    ) : (
                        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[720px] text-left">
                                    <thead>
                                        <tr className="border-b border-slate-100 bg-slate-50/60 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            <th className="px-5 py-3">Nomor Pesanan</th>
                                            <th className="px-4 py-3">Tanggal</th>
                                            <th className="px-4 py-3">Item</th>
                                            <th className="px-4 py-3">Total</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-5 py-3 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {data.recent_orders.map((order) => (
                                            <tr key={order.id} className="transition hover:bg-slate-50/60">
                                                <td className="px-5 py-3.5 text-xs font-bold text-slate-800">{order.order_number}</td>
                                                <td className="px-4 py-3.5 text-xs text-slate-500">{formatDateTime(order.placed_at)}</td>
                                                <td className="px-4 py-3.5 text-xs text-slate-500">{order.details?.length ?? 0} produk</td>
                                                <td className="px-4 py-3.5 text-xs font-bold text-slate-800">{formatCurrency(order.total)}</td>
                                                <td className="px-4 py-3.5">
                                                    <StatusBadge status={order.status} label={statusLabel(order.status)} />
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <Link to={`/shop/orders/${order.id}`} className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
                                                        Detail
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
