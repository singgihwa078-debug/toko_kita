import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/format';

type ToastTone = 'success' | 'error' | 'info' | 'warning';

interface Toast {
    id: number;
    message: string;
    tone: ToastTone;
}

interface ToastContextValue {
    notify: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toneStyles: Record<ToastTone, { wrapper: string; icon: string; Icon: typeof CheckCircle2 }> = {
    success: {
        wrapper: 'border-emerald-200 bg-white',
        icon: 'bg-emerald-100 text-emerald-700',
        Icon: CheckCircle2,
    },
    error: {
        wrapper: 'border-rose-200 bg-white',
        icon: 'bg-rose-100 text-rose-700',
        Icon: XCircle,
    },
    warning: {
        wrapper: 'border-amber-200 bg-white',
        icon: 'bg-amber-100 text-amber-700',
        Icon: AlertTriangle,
    },
    info: {
        wrapper: 'border-sky-200 bg-white',
        icon: 'bg-sky-100 text-sky-700',
        Icon: Info,
    },
};

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const counter = useRef(0);

    const dismiss = useCallback((id: number) => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
    }, []);

    const notify = useCallback(
        (message: string, tone: ToastTone = 'success') => {
            counter.current += 1;
            const id = counter.current;

            setToasts((current) => [...current.slice(-3), { id, message, tone }]);

            window.setTimeout(() => {
                setToasts((current) => current.filter((toast) => toast.id !== id));
            }, 4200);
        },
        [],
    );

    const value = useMemo(() => ({ notify }), [notify]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="pointer-events-none fixed inset-x-4 top-4 z-[100] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:top-6">
                {toasts.map((toast) => {
                    const style = toneStyles[toast.tone];
                    const Icon = style.Icon;

                    return (
                        <div
                            key={toast.id}
                            className={cn(
                                'pointer-events-auto flex w-full max-w-sm animate-slide-in items-start gap-3 rounded-2xl border p-4 shadow-lg shadow-slate-900/10',
                                style.wrapper,
                            )}
                        >
                            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', style.icon)}>
                                <Icon className="h-5 w-5" />
                            </span>
                            <p className="flex-1 pt-1 text-sm font-medium text-slate-700">{toast.message}</p>
                            <button
                                type="button"
                                onClick={() => dismiss(toast.id)}
                                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                                aria-label="Tutup notifikasi"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): ToastContextValue {
    const context = useContext(ToastContext);

    if (!context) {
        throw new Error('useToast harus dipakai di dalam ToastProvider.');
    }

    return context;
}
