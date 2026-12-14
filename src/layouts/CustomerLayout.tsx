import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
    ChevronDown,
    ClipboardList,
    Home,
    LogOut,
    MapPin,
    Menu,
    Package,
    Search,
    ShoppingBag,
    ShoppingCart,
    Sparkles,
    Store,
    User,
    UserRound,
    X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import api from '@/lib/api';
import { cn, initials } from '@/lib/format';
import type { Category, StoreSetting } from '@/types';

const navLinks = [
    { label: 'Beranda', to: '/shop', icon: Home },
    { label: 'Katalog', to: '/shop/catalog', icon: Package },
    { label: 'Pesanan Saya', to: '/shop/orders', icon: ClipboardList },
];

export default function CustomerLayout() {
    const { user, logout } = useAuth();
    const { itemCount } = useCart();
    const { notify } = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const [store, setStore] = useState<StoreSetting | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [search, setSearch] = useState('');
    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const profileRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        api.get<{ store: StoreSetting; categories: Category[] }>('/storefront')
            .then((response) => {
                setStore(response.data.store);
                setCategories(response.data.categories ?? []);
            })
            .catch(() => undefined);
    }, []);

    useEffect(() => {
        setMobileOpen(false);
        setProfileOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        const handleClick = (event: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
                setProfileOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClick);

        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const submitSearch = (event: React.FormEvent) => {
        event.preventDefault();

        if (search.trim()) {
            navigate(`/shop/search?q=${encodeURIComponent(search.trim())}`);
            setMobileOpen(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        notify('Sampai jumpa lagi!', 'info');
        navigate('/login');
    };

    return (
        <div className="flex min-h-screen flex-col bg-cream-50">
            <div className="bg-navy-900 px-4 py-2 text-center text-[11px] font-medium tracking-wide text-emerald-100/90">
                <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                    Gratis ongkir untuk pembelian minimal Rp500.000 · Belanja aman & cepat
                </span>
            </div>

            <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
                    <button
                        type="button"
                        onClick={() => setMobileOpen((open) => !open)}
                        className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
                        aria-label="Menu"
                    >
                        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>

                    <Link to="/shop" className="flex shrink-0 items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/20">
                            <Store className="h-5 w-5" />
                        </span>
                        <span className="hidden sm:block">
                            <span className="block text-lg font-extrabold leading-none tracking-tight text-slate-900">
                                {store?.store_name ?? 'NexaStore'}
                            </span>
                            <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-600">
                                Everyday Essentials
                            </span>
                        </span>
                    </Link>

                    <nav className="ml-4 hidden items-center gap-1 lg:flex">
                        {navLinks.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.to === '/shop'}
                                className={({ isActive }) =>
                                    cn(
                                        'rounded-xl px-3.5 py-2 text-sm font-semibold transition',
                                        isActive
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                                    )
                                }
                            >
                                {link.label}
                            </NavLink>
                        ))}
                    </nav>

                    <form onSubmit={submitSearch} className="relative ml-auto hidden w-full max-w-sm md:block">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Cari produk impianmu..."
                            className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/70 pl-11 pr-4 text-sm text-slate-800 transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                        />
                    </form>

                    <div className="ml-auto flex items-center gap-1.5 md:ml-0">
                        <Link
                            to="/shop/cart"
                            className="relative flex h-11 w-11 items-center justify-center rounded-2xl text-slate-600 transition hover:bg-slate-100"
                            aria-label="Keranjang belanja"
                        >
                            <ShoppingCart className="h-5 w-5" />
                            {itemCount > 0 && (
                                <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                                    {itemCount > 99 ? '99+' : itemCount}
                                </span>
                            )}
                        </Link>

                        <div className="relative" ref={profileRef}>
                            <button
                                type="button"
                                onClick={() => setProfileOpen((open) => !open)}
                                className="flex items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-2 transition hover:bg-slate-100"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-xs font-bold text-emerald-700">
                                    {initials(user?.name ?? 'Pelanggan')}
                                </span>
                                <span className="hidden text-left xl:block">
                                    <span className="block max-w-[110px] truncate text-xs font-bold text-slate-800">
                                        {user?.name}
                                    </span>
                                    <span className="block text-[10px] text-slate-500">Pelanggan</span>
                                </span>
                                <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 xl:block" />
                            </button>

                            {profileOpen && (
                                <div className="absolute right-0 top-12 w-60 animate-fade-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                                    <div className="border-b border-slate-100 px-4 py-3.5">
                                        <p className="text-sm font-bold text-slate-800">{user?.name}</p>
                                        <p className="mt-0.5 truncate text-xs text-slate-500">{user?.email}</p>
                                    </div>
                                    <div className="p-1.5">
                                        <Link
                                            to="/shop/profile"
                                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                                        >
                                            <UserRound className="h-4 w-4 text-slate-400" /> Profil Saya
                                        </Link>
                                        <Link
                                            to="/shop/orders"
                                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                                        >
                                            <ShoppingBag className="h-4 w-4 text-slate-400" /> Riwayat Pesanan
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                                        >
                                            <LogOut className="h-4 w-4" /> Keluar
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {mobileOpen && (
                    <div className="animate-fade-in border-t border-slate-100 bg-white px-4 pb-5 pt-4 lg:hidden">
                        <form onSubmit={submitSearch} className="relative mb-4">
                            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Cari produk..."
                                className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                            />
                        </form>
                        <div className="grid gap-1">
                            {navLinks.map((link) => {
                                const Icon = link.icon;

                                return (
                                    <NavLink
                                        key={link.to}
                                        to={link.to}
                                        end={link.to === '/shop'}
                                        className={({ isActive }) =>
                                            cn(
                                                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold',
                                                isActive
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'text-slate-600 hover:bg-slate-50',
                                            )
                                        }
                                    >
                                        <Icon className="h-4 w-4" /> {link.label}
                                    </NavLink>
                                );
                            })}
                        </div>
                        {categories.length > 0 && (
                            <div className="mt-4 border-t border-slate-100 pt-4">
                                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                                    Kategori
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {categories.slice(0, 6).map((category) => (
                                        <Link
                                            key={category.id}
                                            to={`/shop/category/${category.id}`}
                                            className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600"
                                        >
                                            {category.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </header>

            <main className="flex-1">
                <Outlet />
            </main>

            <footer className="mt-16 bg-navy-900 text-slate-300">
                <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500 text-white">
                                <Store className="h-5 w-5" />
                            </span>
                            <span className="text-lg font-extrabold text-white">{store?.store_name ?? 'NexaStore'}</span>
                        </div>
                        <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
                            Toko ritel modern untuk kebutuhan sehari-hari. Kualitas terbaik, harga bersahabat,
                            pengiriman cepat.
                        </p>
                        <div className="mt-4 flex items-start gap-2 text-xs text-slate-400">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                            <span>{store?.address ?? 'Jakarta, Indonesia'}</span>
                        </div>
                    </div>

                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Belanja</p>
                        <div className="mt-4 grid gap-2.5 text-sm">
                            <Link to="/shop/catalog" className="text-slate-400 transition hover:text-emerald-300">
                                Semua Produk
                            </Link>
                            <Link to="/shop/cart" className="text-slate-400 transition hover:text-emerald-300">
                                Keranjang
                            </Link>
                            <Link to="/shop/orders" className="text-slate-400 transition hover:text-emerald-300">
                                Pesanan Saya
                            </Link>
                            <Link to="/shop/profile" className="text-slate-400 transition hover:text-emerald-300">
                                Profil
                            </Link>
                        </div>
                    </div>

                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Kategori</p>
                        <div className="mt-4 grid gap-2.5 text-sm">
                            {categories.slice(0, 5).map((category) => (
                                <Link
                                    key={category.id}
                                    to={`/shop/category/${category.id}`}
                                    className="text-slate-400 transition hover:text-emerald-300"
                                >
                                    {category.name}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Hubungi Kami</p>
                        <div className="mt-4 space-y-2.5 text-sm text-slate-400">
                            <p>{store?.phone ?? '021-555-0199'}</p>
                            <p>{store?.email ?? 'hello@nexastore.id'}</p>
                            <p className="text-xs leading-relaxed">
                                Senin–Sabtu, 08.00–21.00 WIB
                            </p>
                        </div>
                    </div>
                </div>
                <div className="border-t border-white/5 px-4 py-5 text-center text-[11px] text-slate-500">
                    © {new Date().getFullYear()} NexaStore. Seluruh hak cipta dilindungi.
                </div>
            </footer>
        </div>
    );
}
