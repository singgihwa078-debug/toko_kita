import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, PackageSearch, Search } from 'lucide-react';
import ProductCard from '@/components/ui/ProductCard';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import type { Category, Paginated, Product } from '@/types';

export default function SearchPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.get('q') ?? '';
    const [searchInput, setSearchInput] = useState(query);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        setSearchInput(query);
        setPage(1);
    }, [query]);

    useEffect(() => {
        api.get<{ data: Category[] }>('/customer/catalog/categories')
            .then((response) => setCategories(response.data.data.slice(0, 6)))
            .catch(() => undefined);
    }, []);

    const load = useCallback(async () => {
        if (!query) {
            setProducts([]);
            setMeta({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
            setLoading(false);

            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Product>>('/customer/catalog', {
                params: { search: query, page, per_page: 12 },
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
    }, [query, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const submit = (event: React.FormEvent) => {
        event.preventDefault();

        if (searchInput.trim()) {
            setSearchParams({ q: searchInput.trim() });
        } else {
            setSearchParams({});
        }
    };

    return (
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                    <Search className="h-3.5 w-3.5" /> Pencarian Produk
                </span>
                <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                    {query ? <>Hasil untuk “{query}”</> : 'Cari produk impianmu'}
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                    {query
                        ? `${meta.total} produk ditemukan. Gunakan kata kunci yang lebih spesifik untuk hasil terbaik.`
                        : 'Masukkan nama produk, SKU, atau kata kunci untuk mulai mencari.'}
                </p>
                <form onSubmit={submit} className="relative mt-5">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        placeholder="Cari produk..."
                        autoFocus
                        className="h-13 w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-12 pr-28 text-sm text-slate-800 shadow-lg shadow-slate-900/5 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                    />
                    <button
                        type="submit"
                        className="absolute right-2 top-1/2 flex h-10 -translate-y-1/2 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white transition hover:bg-emerald-700"
                    >
                        Cari <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                </form>
                {!query && categories.length > 0 && (
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                        {categories.map((category) => (
                            <Link
                                key={category.id}
                                to={`/shop/category/${category.id}`}
                                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-200 hover:text-emerald-700"
                            >
                                {category.name}
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            <div className="mt-10">
                {loading ? (
                    <PageLoader label="Mencari produk..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : !query ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60">
                        <EmptyState
                            title="Mulai pencarian"
                            description="Ketik kata kunci di atas untuk menemukan produk yang kamu butuhkan."
                            icon={PackageSearch}
                        />
                    </div>
                ) : products.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white">
                        <EmptyState
                            title="Produk tidak ditemukan"
                            description={`Tidak ada produk yang cocok dengan “${query}”. Coba kata kunci lain atau jelajahi katalog.`}
                            icon={PackageSearch}
                            action={<Link to="/shop/catalog" className="inline-flex h-10 items-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white">Buka Katalog</Link>}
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
