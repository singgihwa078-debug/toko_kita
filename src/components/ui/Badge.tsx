import type { ReactNode } from 'react';
import { cn, toneForStatus } from '@/lib/format';

interface BadgeProps {
    children: ReactNode;
    tone?: string;
    className?: string;
    dot?: boolean;
}

export default function Badge({ children, tone, className, dot }: BadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset',
                tone ?? 'bg-slate-100 text-slate-600 ring-slate-500/20',
                className,
            )}
        >
            {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
            {children}
        </span>
    );
}

export function StatusBadge({ status, label }: { status: string | null | undefined; label?: string }) {
    return (
        <Badge tone={toneForStatus(status)} dot>
            {label ?? status ?? '-'}
        </Badge>
    );
}
