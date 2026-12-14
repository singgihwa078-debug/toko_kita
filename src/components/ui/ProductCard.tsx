import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageCheck, ShoppingCart } from 'lucide-react';
import ProductThumb from '@/components/ui/ProductThumb';
import Button from '@/components/ui/Button';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { cn, formatCurrency, formatNumber } from '@/lib/format';
import type { Product } from '@/types';

interface ProductCardProps {
    product: Product;
    className?: string;
}

export default function ProductCard({ product, className }: ProductCardProps) {
    const { addToCart } = useCart();
    const { notify } = useToast();
    const [adding, setAdding] = useState(false);
    const outOfStock = product.stock <= 0;

    const handleAdd = async () => {
        setAdding(true);

        try {
            const success = await addToCart(product.id, 1);
            notify(
                success ? `${product.name} ditambahkan ke keranjang.` : 'Gagal menambahkan produk ke keranjang.',
                success ? 'success' : 'error',
            );
        } finally {
            setAdding(false);
        }
    };

    return (
        <article
            className={cn(
                'group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5',
                className,
            )}
        >
            <Link to={`/shop/product/${product.id}`} className="relative block">
                <ProductThumb
                    product={product}
                    className="aspect-[4/3] w-full transition duration-300 group-hover:scale-[1.02]"
                    iconClassName="h-10 w-10"
                />
                <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
                    {product.category && (
                        <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-600 shadow-sm backdrop-blur">
                            {product.category.name}
                        </span>
                    )}
                    {product.is_low_stock && !outOfStock && (
                        <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                            Stok menipis
                        </span>
                    )}
                    {outOfStock && (
                        <span className="rounded-full bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                            Stok habis
                        </span>
                    )}
                </div>
            </Link>

            <div className="flex flex-1 flex-col p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{product.sku}</p>
                <Link to={`/shop/product/${product.id}`} className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition hover:text-emerald-700">
                    {product.name}
                </Link>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                    <PackageCheck className="h-3.5 w-3.5 text-emerald-600" />
                    {outOfStock ? 'Tidak tersedia' : `${formatNumber(product.stock)} ${product.unit} tersedia`}
                </p>
                <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Harga</p>
                        <p className="text-base font-extrabold tracking-tight text-slate-900">{formatCurrency(product.selling_price)}</p>
                    </div>
                    <Button
                        size="sm"
                        variant={outOfStock ? 'secondary' : 'primary'}
                        disabled={outOfStock}
                        loading={adding}
                        onClick={handleAdd}
                        icon={<ShoppingCart className="h-4 w-4" />}
                        aria-label={`Tambah ${product.name} ke keranjang`}
                    >
                        Beli
                    </Button>
                </div>
            </div>
        </article>
    );
}
