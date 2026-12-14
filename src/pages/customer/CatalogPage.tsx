import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PackageSearch, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import ProductCard from '@/components/ui/ProductCard';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import { cn } from '@/lib/format';
import type { Category, Paginated, Product } from '@/types';

const sortOptions = [
    { value: 'newest', label: 'Terbaru' },
    { value: 'price_asc', label: 'Harga Terendah' },
    { value: 'price_desc', label: 'Harga Tertinggi' },
    { value: 'name', label: 'Nama A-Z' },
];

export default function CatalogPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '');
    const [search, setSearch] = useState(searchParams.get('q') ?? '');
    const [categoryId, setCategoryId] = useState(searchParams.get('category') ?? '');
    const [sort, setSort] = useState('newest');
    const [inStock, setInStock] = useState(false);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get<{ data: Category[] }>('/customer/catalog/categories')
            .then((response) => setCategories(response.data.data))
            .catch(() => undefined);
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Product>>('/customer/catalog', {
                params: {
                    search: search || undefined,
                    category_id: categoryId || undefined,
                    sort,
                    in_stock: inStock ? 1 : undefined,
                    page,
                    per_page: 12,
                },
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
    }, [search, categoryId, sort, inStock, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const applySearch = (event: React.FormEvent) => {
        event.preventDefault();
        setSearch(searchInput.trim());
        setPage(1);

        const params = new URLSearchParams(searchParams);

        if (searchInput.trim()) {
            params.set('q', searchInput.trim());
        } else {
            params.delete('q');
        }

        setSearchParams(params, { replace: true });
    };

    const selectCategory = (id: string) => {
        setCategoryId(id);
        setPage(1);

        const params = new URLSearchParams(searchParams);

        if (id) {
            params.set('category', id);
        } else {
            params.delete('category');
        }

        setSearchParams(params, { replace: true });
    };

    const activeCategory = categories.find((category) => String(category.id) === categoryId);
    const hasFilters = Boolean(search || categoryId || inStock);

    return (
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-emerald-900 px-6 py-10 text-white sm:px-10">
                <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-emerald-500/20 blur-3xl" />
                <div className="relative max-w-2xl">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                        <Sparkles className="h-3.5 w-3.5" /> Katalog NexaStore
                    </span>
                    <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                        {activeCategory ? activeCategory.name : 'Semua Produk'}
                    </h1>
                    <p className="mt-2 max-w-xl text-sm text-slate-300">
                        {activeCategory?.description ??
                            'Jelajahi koleksi lengkap kebutuhan harian dengan harga terbaik dan stok yang selalu diperbarui.'}
                    </p>
                </div>
            </div>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                    <form onSubmit={applySearch} className="flex-1">
                        <div className="relative">
                            <PackageSearch className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                value={searchInput}
                                onChange={(event) => setSearchInput(event.target.value)}
                                placeholder="Cari nama produk, SKU, atau deskripsi..."
                                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-11 pr-4 text-sm text-slate-800 transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                            />
                        </div>
                    </form>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            <SlidersHorizontal className="h-3.5 w-3.5" /> Urutkan
                        </span>
                        <select
                            value={sort}
                            onChange={(event) => {
                                setSort(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:outline-none"
                        >
                            {sortOptions.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600">
                            <input
                                type="checkbox"
                                checked={inStock}
                                onChange={(event) => {
                                    setInStock(event.target.checked);
                                    setPage(1);
                                }}
                                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            Stok tersedia
                        </label>
                    </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                        type="button"
                        onClick={() => selectCategory('')}
                        className={cn(
                            'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                            categoryId === '' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                        )}
                    >
                        Semua
                    </button>
                    {categories.map((category) => (
                        <button
                            key={category.id}
                            type="button"
                            onClick={() => selectCategory(String(category.id))}
                            className={cn(
                                'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                                categoryId === String(category.id) ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                            )}
                        >
                            {category.name}
                            <span className="ml-1.5 text-[10px] opacity-70">{category.products_count ?? 0}</span>
                        </button>
                    ))}
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearchInput('');
                                setSearch('');
                                setCategoryId('');
                                setInStock(false);
                                setPage(1);
                                setSearchParams({}, { replace: true });
                            }}
                            className="ml-auto flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700"
                        >
                            <X className="h-3.5 w-3.5" /> Reset filter
                        </button>
                    )}
                </div>
            </div>

            <div className="mt-5 flex items-center justify-between">
                <p className="text-xs text-slate-500">
                    Menampilkan <span className="font-bold text-slate-700">{meta.total}</span> produk
                    {search && <> untuk pencarian “<span className="font-bold text-slate-700">{search}</span>”</>}
                </p>
                {activeCategory && (
                    <Link to={`/shop/category/${activeCategory.id}`} className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
                        Lihat halaman kategori
                    </Link>
                )}
            </div>

            {loading ? (
                <PageLoader label="Memuat katalog produk..." />
            ) : error ? (
                <ErrorState message={error} onRetry={load} />
            ) : products.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-slate-200 bg-white">
                    <EmptyState
                        title="Produk tidak ditemukan"
                        description="Coba kata kunci lain atau reset filter untuk melihat semua produk."
                        icon={PackageSearch}
                    />
                </div>
            ) : (
                <>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
                            onPageChange={(nextPage) => {
                                setPage(nextPage);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                        />
                    </div>
                </>
            )}
        </div>
    );
}
