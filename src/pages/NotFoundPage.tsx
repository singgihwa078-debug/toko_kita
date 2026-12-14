import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Store } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function NotFoundPage() {
    const { user } = useAuth();
    const target = user?.role === 'admin' ? '/admin' : user?.role === 'kasir' ? '/kasir' : user?.role === 'customer' ? '/shop' : '/login';

    return (
        <div className="flex min-h-screen items-center justify-center bg-cream-50 px-6">
            <div className="max-w-lg text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-700">
                    <Compass className="h-8 w-8" />
                </span>
                <p className="mt-6 text-7xl font-extrabold tracking-tight text-slate-900">404</p>
                <h1 className="mt-2 text-xl font-bold text-slate-800">Halaman tidak ditemukan</h1>
                <p className="mt-2 text-sm text-slate-500">
                    Halaman yang Anda cari mungkin sudah dipindahkan atau tidak tersedia lagi.
                </p>
                <Link
                    to={target}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
                >
                    <ArrowLeft className="h-4 w-4" /> Kembali ke {user?.role === 'admin' ? 'Dashboard' : user?.role === 'kasir' ? 'Kasir' : 'Beranda'}
                </Link>
                <div className="mt-8 flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
                    <Store className="h-4 w-4" /> NexaStore
                </div>
            </div>
        </div>
    );
}
