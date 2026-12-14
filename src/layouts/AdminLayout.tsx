import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    BarChart3,
    Bell,
    Boxes,
    ChevronDown,
    CircleDollarSign,
    ClipboardList,
    FileBarChart,
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    PackagePlus,
    ReceiptText,
    RotateCcw,
    Search,
    Settings,
    ShoppingBag,
    Store,
    Tags,
    TrendingUp,
    Truck,
    UserCog,
    Users,
    X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import api from '@/lib/api';
import { cn, initials } from '@/lib/format';
import type { Product } from '@/types';

interface NavItem {
    label: string;
    to: string;
    icon: typeof LayoutDashboard;
    end?: boolean;
}

interface NavGroup {
    title: string;
    items: NavItem[];
}

const navGroups: NavGroup[] = [
    {
        title: 'Ringkasan',
        items: [{ label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true }],
    },
    {
        title: 'Katalog',
        items: [
            { label: 'Produk', to: '/admin/products', icon: Package },
            { label: 'Tambah Produk', to: '/admin/products/create', icon: PackagePlus },
            { label: 'Kategori', to: '/admin/categories', icon: Tags },
            { label: 'Supplier', to: '/admin/suppliers', icon: Truck },
        ],
    },
    {
        title: 'Inventori',
        items: [
            { label: 'Manajemen Stok', to: '/admin/stock', icon: Boxes },
            { label: 'Stok Masuk', to: '/admin/stock/in', icon: ArrowDownToLine },
            { label: 'Stok Keluar', to: '/admin/stock/out', icon: ArrowUpFromLine },
        ],
    },
    {
        title: 'Transaksi',
        items: [
            { label: 'Penjualan', to: '/admin/sales', icon: ReceiptText },
            { label: 'Pembelian', to: '/admin/purchases', icon: ClipboardList },
            { label: 'Pesanan Online', to: '/admin/orders', icon: ShoppingBag },
            { label: 'Pelanggan', to: '/admin/customers', icon: Users },
            { label: 'Pengembalian Barang', to: '/admin/returns', icon: RotateCcw },
        ],
    },
    {
        title: 'Laporan',
        items: [
            { label: 'Laporan Penjualan', to: '/admin/reports/sales', icon: BarChart3 },
            { label: 'Laporan Pembelian', to: '/admin/reports/purchases', icon: FileBarChart },
            { label: 'Laporan Stok', to: '/admin/reports/stock', icon: Boxes },
            { label: 'Laporan Keuntungan', to: '/admin/reports/profit', icon: TrendingUp },
        ],
    },
    {
        title: 'Sistem',
        items: [
            { label: 'Manajemen Pengguna', to: '/admin/users', icon: UserCog },
            { label: 'Pengaturan Toko', to: '/admin/settings', icon: Settings },
            { label: 'Profil Admin', to: '/admin/profile', icon: CircleDollarSign },
        ],
    },
];

