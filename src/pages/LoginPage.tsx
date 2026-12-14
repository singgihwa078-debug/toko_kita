import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
    ArrowRight,
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    ScanLine,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Store,
    TrendingUp,
    Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getErrorMessage } from '@/lib/api';

export default function LoginPage() {
    const { user, login } = useAuth();
    const { notify } = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const from = (location.state as { from?: string } | null)?.from;

    useEffect(() => {
        if (user) {
            navigate(user.role === 'admin' ? '/admin' : user.role === 'kasir' ? '/kasir' : '/shop', { replace: true });
        }
    }, [user, navigate]);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError('');
        setSubmitting(true);

        try {
            const result = await login(email, password);
            notify(`Selamat datang, ${result.user.name.split(' ')[0]}!`);
            navigate(from ?? (result.user.role === 'admin' ? '/admin' : result.user.role === 'kasir' ? '/kasir' : '/shop'), { replace: true });
        } catch (submitError) {
            setError(getErrorMessage(submitError));
        } finally {
            setSubmitting(false);
        }
    };

    const fillDemo = (role: 'admin' | 'kasir' | 'customer') => {
        const demoEmails = {
            admin: 'admin@nexastore.test',
            kasir: 'kasir@nexastore.test',
            customer: 'customer@nexastore.test',
        };

        setEmail(demoEmails[role]);
        setPassword('password');
        setError('');
    };

    return (
        <div className="grid min-h-screen bg-cream-50 lg:grid-cols-[1.05fr_1fr]">
            <div className="relative hidden overflow-hidden bg-navy-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
                <div className="absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
                <div className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-teal-400/10 blur-3xl" />
                <div className="absolute right-16 top-24 h-24 w-24 rounded-3xl border border-white/10 bg-white/5 backdrop-blur" />

                <div className="relative">
                    <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
                            <Store className="h-5 w-5" />
                        </span>
                        <div>
                            <p className="text-xl font-extrabold tracking-tight">NexaStore</p>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                                Retail Management Suite
                            </p>
                        </div>
                    </div>

                    <div className="mt-20 max-w-lg">
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-300">
                            <Sparkles className="h-3.5 w-3.5" /> Satu platform untuk semua
                        </span>
                        <h1 className="mt-6 text-4xl font-extrabold leading-[1.15] tracking-tight xl:text-[44px]">
                            Kelola toko lebih cerdas, tumbuh lebih cepat.
                        </h1>
                        <p className="mt-5 text-[15px] leading-relaxed text-slate-400">
                            Dari kasir, stok, pembelian, hingga pesanan online — semua terhubung dalam satu dashboard
                            yang rapi dan real-time.
                        </p>
                    </div>
                </div>

                <div className="relative grid grid-cols-3 gap-4">
                    {[
                        { icon: ShoppingBag, value: '24/7', label: 'Pesanan online' },
                        { icon: TrendingUp, value: 'Real-time', label: 'Laporan penjualan' },
                        { icon: Users, value: 'Terpadu', label: 'Data pelanggan' },
                    ].map((item) => (
                        <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                            <item.icon className="h-5 w-5 text-emerald-400" />
                            <p className="mt-3 text-sm font-bold">{item.value}</p>
                            <p className="mt-0.5 text-[11px] text-slate-400">{item.label}</p>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex items-center justify-center px-5 py-10 sm:px-10">
                <div className="w-full max-w-md">
                    <div className="mb-8 flex items-center gap-3 lg:hidden">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
                            <Store className="h-5 w-5" />
                        </span>
                        <div>
                            <p className="text-xl font-extrabold tracking-tight text-slate-900">NexaStore</p>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-600">
                                Retail Management
                            </p>
                        </div>
                    </div>

                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-600">Masuk ke akun</p>
                        <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Selamat datang kembali</h2>
                        <p className="mt-2 text-sm text-slate-500">
                            Masuk sebagai administrator, kasir, atau pelanggan NexaStore.
                        </p>
                    </div>

                    <form onSubmit={submit} className="mt-8 space-y-4">
                        {error && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                                {error}
                            </div>
                        )}

                        <div>
                            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">
                                Alamat email
                            </label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="nama@email.com"
                                    className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700">
                                Password
                            </label>
                            <div className="relative">
                                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    required
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    placeholder="Masukkan password"
                                    className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((show) => !show)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {submitting ? 'Memproses...' : 'Masuk sekarang'}
                            {!submitting && <ArrowRight className="h-4 w-4" />}
                        </button>
                    </form>

                    <div className="mt-7">
                        <div className="flex items-center gap-3">
                            <span className="h-px flex-1 bg-slate-200" />
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                                Akun demo
                            </span>
                            <span className="h-px flex-1 bg-slate-200" />
                        </div>
                        <div className="mt-4 grid grid-cols-3 gap-2">
                            <button
                                type="button"
                                onClick={() => fillDemo('admin')}
                                className="min-w-0 rounded-xl border border-slate-200 bg-white px-2 py-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40 sm:px-3"
                            >
                                <span className="flex items-center gap-2 text-xs font-bold text-slate-800">
                                    <ShieldCheck className="h-4 w-4 text-emerald-600" /> Admin
                                </span>
                                <span className="mt-1 block truncate text-[9px] text-slate-500 sm:text-[10px]">admin@nexastore.test</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => fillDemo('kasir')}
                                className="min-w-0 rounded-xl border border-slate-200 bg-white px-2 py-3 text-left transition hover:border-amber-300 hover:bg-amber-50/50 sm:px-3"
                            >
                                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                                    <ScanLine className="h-4 w-4 shrink-0 text-amber-600" /> Kasir
                                </span>
                                <span className="mt-1 block truncate text-[9px] text-slate-500 sm:text-[10px]">kasir@nexastore.test</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => fillDemo('customer')}
                                className="min-w-0 rounded-xl border border-slate-200 bg-white px-2 py-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40 sm:px-3"
                            >
                                <span className="flex items-center gap-2 text-xs font-bold text-slate-800">
                                    <ShoppingBag className="h-4 w-4 text-teal-600" /> Pelanggan
                                </span>
                                <span className="mt-1 block truncate text-[9px] text-slate-500 sm:text-[10px]">customer@nexastore.test</span>
                            </button>
                        </div>
                        <p className="mt-3 text-center text-[11px] text-slate-400">
                            Klik salah satu akun demo untuk mengisi kredensial otomatis.
                        </p>
                    </div>

                    <p className="mt-8 text-center text-xs text-slate-500">
                        Hanya ingin melihat katalog?{' '}
                        <Link to="/shop" className="font-semibold text-emerald-700 hover:text-emerald-800">
                            Masuk sebagai pelanggan
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
