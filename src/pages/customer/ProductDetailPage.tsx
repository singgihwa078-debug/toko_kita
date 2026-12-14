import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Check,
    ChevronRight,
    Minus,
    Package,
    Plus,
    ShieldCheck,
    ShoppingCart,
    Truck,
    Zap,
} from 'lucide-react';
import ProductCard from '@/components/ui/ProductCard';
import Button from '@/components/ui/Button';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import { cn, formatCurrency, formatNumber, productGradient } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import type { Product } from '@/types';

interface ProductDetailResponse {
    data: Product;
    related_products: Product[];
}

export default function ProductDetailPage() {
    const { productId } = useParams<{ productId: string }>();
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { notify } = useToast();
    const [product, setProduct] = useState<Product | null>(null);
    const [related, setRelated] = useState<Product[]>([]);
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [adding, setAdding] = useState(false);
    const [buying, setBuying] = useState(false);

    const load = useCallback(async () => {
        if (!productId) {
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await api.get<ProductDetailResponse>(`/customer/catalog/${productId}`);
            setProduct(response.data.data);
            setRelated(response.data.related_products ?? []);
            setQuantity(1);
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, [productId]);

    useEffect(() => {
        void load();
    }, [load]);

    const add = async (redirect: boolean) => {
        if (!product) {
            return;
        }

        if (redirect) {
            setBuying(true);
        } else {
            setAdding(true);
        }

        try {
            const success = await addToCart(product.id, quantity);

            if (!success) {
                notify('Gagal menambahkan produk ke keranjang.', 'error');

                return;
            }

            notify(`${quantity} × ${product.name} ditambahkan ke keranjang.`);

            if (redirect) {
                navigate('/shop/cart');
            }
        } finally {
            setAdding(false);
            setBuying(false);
        }
    };

    if (loading) {
        return <PageLoader label="Memuat detail produk..." />;
    }

    if (error || !product) {
        return (
            <div className="mx-auto w-full max-w-3xl px-4 py-16">
                <ErrorState message={error || 'Produk tidak ditemukan.'} onRetry={load} />
                <div className="mt-4 text-center">
                    <Link to="/shop/catalog" className="text-sm font-bold text-emerald-700 hover:text-emerald-800">
                        Kembali ke katalog
                    </Link>
                </div>
            </div>
        );
    }

    const maxQuantity = Math.max(product.stock, 1);
    const outOfStock = product.stock <= 0;

    return (
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <nav className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                <Link to="/shop" className="transition hover:text-emerald-700">Beranda</Link>
                <ChevronRight className="h-3 w-3" />
                <Link to="/shop/catalog" className="transition hover:text-emerald-700">Katalog</Link>
                {product.category && (
                    <>
                        <ChevronRight className="h-3 w-3" />
                        <Link to={`/shop/category/${product.category.id}`} className="transition hover:text-emerald-700">
                            {product.category.name}
                        </Link>
                    </>
                )}
                <ChevronRight className="h-3 w-3" />
                <span className="truncate text-slate-600">{product.name}</span>
            </nav>

            <div className="mt-5 grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
                <div>
                    <div className={cn('relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br', productGradient(product.category?.color))}>
                        {product.image ? (
                            <img src={product.image} alt={product.name} className="aspect-square w-full object-cover" />
                        ) : (
                            <div className="flex aspect-square w-full items-center justify-center">
                                <Package className="h-28 w-28 opacity-40" />
                            </div>
                        )}
                        <div className="absolute left-4 top-4 flex flex-col gap-2">
                            {product.category && (
                                <span className="rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 shadow-sm backdrop-blur">
                                    {product.category.name}
                                </span>
                            )}
                            {outOfStock ? (
                                <span className="rounded-full bg-rose-600 px-3 py-1.5 text-[10px] font-bold text-white">Stok habis</span>
                            ) : product.is_low_stock ? (
                                <span className="rounded-full bg-amber-500 px-3 py-1.5 text-[10px] font-bold text-white">Stok menipis</span>
                            ) : (
                                <span className="rounded-full bg-emerald-600 px-3 py-1.5 text-[10px] font-bold text-white">Tersedia</span>
                            )}
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-3">
                        {[
                            { icon: Truck, title: 'Pengiriman cepat', text: 'Diproses hari ini' },
                            { icon: ShieldCheck, title: 'Pembayaran aman', text: 'Transaksi terlindungi' },
                            { icon: Zap, title: 'Stok real-time', text: 'Selalu diperbarui' },
                        ].map((item) => {
                            const Icon = item.icon;

                            return (
                                <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm">
                                    <Icon className="mx-auto h-5 w-5 text-emerald-600" />
                                    <p className="mt-1.5 text-[10px] font-bold text-slate-700">{item.title}</p>
                                    <p className="text-[9px] text-slate-400">{item.text}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">{product.sku}</p>
                    <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-slate-900">{product.name}</h1>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold', outOfStock ? 'bg-rose-50 text-rose-700' : product.is_low_stock ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700')}>
                            <Check className="h-3 w-3" />
                            {outOfStock ? 'Stok habis' : `${formatNumber(product.stock)} ${product.unit} tersedia`}
                        </span>
                        <span>Stok minimum: {product.min_stock}</span>
                    </div>

                    <div className="mt-5 rounded-2xl bg-slate-50 px-5 py-4">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Harga</p>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">{formatCurrency(product.selling_price)}</p>
                        <p className="mt-1 text-[11px] text-slate-500">Harga sudah termasuk pajak sesuai ketentuan toko.</p>
                    </div>

                    <p className="mt-5 text-sm leading-relaxed text-slate-600">
                        {product.description || 'Produk pilihan dari NexaStore dengan kualitas terbaik untuk kebutuhan harian Anda.'}
                    </p>

                    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center rounded-xl border border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                                    disabled={outOfStock || quantity <= 1}
                                    className="flex h-10 w-10 items-center justify-center text-slate-500 transition hover:bg-slate-50 disabled:opacity-30"
                                    aria-label="Kurangi jumlah"
                                >
                                    <Minus className="h-4 w-4" />
                                </button>
                                <span className="w-10 text-center text-sm font-bold text-slate-800">{quantity}</span>
                                <button
                                    type="button"
                                    onClick={() => setQuantity((current) => Math.min(maxQuantity, current + 1))}
                                    disabled={outOfStock || quantity >= maxQuantity}
                                    className="flex h-10 w-10 items-center justify-center text-slate-500 transition hover:bg-slate-50 disabled:opacity-30"
                                    aria-label="Tambah jumlah"
                                >
                                    <Plus className="h-4 w-4" />
                                </button>
                            </div>
                            <p className="text-xs text-slate-500">
                                Subtotal: <span className="font-bold text-slate-800">{formatCurrency(product.selling_price * quantity)}</span>
                            </p>
                        </div>
                        <div className="mt-4 grid gap-2 sm:grid-cols-2">
                            <Button
                                variant="secondary"
                                size="lg"
                                disabled={outOfStock}
                                loading={adding}
                                onClick={() => add(false)}
                                icon={<ShoppingCart className="h-4 w-4" />}
                            >
                                Masukkan Keranjang
                            </Button>
                            <Button
                                size="lg"
                                disabled={outOfStock}
                                loading={buying}
                                onClick={() => add(true)}
                                icon={<Zap className="h-4 w-4" />}
                            >
                                Beli Sekarang
                            </Button>
                        </div>
                        {outOfStock && (
                            <p className="mt-3 text-center text-xs font-semibold text-rose-600">
                                Produk sedang tidak tersedia. Silakan cek kembali nanti.
                            </p>
                        )}
                    </div>

                    <Link to="/shop/catalog" className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-700">
                        <ArrowLeft className="h-4 w-4" /> Lanjut jelajahi katalog
                    </Link>
                </div>
            </div>

            {related.length > 0 && (
                <section className="mt-14">
                    <div className="flex items-end justify-between gap-3">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Rekomendasi</p>
                            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Produk Serupa</h2>
                        </div>
                        {product.category && (
                            <Link to={`/shop/category/${product.category.id}`} className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
                                Lihat kategori
                            </Link>
                        )}
                    </div>
                    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {related.map((item) => (
                            <ProductCard key={item.id} product={item} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
