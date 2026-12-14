const currencyFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID');

export function formatCurrency(value: number | null | undefined): string {
    return currencyFormatter.format(Number(value ?? 0));
}

export function formatCompactCurrency(value: number | null | undefined): string {
    const amount = Number(value ?? 0);

    if (Math.abs(amount) >= 1_000_000_000) {
        return `Rp${(amount / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
    }

    if (Math.abs(amount) >= 1_000_000) {
        return `Rp${(amount / 1_000_000).toFixed(1).replace('.', ',')} jt`;
    }

    if (Math.abs(amount) >= 1_000) {
        return `Rp${(amount / 1_000).toFixed(0)} rb`;
    }

    return formatCurrency(amount);
}

export function formatNumber(value: number | null | undefined): string {
    return numberFormatter.format(Number(value ?? 0));
}

export function formatDate(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(value));
}

export function formatDateTime(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(value));
}

export function formatTimeAgo(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }

    const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);

    if (seconds < 60) {
        return 'Baru saja';
    }

    const minutes = Math.round(seconds / 60);

    if (minutes < 60) {
        return `${minutes} menit lalu`;
    }

    const hours = Math.round(minutes / 60);

    if (hours < 24) {
        return `${hours} jam lalu`;
    }

    const days = Math.round(hours / 24);

    if (days < 30) {
        return `${days} hari lalu`;
    }

    return formatDate(value);
}

export function todayISO(): string {
    return new Date().toISOString().slice(0, 10);
}

export function daysAgoISO(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);

    return date.toISOString().slice(0, 10);
}

export function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export function cn(...classes: (string | false | null | undefined)[]): string {
    return classes.filter(Boolean).join(' ');
}

export const statusLabels: Record<string, string> = {
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
    refunded: 'Dikembalikan',
    pending: 'Menunggu',
    processing: 'Diproses',
    shipped: 'Dikirim',
    paid: 'Lunas',
    unpaid: 'Belum Bayar',
    failed: 'Gagal',
    in: 'Stok Masuk',
    out: 'Stok Keluar',
    adjustment: 'Penyesuaian',
    active: 'Aktif',
    inactive: 'Nonaktif',
};

export function statusLabel(status: string | null | undefined): string {
    if (!status) {
        return '-';
    }

    return statusLabels[status] ?? status;
}

export const paymentMethodLabels: Record<string, string> = {
    cash: 'Tunai',
    transfer: 'Transfer Bank',
    qris: 'QRIS',
    card: 'Kartu Debit/Kredit',
    duitku: 'Duitku',
    VA: 'Maybank VA',
    FT: 'Retail (Gerai)',
    VC: 'Kartu Kredit',
    BT: 'Permata VA',
    B1: 'CIMB Niaga VA',
    A1: 'ATM Bersama VA',
    I1: 'BNI VA',
    OV: 'OVO',
    M2: 'Mandiri VA',
    AG: 'Artha Graha VA',
    S1: 'Sampoerna VA',
    SP: 'ShopeePay QRIS',
    DN: 'Indodana PayLater',
    LA: 'LinkAja',
    SA: 'ShopeePay',
    DA: 'DANA',
    BC: 'BCA VA',
    IR: 'Indomaret',
    BR: 'BRI VA',
    NC: 'BNC VA',
    NQ: 'Nobu QRIS',
    JP: 'Jenius Pay',
    BV: 'BSI VA',
};

export function paymentMethodLabel(method: string | null | undefined): string {
    if (!method) {
        return '-';
    }

    return paymentMethodLabels[method] ?? method;
}

export const roleLabels: Record<string, string> = {
    admin: 'Administrator',
    kasir: 'Kasir',
    customer: 'Pelanggan',
};

export function toneForStatus(status: string | null | undefined): string {
    switch (status) {
        case 'completed':
        case 'paid':
        case 'active':
        case 'in':
            return 'bg-emerald-50 text-emerald-700 ring-emerald-600/20';
        case 'processing':
        case 'adjustment':
            return 'bg-sky-50 text-sky-700 ring-sky-600/20';
        case 'shipped':
            return 'bg-violet-50 text-violet-700 ring-violet-600/20';
        case 'pending':
        case 'unpaid':
            return 'bg-amber-50 text-amber-700 ring-amber-600/20';
        case 'cancelled':
        case 'failed':
        case 'out':
            return 'bg-rose-50 text-rose-700 ring-rose-600/20';
        case 'refunded':
        case 'inactive':
            return 'bg-slate-100 text-slate-600 ring-slate-500/20';
        default:
            return 'bg-slate-100 text-slate-600 ring-slate-500/20';
    }
}

const productGradients: Record<string, string> = {
    sky: 'from-sky-100 via-sky-50 to-cyan-100 text-sky-700',
    slate: 'from-slate-200 via-slate-100 to-slate-50 text-slate-700',
    rose: 'from-rose-100 via-rose-50 to-pink-100 text-rose-700',
    amber: 'from-amber-100 via-amber-50 to-orange-100 text-amber-700',
    teal: 'from-teal-100 via-teal-50 to-emerald-100 text-teal-700',
    emerald: 'from-emerald-100 via-emerald-50 to-lime-100 text-emerald-700',
};

export function productGradient(color?: string | null): string {
    return productGradients[color ?? ''] ?? 'from-slate-200 via-slate-100 to-slate-50 text-slate-600';
}
