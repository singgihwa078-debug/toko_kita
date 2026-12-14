import { useState } from 'react';
import { LogOut, ScanLine, Store } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { initials } from '@/lib/format';

export default function CashierLayout() {
    const { user, logout } = useAuth();
    const { notify } = useToast();
    const navigate = useNavigate();
    const [loggingOut, setLoggingOut] = useState(false);

    const handleLogout = async () => {
        setLoggingOut(true);
        await logout();
        notify('Anda telah keluar.', 'info');
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-slate-100">
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                            <Store className="h-5 w-5" />
                        </span>
                        <div>
                            <p className="text-sm font-extrabold text-slate-900">NexaStore</p>
                            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                                <ScanLine className="h-3 w-3" /> Area Kasir
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-xs font-bold text-white">
                            {initials(user?.name ?? 'Kasir')}
                        </span>
                        <span className="hidden text-right sm:block">
                            <span className="block text-xs font-bold text-slate-800">{user?.name}</span>
                            <span className="block text-[10px] text-slate-500">Kasir</span>
                        </span>
                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={loggingOut}
                            className="flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                        >
                            <LogOut className="h-4 w-4" />
                            <span className="hidden sm:inline">Keluar</span>
                        </button>
                    </div>
                </div>
            </header>
            <main className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:py-7">
                <Outlet />
            </main>
        </div>
    );
}
