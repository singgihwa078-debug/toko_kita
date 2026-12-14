import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Package, PackageSearch, Sparkles } from 'lucide-react';
import ProductCard from '@/components/ui/ProductCard';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import { cn, productGradient } from '@/lib/format';
import type { Category, Paginated, Product } from '@/types';

export default function CategoryPage() {
    const { categoryId } = useParams<{ categoryId: string }>();
    const [category, setCategory] = useState<Category | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [page, setPage] = useState(1);
    const [sort, setSort] = useState('newest');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get<{ data: Category[] }>('/customer/catalog/categories')
            .then((response) => {
                setCategories(response.data.data);
                setCategory(response.data.data.find((item) => String(item.id) === categoryId) ?? null);
            })
            .catch(() => undefined);
    }, [categoryId]);

    useEffect(() => {
        setPage(1);
    }, [categoryId]);

    const load = useCallback(async () => {
        if (!categoryId) {
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Product>>('/customer/catalog', {
                params: { category_id: categoryId, sort, page, per_page: 12 },
            });
            setProducts(response.data.data);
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
    }, [categoryId, sort, page]);

    useEffect(() => {
        void load();
    }, [load]);

    return (
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <Link to="/shop/catalog" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-700">
                <ArrowLeft className="h-4 w-4" /> Kembali ke katalog
            </Link>

            <div className={cn('relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br p-7 sm:p-10', productGradient(category?.color))}>
                <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/30 blur-3xl" />
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/60 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] backdrop-blur">
                            <Sparkles className="h-3.5 w-3.5" /> Kategori
                        </span>
                        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                            {category?.name ?? 'Kategori Produk'}
                        </h1>
                        <p className="mt-2 max-w-xl text-sm text-slate-700/80">
                            {category?.description ?? 'Temukan produk pilihan pada kategori ini.'}
                        </p>
                        <p className="mt-3 text-xs font-bold text-slate-700/70">
                            {category?.products_count ?? meta.total} produk tersedia
                        </p>
                    </div>
                    <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white/70 shadow-sm backdrop-blur">
                        <Package className="h-9 w-9 opacity-60" />
                    </span>
                </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                    {categories.map((item) => (
                        <Link
                            key={item.id}
                            to={`/shop/category/${item.id}`}
                            className={cn(
                                'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                                String(item.id) === categoryId
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-emerald-700',
                            )}
                        >
                            {item.name}
                        </Link>
                    ))}
                </div>
                <select
                    value={sort}
                    onChange={(event) => {
                        setSort(event.target.value);
                        setPage(1);
                    }}
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm focus:outline-none"
                >
                    <option value="newest">Terbaru</option>
                    <option value="price_asc">Harga Terendah</option>
                    <option value="price_desc">Harga Tertinggi</option>
                    <option value="name">Nama A-Z</option>
                </select>
            </div>

            <div className="mt-5">
                {loading ? (
                    <PageLoader label="Memuat produk kategori..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : products.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white">
                        <EmptyState
                            title="Belum ada produk"
                            description="Kategori ini belum memiliki produk yang tersedia."
                            icon={PackageSearch}
                            action={<Link to="/shop/catalog" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white">Jelajahi Katalog <ArrowRight className="h-4 w-4" /></Link>}
                        />
                    </div>
                ) : (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {products.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                        <div className="mt-2 rounded-2xl border border-slate-200 bg-white">
                            <Pagination
                                currentPage={meta.current_page}
                                lastPage={meta.last_page}
                                total={meta.total}
                                from={meta.from}
                                to={meta.to}
                                onPageChange={setPage}
                            />
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
