import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    Minus,
    Plus,
    ShoppingBag,
    ShoppingCart,
    Trash2,
    Truck,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import ProductThumb from '@/components/ui/ProductThumb';
import { ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState, PageLoader } from '@/components/ui/Feedback';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { formatCurrency, formatNumber } from '@/lib/format';

export default function CartPage() {
    const { cart, summary, loading, updateItem, removeItem, clearCart } = useCart();
    const { notify } = useToast();
    const [busyItem, setBusyItem] = useState<number | null>(null);
    const [clearOpen, setClearOpen] = useState(false);
    const [clearing, setClearing] = useState(false);

    const items = cart?.items ?? [];

    const changeQuantity = async (itemId: number, quantity: number, max: number) => {
        if (quantity < 1 || quantity > max) {
            return;
        }

        setBusyItem(itemId);

        try {
            const success = await updateItem(itemId, quantity);

            if (!success) {
                notify('Gagal memperbarui jumlah. Periksa stok produk.', 'error');
            }
        } finally {
            setBusyItem(null);
        }
    };

    const remove = async (itemId: number) => {
        setBusyItem(itemId);

        try {
            const success = await removeItem(itemId);
            notify(success ? 'Produk dihapus dari keranjang.' : 'Gagal menghapus produk.', success ? 'success' : 'error');
        } finally {
            setBusyItem(null);
        }
    };

    const clear = async () => {
        setClearing(true);

        try {
            const success = await clearCart();
            notify(success ? 'Keranjang berhasil dikosongkan.' : 'Gagal mengosongkan keranjang.', success ? 'success' : 'error');
            setClearOpen(false);
        } finally {
            setClearing(false);
        }
    };

    if (loading && !cart) {
        return <PageLoader label="Memuat keranjang..." />;
    }

    return (
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Belanja</p>
                    <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Keranjang Belanja</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        {items.length === 0 ? 'Keranjangmu masih kosong.' : `${formatNumber(summary.item_count)} item siap dibayar.`}
                    </p>
                </div>
                <Link to="/shop/catalog" className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800">
                    <ArrowRight className="h-4 w-4 rotate-180" /> Lanjut belanja
                </Link>
            </div>

            {items.length === 0 ? (
                <div className="mt-6 rounded-3xl border border-slate-200 bg-white">
                    <EmptyState
                        title="Keranjang masih kosong"
                        description="Yuk pilih produk favoritmu dan mulai belanja."
                        icon={ShoppingCart}
                        action={
                            <Link to="/shop/catalog" className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white">
                                <ShoppingBag className="h-4 w-4" /> Jelajahi Katalog
                            </Link>
                        }
                    />
                </div>
            ) : (
                <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
                    <div className="space-y-3">
                        {items.map((item) => {
                            const busy = busyItem === item.id;
                            const maxStock = item.product.stock;

                            return (
                                <div key={item.id} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                                    <Link to={`/shop/product/${item.product_id}`} className="shrink-0">
                                        <ProductThumb product={item.product} className="h-24 w-24 rounded-xl sm:h-28 sm:w-28" iconClassName="h-8 w-8" />
                                    </Link>
                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                {item.product.category && (
                                                    <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-600">{item.product.category.name}</p>
                                                )}
                                                <Link to={`/shop/product/${item.product_id}`} className="mt-0.5 line-clamp-2 text-sm font-bold text-slate-900 hover:text-emerald-700">
                                                    {item.product.name}
                                                </Link>
                                                <p className="mt-0.5 text-[10px] text-slate-400">{item.product.sku}</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => remove(item.id)}
                                                disabled={busy}
                                                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                                                aria-label="Hapus produk"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                                            <div>
                                                <p className="text-sm font-extrabold text-slate-900">{formatCurrency(item.product.selling_price)}</p>
                                                <p className="text-[10px] text-slate-500">Stok tersedia {formatNumber(maxStock)}</p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <div className="flex items-center rounded-xl border border-slate-200">
                                                    <button
                                                        type="button"
                                                        onClick={() => changeQuantity(item.id, item.quantity - 1, maxStock)}
                                                        disabled={busy || item.quantity <= 1}
                                                        className="flex h-9 w-9 items-center justify-center text-slate-500 transition hover:bg-slate-50 disabled:opacity-30"
                                                        aria-label="Kurangi jumlah"
                                                    >
                                                        <Minus className="h-3.5 w-3.5" />
                                                    </button>
                                                    <span className="w-9 text-center text-xs font-bold text-slate-800">{item.quantity}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => changeQuantity(item.id, item.quantity + 1, maxStock)}
                                                        disabled={busy || item.quantity >= maxStock}
                                                        className="flex h-9 w-9 items-center justify-center text-slate-500 transition hover:bg-slate-50 disabled:opacity-30"
                                                        aria-label="Tambah jumlah"
                                                    >
                                                        <Plus className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                                <p className="min-w-24 text-right text-sm font-extrabold text-emerald-700">
                                                    {formatCurrency(item.line_subtotal)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
                            <button
                                type="button"
                                onClick={() => setClearOpen(true)}
                                className="flex items-center gap-1.5 text-xs font-bold text-rose-600 transition hover:text-rose-700"
                            >
                                <Trash2 className="h-3.5 w-3.5" /> Kosongkan keranjang
                            </button>
                            <Link to="/shop/catalog" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
                                Tambah produk lain
                            </Link>
                        </div>
                    </div>

                    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
                        <h2 className="text-sm font-bold text-slate-900">Ringkasan Belanja</h2>
                        <div className="mt-4 space-y-2.5 text-xs">
                            <div className="flex items-center justify-between text-slate-500">
                                <span>Subtotal ({formatNumber(summary.item_count)} item)</span>
                                <span className="font-semibold text-slate-700">{formatCurrency(summary.subtotal)}</span>
                            </div>
                            <div className="flex items-center justify-between text-slate-500">
                                <span>Ongkos kirim</span>
                                <span className="font-semibold text-emerald-700">
                                    {summary.shipping_cost > 0 ? formatCurrency(summary.shipping_cost) : 'Gratis'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-slate-500">
                                <span>Diskon</span>
                                <span className="font-semibold text-slate-700">-{formatCurrency(summary.discount)}</span>
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                                <span className="font-bold text-slate-800">Total</span>
                                <span className="text-lg font-extrabold text-slate-900">{formatCurrency(summary.total)}</span>
                            </div>
                        </div>

                        <div className="mt-4 rounded-xl bg-emerald-50 px-3.5 py-3">
                            <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                                <Truck className="h-3.5 w-3.5" /> Gratis ongkir
                            </p>
                            <p className="mt-1 text-[10px] leading-relaxed text-emerald-900/70">
                                Gratis ongkir untuk pembelian minimal Rp500.000. Ongkos kirim dihitung otomatis saat checkout.
                            </p>
                        </div>

                        <Link
                            to="/shop/checkout"
                            className="mt-4 flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
                        >
                            Lanjut ke Checkout <ArrowRight className="h-4 w-4" />
                        </Link>
                        <p className="mt-3 text-center text-[10px] text-slate-400">
                            Pembayaran aman melalui transfer, QRIS, atau kartu.
                        </p>
                    </aside>
                </div>
            )}

            <ConfirmDialog
                open={clearOpen}
                onClose={() => setClearOpen(false)}
                title="Kosongkan Keranjang"
                message="Semua produk dalam keranjang akan dihapus. Tindakan ini tidak dapat dibatalkan."
                confirmLabel="Ya, kosongkan"
                loading={clearing}
                onConfirm={clear}
            />
        </div>
    );
}
