import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Banknote,
    CheckCircle2,
    Minus,
    Package,
    Plus,
    Search,
    ScanLine,
    ShoppingCart,
    Trash2,
    UserRound,
    X,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import ProductThumb from '@/components/ui/ProductThumb';
import ReceiptModal from '@/components/ui/ReceiptModal';
import Modal from '@/components/ui/Modal';
import { EmptyState, PageLoader } from '@/components/ui/Feedback';
import api, { getErrorMessage } from '@/lib/api';
import { cn, formatCurrency, formatNumber } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Customer, Paginated, Product, Sale, StoreSetting } from '@/types';

interface PosItem {
    product: Product;
    quantity: number;
}

const paymentMethodLabels: Record<string, string> = {
    cash: 'Tunai',
    transfer: 'Transfer',
    qris: 'QRIS',
    card: 'Kartu',
};

export default function PosPage() {
    const { notify } = useToast();
    const [products, setProducts] = useState<Product[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [store, setStore] = useState<StoreSetting | null>(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [scanCode, setScanCode] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [items, setItems] = useState<PosItem[]>([]);
    const [customerId, setCustomerId] = useState('');
    const [discount, setDiscount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [paid, setPaid] = useState('');
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [receipt, setReceipt] = useState<Sale | null>(null);
    const [paymentConfirmationOpen, setPaymentConfirmationOpen] = useState(false);
    const [paymentVerified, setPaymentVerified] = useState(false);
    const scanInputRef = useRef<HTMLInputElement>(null);

    const loadProducts = async () => {
        const response = await api.get<{ data: Product[] }>('/cashier/pos/products');
        setProducts(response.data.data);
    };

    useEffect(() => {
        Promise.all([
            api.get<{ data: Product[] }>('/cashier/pos/products'),
            api.get<Paginated<Customer>>('/cashier/customers', { params: { per_page: 100 } }),
            api.get<{ data: StoreSetting }>('/cashier/settings'),
        ])
            .then(([productResponse, customerResponse, storeResponse]) => {
                setProducts(productResponse.data.data);
                setCustomers(customerResponse.data.data);
                setStore(storeResponse.data.data);
            })
            .catch((error) => notify(getErrorMessage(error), 'error'))
            .finally(() => setLoading(false));
    }, [notify]);

    const categories = useMemo(() => {
        const map = new Map<number, string>();

        products.forEach((product) => {
            if (product.category) {
                map.set(product.category.id, product.category.name);
            }
        });

        return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
    }, [products]);

    const filteredProducts = useMemo(() => {
        const keyword = search.toLowerCase();

        return products.filter((product) => {
            const matchesSearch =
                !keyword ||
                product.name.toLowerCase().includes(keyword) ||
                product.sku.toLowerCase().includes(keyword) ||
                (product.barcode?.toLowerCase().includes(keyword) ?? false);
            const matchesCategory = !categoryId || String(product.category_id) === categoryId;

            return matchesSearch && matchesCategory;
        });
    }, [products, search, categoryId]);

    const subtotal = items.reduce((total, item) => total + item.product.selling_price * item.quantity, 0);
    const discountValue = Math.min(Math.max(Number(discount || 0), 0), subtotal);
    const taxPercent = store?.tax_percent ?? 0;
    const tax = ((subtotal - discountValue) * taxPercent) / 100;
    const total = subtotal - discountValue + tax;
    const paidValue = paid.trim() === '' ? null : Number(paid);
    const hasValidPayment = paidValue !== null && Number.isFinite(paidValue);
    const paymentIsSufficient = hasValidPayment && paidValue >= total;
    const change = hasValidPayment ? paidValue - total : -total;
    const itemCount = items.reduce((count, item) => count + item.quantity, 0);

    const addProduct = (product: Product) => {
        if (product.stock <= 0) {
            notify('Stok produk habis.', 'error');

            return;
        }

        setItems((current) => {
            const existing = current.find((item) => item.product.id === product.id);

            if (existing) {
                if (existing.quantity >= product.stock) {
                    notify(`Stok ${product.name} hanya ${product.stock} ${product.unit}.`, 'warning');

                    return current;
                }

                return current.map((item) =>
                    item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
                );
            }

            return [...current, { product, quantity: 1 }];
        });
        scanInputRef.current?.focus();
    };

    const scanProduct = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const code = scanCode.trim().toLowerCase();
        const product = products.find(
            (item) => item.sku.toLowerCase() === code || item.barcode?.toLowerCase() === code,
        );

        if (!product) {
            notify(`Kode produk "${scanCode.trim()}" tidak ditemukan.`, 'error');
            setScanCode('');
            return;
        }

        addProduct(product);
        setScanCode('');
    };

    const updateQuantity = (productId: number, quantity: number) => {
        setItems((current) =>
            current
                .map((item) => {
                    if (item.product.id !== productId) {
                        return item;
                    }

                    const nextQuantity = Math.min(Math.max(quantity, 0), item.product.stock);

                    return { ...item, quantity: nextQuantity };
                })
                .filter((item) => item.quantity > 0),
        );
    };

    const removeItem = (productId: number) => {
        setItems((current) => current.filter((item) => item.product.id !== productId));
    };

    const resetTransaction = () => {
        setItems([]);
        setCustomerId('');
        setDiscount('');
        setPaymentMethod('cash');
        setPaid('');
        setNotes('');
    };

    const requestPaymentConfirmation = () => {
        if (items.length === 0) {
            notify('Tambahkan minimal satu produk ke keranjang.', 'error');

            return;
        }

        if (!hasValidPayment) {
            notify('Masukkan jumlah pembayaran terlebih dahulu.', 'error');

            return;
        }

        if (!paymentIsSufficient) {
            notify('Jumlah pembayaran kurang dari total transaksi.', 'error');

            return;
        }

        setPaymentVerified(false);
        setPaymentConfirmationOpen(true);
    };

    const submit = async () => {
        if (!paymentVerified) {
            notify('Verifikasi pembayaran sebelum menyimpan transaksi.', 'error');
            return;
        }

        setSubmitting(true);

        try {
            const response = await api.post<{ message: string; data: Sale }>('/cashier/sales', {
                customer_id: customerId ? Number(customerId) : null,
                items: items.map((item) => ({
                    product_id: item.product.id,
                    quantity: item.quantity,
                })),
                discount: discountValue,
                paid: paidValue,
                payment_method: paymentMethod,
                notes: notes || null,
            });
            notify(response.data.message);
            setPaymentConfirmationOpen(false);
            setReceipt(response.data.data);
            resetTransaction();
            await loadProducts();
        } catch (submitError) {
            notify(getErrorMessage(submitError), 'error');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <PageLoader label="Menyiapkan kasir..." />;
    }

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Area Kasir"
                title="Kasir / POS"
                description="Pindai SKU atau pilih produk, atur pembayaran, lalu cetak struk."
            />

            <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
                <div className="space-y-4">
                    <form onSubmit={scanProduct} className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                            <ScanLine className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <label htmlFor="product-scan" className="block text-xs font-bold text-slate-800">Scan produk</label>
                            <p className="mt-0.5 text-[10px] text-slate-500">Arahkan scanner barcode ke SKU produk. Scanner akan mengirim kode lalu Enter.</p>
                        </div>
                        <input
                            id="product-scan"
                            ref={scanInputRef}
                            autoFocus
                            value={scanCode}
                            onChange={(event) => setScanCode(event.target.value)}
                            placeholder="Scan atau ketik SKU..."
                            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 sm:max-w-xs"
                        />
                        <button type="submit" className="h-11 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white transition hover:bg-emerald-700">Tambah</button>
                    </form>
                    <div className="card-surface p-4">
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Cari nama produk atau SKU..."
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                                />
                            </div>
                            <select
                                value={categoryId}
                                onChange={(event) => setCategoryId(event.target.value)}
                                className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                            >
                                <option value="">Semua kategori</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => setCategoryId('')}
                                className={cn(
                                    'rounded-full px-3 py-1.5 text-[11px] font-semibold transition',
                                    categoryId === ''
                                        ? 'bg-navy-900 text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                                )}
                            >
                                Semua
                            </button>
                            {categories.map((category) => (
                                <button
                                    key={category.id}
                                    type="button"
                                    onClick={() => setCategoryId(String(category.id))}
                                    className={cn(
                                        'rounded-full px-3 py-1.5 text-[11px] font-semibold transition',
                                        categoryId === String(category.id)
                                            ? 'bg-navy-900 text-white'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                                    )}
                                >
                                    {category.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {filteredProducts.length === 0 ? (
                        <div className="card-surface">
                            <EmptyState
                                title="Produk tidak ditemukan"
                                description="Coba kata kunci lain atau ubah filter kategori."
                                icon={Package}
                            />
                        </div>
                    ) : (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                            {filteredProducts.map((product) => {
                                const inCart = items.find((item) => item.product.id === product.id)?.quantity ?? 0;
                                const isMaxed = inCart >= product.stock;
                                const isOut = product.stock <= 0;

                                return (
                                    <button
                                        key={product.id}
                                        type="button"
                                        onClick={() => addProduct(product)}
                                        disabled={isOut || isMaxed}
                                        className={cn(
                                            'group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3 text-left shadow-sm transition',
                                            isOut || isMaxed
                                                ? 'cursor-not-allowed opacity-60'
                                                : 'hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md',
                                        )}
                                    >
                                        <div className="relative">
                                            <ProductThumb
                                                product={product}
                                                className="aspect-[4/3] w-full rounded-xl"
                                                iconClassName="h-9 w-9"
                                            />
                                            <span
                                                className={cn(
                                                    'absolute left-2 top-2 rounded-lg px-2 py-0.5 text-[10px] font-bold shadow-sm',
                                                    isOut
                                                        ? 'bg-rose-600 text-white'
                                                        : product.is_low_stock
                                                          ? 'bg-amber-500 text-white'
                                                          : 'bg-white/90 text-slate-700',
                                                )}
                                            >
                                                {isOut ? 'Habis' : `Stok ${product.stock}`}
                                            </span>
                                            {inCart > 0 && (
                                                <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-lg bg-emerald-600 px-1.5 text-[10px] font-bold text-white shadow-sm">
                                                    {inCart}
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-2.5 line-clamp-2 min-h-8 text-[11px] font-bold leading-4 text-slate-800">
                                            {product.name}
                                        </p>
                                        <div className="mt-1.5 flex items-end justify-between gap-1">
                                            <p className="text-xs font-extrabold text-emerald-700">
                                                {formatCurrency(product.selling_price)}
                                            </p>
                                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                                                <Plus className="h-4 w-4" />
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="xl:sticky xl:top-24 xl:self-start">
                    <div className="card-surface overflow-hidden">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div className="flex items-center gap-2">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-white">
                                    <ShoppingCart className="h-4 w-4" />
                                </span>
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900">Keranjang</h2>
                                    <p className="text-[10px] text-slate-500">{itemCount} item dipilih</p>
                                </div>
                            </div>
                            {items.length > 0 && (
                                <button
                                    type="button"
                                    onClick={resetTransaction}
                                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                    aria-label="Kosongkan keranjang"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        <div className="max-h-[280px] overflow-y-auto">
                            {items.length === 0 ? (
                                <div className="px-5 py-10 text-center">
                                    <ShoppingCart className="mx-auto h-8 w-8 text-slate-300" />
                                    <p className="mt-2 text-xs font-semibold text-slate-600">Keranjang masih kosong</p>
                                    <p className="mt-0.5 text-[11px] text-slate-400">Klik produk untuk menambahkan.</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-50">
                                    {items.map((item) => (
                                        <div key={item.product.id} className="px-4 py-3">
                                            <div className="flex items-start gap-2.5">
                                                <ProductThumb
                                                    product={item.product}
                                                    className="h-10 w-10 shrink-0 rounded-lg"
                                                    iconClassName="h-4 w-4"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-[11px] font-bold text-slate-800">
                                                        {item.product.name}
                                                    </p>
                                                    <p className="mt-0.5 text-[10px] text-slate-500">
                                                        {formatCurrency(item.product.selling_price)} · stok {item.product.stock}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(item.product.id)}
                                                    className="rounded-md p-1 text-slate-300 transition hover:bg-rose-50 hover:text-rose-600"
                                                    aria-label="Hapus item"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                            <div className="mt-2 flex items-center justify-between">
                                                <div className="flex items-center gap-1 rounded-lg border border-slate-200 p-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                                                        className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100"
                                                    >
                                                        <Minus className="h-3 w-3" />
                                                    </button>
                                                    <span className="w-7 text-center text-[11px] font-bold text-slate-800">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                                        disabled={item.quantity >= item.product.stock}
                                                        className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 disabled:opacity-30"
                                                    >
                                                        <Plus className="h-3 w-3" />
                                                    </button>
                                                </div>
                                                <p className="text-xs font-bold text-slate-800">
                                                    {formatCurrency(item.product.selling_price * item.quantity)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="space-y-3 border-t border-slate-100 bg-slate-50/50 px-4 py-4">
                            <div className="relative">
                                <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <select
                                    value={customerId}
                                    onChange={(event) => setCustomerId(event.target.value)}
                                    className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                                >
                                    <option value="">Pelanggan Umum</option>
                                    {customers.map((customer) => (
                                        <option key={customer.id} value={customer.id}>
                                            {customer.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5 text-xs">
                                <div className="flex justify-between text-slate-500">
                                    <span>Subtotal</span>
                                    <span className="font-semibold text-slate-800">{formatCurrency(subtotal)}</span>
                                </div>
                                <div className="flex items-center justify-between gap-2 text-slate-500">
                                    <span>Diskon</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={subtotal}
                                        value={discount}
                                        onChange={(event) => setDiscount(event.target.value)}
                                        placeholder="0"
                                        className="h-8 w-28 rounded-lg border border-slate-200 bg-white px-2 text-right text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
                                    />
                                </div>
                                <div className="flex justify-between text-slate-500">
                                    <span>Pajak ({taxPercent}%)</span>
                                    <span className="font-semibold text-slate-800">{formatCurrency(tax)}</span>
                                </div>
                                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                                    <span>Total</span>
                                    <span>{formatCurrency(total)}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <select
                                    value={paymentMethod}
                                    onChange={(event) => setPaymentMethod(event.target.value)}
                                    className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                                >
                                    <option value="cash">Tunai</option>
                                    <option value="transfer">Transfer</option>
                                    <option value="qris">QRIS</option>
                                    <option value="card">Kartu</option>
                                </select>
                                <input
                                    type="number"
                                    min={0}
                                    step="any"
                                    inputMode="decimal"
                                    required
                                    value={paid}
                                    onChange={(event) => setPaid(event.target.value)}
                                    placeholder="Jumlah dibayar"
                                    aria-label="Jumlah pembayaran diterima"
                                    aria-invalid={paid !== '' && !paymentIsSufficient}
                                    className={cn(
                                        'h-10 rounded-xl border bg-white px-2.5 text-right text-xs font-semibold text-slate-800 shadow-sm focus:outline-none focus:ring-4',
                                        paid !== '' && !paymentIsSufficient
                                            ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10'
                                            : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10',
                                    )}
                                />
                            </div>
                            {!paymentIsSufficient && (
                                <p className="text-[11px] font-medium text-rose-600" role="alert">
                                    {hasValidPayment
                                        ? `Pembayaran kurang ${formatCurrency(total - paidValue)}.`
                                        : 'Masukkan jumlah pembayaran sebelum memproses transaksi.'}
                                </p>
                            )}

                            <div className="flex flex-wrap gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setPaid(String(Math.round(total)))}
                                    className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50"
                                >
                                    Uang Pas
                                </button>
                                {[50000, 100000, 200000].map((amount) => (
                                    <button
                                        key={amount}
                                        type="button"
                                        onClick={() => setPaid(String(amount))}
                                        className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50"
                                    >
                                        {formatNumber(amount)}
                                    </button>
                                ))}
                            </div>

                            <div className="flex justify-between text-xs">
                                <span className="text-slate-500">Kembalian</span>
                                <span className={cn('font-bold', change < 0 ? 'text-rose-600' : 'text-emerald-700')}>
                                    {formatCurrency(Math.max(change, 0))}
                                </span>
                            </div>

                            <textarea
                                value={notes}
                                onChange={(event) => setNotes(event.target.value)}
                                placeholder="Catatan transaksi (opsional)"
                                rows={2}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                            />

                            <Button
                                onClick={requestPaymentConfirmation}
                                loading={submitting}
                                disabled={items.length === 0 || !paymentIsSufficient}
                                className="w-full"
                                size="lg"
                                icon={<CheckCircle2 className="h-4 w-4" />}
                            >
                                Proses Pembayaran
                            </Button>
                            <p className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                                <Banknote className="h-3 w-3" /> Total dihitung otomatis oleh sistem
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <ReceiptModal open={receipt !== null} onClose={() => setReceipt(null)} sale={receipt} store={store} />
            <Modal
                open={paymentConfirmationOpen}
                onClose={() => {
                    setPaymentConfirmationOpen(false);
                    setPaymentVerified(false);
                }}
                title="Verifikasi Pembayaran"
                subtitle="Periksa nominal dan pastikan pembayaran sudah diterima sebelum nota dibuat."
                footer={
                    <>
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setPaymentConfirmationOpen(false);
                                setPaymentVerified(false);
                            }}
                            disabled={submitting}
                        >
                            Kembali
                        </Button>
                        <Button
                            onClick={submit}
                            loading={submitting}
                            disabled={!paymentVerified}
                            icon={<CheckCircle2 className="h-4 w-4" />}
                        >
                            Pembayaran Terverifikasi
                        </Button>
                    </>
                }
            >
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Metode</p>
                            <p className="mt-1 text-sm font-bold text-slate-800">
                                {paymentMethodLabels[paymentMethod] ?? paymentMethod}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Total transaksi</p>
                            <p className="mt-1 text-sm font-extrabold text-slate-900">{formatCurrency(total)}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Diterima</p>
                            <p className="mt-1 text-sm font-bold text-slate-800">{formatCurrency(paidValue)}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Kembalian</p>
                            <p className="mt-1 text-sm font-bold text-emerald-700">{formatCurrency(Math.max(change, 0))}</p>
                        </div>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-600">
                        {paymentMethod === 'cash'
                            ? 'Pastikan uang tunai dari pelanggan sudah diterima dan jumlahnya sesuai.'
                            : 'Periksa aplikasi pembayaran atau mutasi rekening dan pastikan status transaksi berhasil.'}
                    </p>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5">
                        <input
                            type="checkbox"
                            checked={paymentVerified}
                            onChange={(event) => setPaymentVerified(event.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-xs font-semibold leading-relaxed text-slate-700">
                            Saya sudah menerima atau memverifikasi pembayaran ini.
                        </span>
                    </label>
                    <p className="text-[11px] text-slate-500">Nota hanya dibuat setelah pembayaran terverifikasi dan transaksi berhasil disimpan.</p>
                </div>
            </Modal>
        </div>
    );
}
