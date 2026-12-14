import type { ComponentType, ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2, PackageOpen, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/format';
import Button from '@/components/ui/Button';

export function Spinner({ className }: { className?: string }) {
    return <Loader2 className={cn('h-5 w-5 animate-spin text-emerald-600', className)} />;
}

export function PageLoader({ label = 'Memuat data...' }: { label?: string }) {
    return (
        <div className="flex min-h-[320px] flex-col items-center justify-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
                <Spinner />
            </div>
            <p className="text-sm font-medium text-slate-500">{label}</p>
        </div>
    );
}

interface EmptyStateProps {
    title: string;
    description?: string;
    action?: ReactNode;
    icon?: ComponentType<{ className?: string }>;
}

export function EmptyState({ title, description, action, icon: Icon = PackageOpen }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Icon className="h-7 w-7" />
            </span>
            <h3 className="mt-4 text-sm font-bold text-slate-800">{title}</h3>
            {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export function ErrorState({
    message = 'Gagal memuat data.',
    onRetry,
}: {
    message?: string;
    onRetry?: () => void;
}) {
    return (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
                <AlertCircle className="h-7 w-7" />
            </span>
            <h3 className="mt-4 text-sm font-bold text-slate-800">Terjadi kesalahan</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>
            {onRetry && (
                <Button
                    variant="secondary"
                    size="sm"
                    className="mt-5"
                    onClick={onRetry}
                    icon={<RefreshCw className="h-4 w-4" />}
                >
                    Coba lagi
                </Button>
            )}
        </div>
    );
}

export function InlineEmpty({ title, description }: { title: string; description?: string }) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <Inbox className="h-8 w-8 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">{title}</p>
            {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>
    );
}
