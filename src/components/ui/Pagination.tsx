import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/format';

interface PaginationProps {
    currentPage: number;
    lastPage: number;
    total: number;
    from?: number | null;
    to?: number | null;
    onPageChange: (page: number) => void;
    className?: string;
}

function buildPages(current: number, last: number): (number | 'ellipsis')[] {
    if (last <= 7) {
        return Array.from({ length: last }, (_, index) => index + 1);
    }

    const pages: (number | 'ellipsis')[] = [1];

    if (current > 3) {
        pages.push('ellipsis');
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(last - 1, current + 1);

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    if (current < last - 2) {
        pages.push('ellipsis');
    }

    pages.push(last);

    return pages;
}

export default function Pagination({
    currentPage,
    lastPage,
    total,
    from,
    to,
    onPageChange,
    className,
}: PaginationProps) {
    if (lastPage <= 1 && total <= 0) {
        return null;
    }

    return (
        <div
            className={cn(
                'flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:px-5',
                className,
            )}
        >
            <p className="text-xs text-slate-500">
                Menampilkan <span className="font-semibold text-slate-700">{from ?? 0}</span>–
                <span className="font-semibold text-slate-700">{to ?? 0}</span> dari{' '}
                <span className="font-semibold text-slate-700">{total}</span> data
            </p>
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage <= 1}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Halaman sebelumnya"
                >
                    <ChevronLeft className="h-4 w-4" />
                </button>
                {buildPages(currentPage, lastPage).map((page, index) =>
                    page === 'ellipsis' ? (
                        <span key={`ellipsis-${index}`} className="px-1 text-xs text-slate-400">
                            …
                        </span>
                    ) : (
                        <button
                            key={page}
                            type="button"
                            onClick={() => onPageChange(page)}
                            className={cn(
                                'h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition',
                                page === currentPage
                                    ? 'bg-emerald-600 text-white shadow-sm'
                                    : 'text-slate-600 hover:bg-slate-100',
                            )}
                        >
                            {page}
                        </button>
                    ),
                )}
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage >= lastPage}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Halaman berikutnya"
                >
                    <ChevronRight className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
