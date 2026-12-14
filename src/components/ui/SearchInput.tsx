import { Search, X } from 'lucide-react';
import { cn } from '@/lib/format';

interface SearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    onClear?: () => void;
}

export default function SearchInput({
    value,
    onChange,
    placeholder = 'Cari...',
    className,
    onClear,
}: SearchInputProps) {
    return (
        <div className={cn('relative', className)}>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => {
                        onChange('');
                        onClear?.();
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    aria-label="Hapus pencarian"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
            )}
        </div>
    );
}
