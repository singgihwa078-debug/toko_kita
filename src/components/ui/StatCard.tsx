import type { ComponentType, ReactNode } from 'react';
import { cn } from '@/lib/format';

interface StatCardProps {
    label: string;
    value: string;
    hint?: string;
    icon: ComponentType<{ className?: string }>;
    tone?: 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' | 'slate';
    trend?: ReactNode;
}

const tones = {
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-600/10',
    sky: 'bg-sky-50 text-sky-600 ring-sky-600/10',
    amber: 'bg-amber-50 text-amber-600 ring-amber-600/10',
    rose: 'bg-rose-50 text-rose-600 ring-rose-600/10',
    violet: 'bg-violet-50 text-violet-600 ring-violet-600/10',
    slate: 'bg-slate-100 text-slate-600 ring-slate-600/10',
};

export default function StatCard({ label, value, hint, icon: Icon, tone = 'emerald', trend }: StatCardProps) {
    return (
        <div className="card-surface relative overflow-hidden p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                    <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
                </div>
                <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1', tones[tone])}>
                    <Icon className="h-5 w-5" />
                </span>
            </div>
            {(hint || trend) && (
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                    {trend}
                    {hint && <span>{hint}</span>}
                </div>
            )}
        </div>
    );
}