function findLabel(pathname: string): string {
    const flat = navGroups.flatMap((group) => group.items);
    const match = flat
        .filter((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
        .sort((a, b) => b.to.length - a.to.length)[0];

    return match?.label ?? 'Dashboard';
}

export default function AdminLayout() {
    const { user, logout } = useAuth();
    const { notify } = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [lowStock, setLowStock] = useState<Product[]>([]);
    const [search, setSearch] = useState('');
    const profileRef = useRef<HTMLDivElement>(null);
    const notificationRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setSidebarOpen(false);
        setProfileOpen(false);
        setNotificationsOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        api.get<{ data: Product[] }>('/admin/products', {
            params: { low_stock: 1, per_page: 5, status: 'active' },
        })
            .then((response) => setLowStock(response.data.data))
            .catch(() => setLowStock([]));
    }, []);

    useEffect(() => {
        const handleClick = (event: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
                setProfileOpen(false);
            }

            if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
                setNotificationsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClick);

        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const handleLogout = async () => {
        await logout();
        notify('Anda telah keluar.', 'info');
        navigate('/login');
    };

    const submitSearch = (event: React.FormEvent) => {
        event.preventDefault();

        if (search.trim()) {
            navigate(`/admin/products?search=${encodeURIComponent(search.trim())}`);
            setSearch('');
        }
    };

    const currentLabel = findLabel(location.pathname);

    return (
        <div className="min-h-screen bg-slate-100">
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-sm lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                    aria-hidden="true"
                />
            )}

            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-navy-900 text-slate-300 transition-transform duration-300 lg:translate-x-0',
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full',
                )}
            >
                <div className="flex h-20 items-center justify-between gap-3 border-b border-white/5 px-5">
                    <NavLink to="/admin" className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
                            <Store className="h-5 w-5" />
                        </span>
                        <span>
                            <span className="block text-lg font-extrabold tracking-tight text-white">NexaStore</span>
                            <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                                Retail Suite
                            </span>
                        </span>
                    </NavLink>
                    <button
                        type="button"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white lg:hidden"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Tutup menu"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 py-5">
                    {navGroups.map((group) => (
                        <div key={group.title}>
                            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                                {group.title}
                            </p>
                            <div className="space-y-1">
                                {group.items.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <NavLink
                                            key={item.to}
                                            to={item.to}
                                            end={item.end}
                                            className={({ isActive }) =>
                                                cn(
                                                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition',
                                                    isActive
                                                        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-400/20'
                                                        : 'text-slate-400 hover:bg-white/5 hover:text-white',
                                                )
                                            }
                                        >
                                            {({ isActive }) => (
                                                <>
                                                    <Icon
                                                        className={cn(
                                                            'h-[18px] w-[18px] shrink-0 transition',
                                                            isActive
                                                                ? 'text-emerald-400'
                                                                : 'text-slate-500 group-hover:text-slate-300',
                                                        )}
                                                    />
                                                    <span className="truncate">{item.label}</span>
                                                    {isActive && (
                                                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                                    )}
                                                </>
                                            )}
                                        </NavLink>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

            </aside>

            <div className="lg:pl-[272px]">
                <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-slate-100/90 backdrop-blur">
                    <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:h-20 lg:px-8">
                        <button
                            type="button"
                            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm lg:hidden"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Buka menu"
                        >
                            <Menu className="h-5 w-5" />
                        </button>

                        <div className="hidden min-w-0 sm:block">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Admin Panel</p>
                            <p className="truncate text-sm font-bold text-slate-800">{currentLabel}</p>
                        </div>

                        <form onSubmit={submitSearch} className="relative ml-auto hidden w-full max-w-xs md:block">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Cari produk, SKU..."
                                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                            />
                        </form>

                        <div className="ml-auto flex items-center gap-2 md:ml-0">
                            <div className="relative" ref={notificationRef}>
                                <button
                                    type="button"
                                    onClick={() => setNotificationsOpen((open) => !open)}
                                    className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:text-slate-800"
                                    aria-label="Notifikasi"
                                >
                                    <Bell className="h-[18px] w-[18px]" />
                                    {lowStock.length > 0 && (
                                        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-slate-100">
                                            {lowStock.length}
                                        </span>
                                    )}
                                </button>

                                {notificationsOpen && (
                                    <div className="absolute right-0 top-12 w-80 animate-fade-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                                            <p className="text-sm font-bold text-slate-800">Notifikasi Stok</p>
                                            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                                                {lowStock.length} peringatan
                                            </span>
                                        </div>
                                        <div className="max-h-72 overflow-y-auto">
                                            {lowStock.length === 0 ? (
                                                <p className="px-4 py-8 text-center text-xs text-slate-500">
                                                    Semua stok dalam kondisi aman.
                                                </p>
                                            ) : (
                                                lowStock.map((product) => (
                                                    <button
                                                        key={product.id}
                                                        type="button"
                                                        onClick={() => navigate('/admin/stock?low_stock=1')}
                                                        className="flex w-full items-start gap-3 border-b border-slate-50 px-4 py-3 text-left transition last:border-0 hover:bg-slate-50"
                                                    >
                                                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                                                            <Package className="h-4 w-4" />
                                                        </span>
                                                        <span className="min-w-0">
                                                            <span className="block truncate text-xs font-semibold text-slate-700">
                                                                {product.name}
                                                            </span>
                                                            <span className="mt-0.5 block text-[11px] text-slate-500">
                                                                Sisa {product.stock} {product.unit} · minimum {product.min_stock}
                                                            </span>
                                                        </span>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => navigate('/admin/stock?low_stock=1')}
                                            className="block w-full bg-slate-50 px-4 py-2.5 text-center text-xs font-bold text-emerald-700 transition hover:bg-slate-100"
                                        >
                                            Lihat manajemen stok
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="relative" ref={profileRef}>
                                <button
                                    type="button"
                                    onClick={() => setProfileOpen((open) => !open)}
                                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 shadow-sm transition hover:border-slate-300"
                                >
                                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-xs font-bold text-white">
                                        {initials(user?.name ?? 'Admin')}
                                    </span>
                                    <span className="hidden text-left sm:block">
                                        <span className="block max-w-[120px] truncate text-xs font-bold text-slate-800">
                                            {user?.name}
                                        </span>
                                        <span className="block text-[10px] font-medium text-slate-500">Administrator</span>
                                    </span>
                                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                                </button>

                                {profileOpen && (
                                    <div className="absolute right-0 top-12 w-64 animate-fade-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                                        <div className="border-b border-slate-100 px-4 py-3.5">
                                            <p className="text-sm font-bold text-slate-800">{user?.name}</p>
                                            <p className="mt-0.5 truncate text-xs text-slate-500">{user?.email}</p>
                                        </div>
                                        <div className="p-1.5">
                                            <button
                                                type="button"
                                                onClick={() => navigate('/admin/profile')}
                                                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                                            >
                                                <UserCog className="h-4 w-4 text-slate-400" /> Profil Saya
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => navigate('/admin/settings')}
                                                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                                            >
                                                <Settings className="h-4 w-4 text-slate-400" /> Pengaturan Toko
                                            </button>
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
                </header>

                <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
