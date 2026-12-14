import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    CalendarDays,
    ClipboardList,
    Eye,
    Plus,
    Trash2,
    Truck,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import SearchInput from '@/components/ui/SearchInput';
import Pagination from '@/components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '@/components/ui/Feedback';
import Modal from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { formatCurrency, formatDate, formatDateTime, todayISO } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Paginated, Product, Purchase, Supplier } from '@/types';

interface PurchaseItemForm {
    product_id: string;
    quantity: string;
    unit_cost: string;
}

const emptyItem: PurchaseItemForm = { product_id: '', quantity: '1', unit_cost: '' };

export default function PurchasesPage() {
    const { notify } = useToast();
    const [purchases, setPurchases] = useState<Purchase[]>([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 });
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [supplierId, setSupplierId] = useState('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [detail, setDetail] = useState<Purchase | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [formSupplier, setFormSupplier] = useState('');
    const [purchaseDate, setPurchaseDate] = useState(todayISO());
    const [items, setItems] = useState<PurchaseItemForm[]>([{ ...emptyItem }]);
    const [discount, setDiscount] = useState('');
    const [notes, setNotes] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        Promise.all([
            api.get<Paginated<Supplier>>('/admin/suppliers', { params: { per_page: 100, status: 'active' } }),
            api.get<{ data: Product[] }>('/admin/catalog/active-products'),
        ])
            .then(([supplierResponse, productResponse]) => {
                setSuppliers(supplierResponse.data.data);
                setProducts(productResponse.data.data);
            })
            .catch(() => undefined);
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<Paginated<Purchase>>('/admin/purchases', {
                params: {
                    search: search || undefined,
                    supplier_id: supplierId || undefined,
                    from: from || undefined,
                    to: to || undefined,
                    page,
                    per_page: 15,
                },
            });
            setPurchases(response.data.data);
            setMeta({
                current_page: response.data.meta.current_page,
                last_page: response.data.meta.last_page,
                total: response.data.meta.total,
                from: response.data.meta.from ?? 0,
                to: response.data.meta.to ?? 0,
            });
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, [search, supplierId, from, to, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const subtotal = useMemo(
        () =>
            items.reduce(
                (total, item) => total + Number(item.quantity || 0) * Number(item.unit_cost || 0),
                0,
            ),
        [items],
    );
    const discountValue = Math.min(Math.max(Number(discount || 0), 0), subtotal);
    const total = subtotal - discountValue;

    const openCreate = () => {
        setFormSupplier('');
        setPurchaseDate(todayISO());
        setItems([{ ...emptyItem }]);
        setDiscount('');
        setNotes('');
        setErrors({});
        setModalOpen(true);
    };

    const updateItem = (index: number, key: keyof PurchaseItemForm, value: string) => {
        setItems((current) =>
            current.map((item, itemIndex) => {
                if (itemIndex !== index) {
                    return item;
                }

                if (key === 'product_id') {
                    const product = products.find((candidate) => String(candidate.id) === value);

                    return {
                        ...item,
                        product_id: value,
                        unit_cost: product?.purchase_price ? String(product.purchase_price) : item.unit_cost,
                    };
                }

                return { ...item, [key]: value };
            }),
        );
        setErrors((current) => {
            const next = { ...current };
            delete next[`items.${index}.${key}`];
            return next;
        });
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setErrors({});

        try {
            await api.post('/admin/purchases', {
                supplier_id: Number(formSupplier),
                purchase_date: purchaseDate,
                items: items.map((item) => ({
                    product_id: Number(item.product_id),
                    quantity: Number(item.quantity),
                    unit_cost: Number(item.unit_cost),
                })),
                discount: discountValue,
                notes: notes || null,
            });
            notify('Pembelian berhasil dicatat dan stok telah ditambahkan.');
            setModalOpen(false);
            await load();
        } catch (saveError) {
            setErrors(getFieldErrors(saveError));
            notify(getErrorMessage(saveError), 'error');
        } finally {
            setSaving(false);
        }
    };

    const openDetail = async (purchase: Purchase) => {
        setDetail(purchase);
        setDetailLoading(true);

        try {
            const response = await api.get<{ data: Purchase }>(`/admin/purchases/${purchase.id}`);
            setDetail(response.data.data);
        } catch (detailError) {
            notify(getErrorMessage(detailError), 'error');
        } finally {
            setDetailLoading(false);
        }
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Transaksi"
                title="Pembelian"
                description="Catat pembelian stok dari supplier dan pantau riwayatnya."
                actions={
                    <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                        Catat Pembelian
                    </Button>
                }
            />

            <div className="card-surface overflow-hidden">
                <div className="space-y-3 border-b border-slate-100 p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <form
                            className="flex-1"
                            onSubmit={(event) => {
                                event.preventDefault();
                                setPage(1);
                                setSearch(searchInput.trim());
                            }}
                        >
                            <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Cari nomor invoice pembelian..." />
                        </form>
                        <select
                            value={supplierId}
                            onChange={(event) => {
                                setSupplierId(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 shadow-sm focus:outline-none"
                        >
                            <option value="">Semua supplier</option>
                            {suppliers.map((supplier) => (
                                <option key={supplier.id} value={supplier.id}>
                                    {supplier.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                            <CalendarDays className="h-3.5 w-3.5" /> Rentang tanggal
                        </span>
                        <input
                            type="date"
                            value={from}
                            onChange={(event) => {
                                setFrom(event.target.value);
                                setPage(1);
                            }}
                            className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-600 shadow-sm focus:outline-none"
                        />
                        <span className="text-xs text-slate-400">s/d</span>
                        <input
                            type="date"
                            value={to}
                            onChange={(event) => {
                                setTo(event.target.value);
                                setPage(1);
                            }}
                            className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-600 shadow-sm focus:outline-none"
                        />
                        <span className="ml-auto text-xs font-medium text-slate-500">{meta.total} pembelian</span>
                    </div>
                </div>

                {loading ? (
                    <PageLoader label="Memuat pembelian..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={load} />
                ) : purchases.length === 0 ? (
                    <EmptyState
                        title="Belum ada pembelian"
                        description="Catat pembelian pertama untuk menambah stok dari supplier."
                        icon={ClipboardList}
                        action={<Button size="sm" onClick={openCreate} icon={<Plus className="h-4 w-4" />}>Catat Pembelian</Button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        <th className="px-5 py-3">Invoice</th>
                                        <th className="px-4 py-3">Tanggal</th>
                                        <th className="px-4 py-3">Supplier</th>
                                        <th className="px-4 py-3">Petugas</th>
                                        <th className="px-4 py-3 text-center">Item</th>
                                        <th className="px-4 py-3 text-right">Diskon</th>
                                        <th className="px-4 py-3 text-right">Total</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {purchases.map((purchase) => (
                                        <tr key={purchase.id} className="transition hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openDetail(purchase)}
                                                    className="text-xs font-bold text-slate-800 hover:text-emerald-700"
                                                >
                                                    {purchase.invoice_number}
                                                </button>
                                                <p className="mt-0.5 text-[10px] text-slate-400">{formatDateTime(purchase.created_at)}</p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-500">{formatDate(purchase.purchase_date)}</td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                                                        <Truck className="h-3.5 w-3.5" />
                                                    </span>
                                                    <span className="text-xs text-slate-600">{purchase.supplier?.name ?? '-'}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600">{purchase.user?.name ?? '-'}</td>
                                            <td className="px-4 py-3.5 text-center text-xs font-semibold text-slate-700">
                                                {purchase.details_count ?? '-'}
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-xs text-slate-500">
                                                {formatCurrency(purchase.discount)}
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-xs font-bold text-slate-800">
                                                {formatCurrency(purchase.total)}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-600/20" dot>
                                                    {purchase.status === 'received' ? 'Diterima' : purchase.status}
                                                </Badge>
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => openDetail(purchase)}
                                                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                                    aria-label="Detail pembelian"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            currentPage={meta.current_page}
                            lastPage={meta.last_page}
                            total={meta.total}
                            from={meta.from}
                            to={meta.to}
                            onPageChange={setPage}
                        />
                    </>
                )}
            </div>

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title="Catat Pembelian"
                subtitle="Stok produk akan otomatis bertambah setelah disimpan."
                size="xl"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
                            Batal
                        </Button>
                        <Button onClick={submit} loading={saving} disabled={items.every((item) => !item.product_id)}>
                            Simpan Pembelian
                        </Button>
                    </>
                }
            >
                <form onSubmit={submit} className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Select
                            label="Supplier"
                            name="supplier_id"
                            required
                            value={formSupplier}
                            onChange={(event) => setFormSupplier(event.target.value)}
                            error={errors.supplier_id}
                            placeholder="Pilih supplier"
                            options={suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }))}
                        />
                        <Input
                            label="Tanggal Pembelian"
                            name="purchase_date"
                            type="date"
                            required
                            value={purchaseDate}
                            onChange={(event) => setPurchaseDate(event.target.value)}
                            error={errors.purchase_date}
                        />
                    </div>

                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <p className="text-sm font-semibold text-slate-700">Item Pembelian</p>
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                icon={<Plus className="h-3.5 w-3.5" />}
                                onClick={() => setItems((current) => [...current, { ...emptyItem }])}
                            >
                                Tambah Item
                            </Button>
                        </div>
                        <div className="space-y-2">
                            {items.map((item, index) => (
                                <div key={index} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                                    <div className="grid gap-2 sm:grid-cols-[1fr_90px_130px_auto]">
                                        <select
                                            value={item.product_id}
                                            onChange={(event) => updateItem(index, 'product_id', event.target.value)}
                                            className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
                                        >
                                            <option value="">Pilih produk</option>
                                            {products.map((product) => (
                                                <option key={product.id} value={product.id}>
                                                    {product.name} ({product.sku})
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="number"
                                            min={1}
                                            value={item.quantity}
                                            onChange={(event) => updateItem(index, 'quantity', event.target.value)}
                                            placeholder="Qty"
                                            className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
                                        />
                                        <input
                                            type="number"
                                            min={0}
                                            value={item.unit_cost}
                                            onChange={(event) => updateItem(index, 'unit_cost', event.target.value)}
                                            placeholder="Harga beli"
                                            className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                                            disabled={items.length === 1}
                                            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                                            aria-label="Hapus item"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <p className="mt-1.5 text-right text-[10px] text-slate-400">
                                        Subtotal: {formatCurrency(Number(item.quantity || 0) * Number(item.unit_cost || 0))}
                                    </p>
                                </div>
                            ))}
                        </div>
                        {Object.entries(errors).filter(([key]) => key.startsWith('items')).length > 0 && (
                            <p className="mt-2 text-xs font-medium text-rose-600">
                                {Object.entries(errors).find(([key]) => key.startsWith('items'))?.[1]}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Diskon"
                            name="discount"
                            type="number"
                            min={0}
                            value={discount}
                            onChange={(event) => setDiscount(event.target.value)}
                            error={errors.discount}
                            placeholder="0"
                        />
                        <div className="rounded-xl bg-slate-50 px-4 py-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Total Pembelian</p>
                            <p className="mt-1 text-xl font-extrabold text-slate-900">{formatCurrency(total)}</p>
                            <p className="mt-0.5 text-[10px] text-slate-500">Subtotal {formatCurrency(subtotal)}</p>
                        </div>
                    </div>

                    <Textarea
                        label="Catatan"
                        name="notes"
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        error={errors.notes}
                        placeholder="Catatan pembelian (opsional)..."
                    />
                </form>
            </Modal>

            <Modal
                open={detail !== null}
                onClose={() => setDetail(null)}
                title="Detail Pembelian"
                subtitle={detail?.invoice_number}
                size="lg"
                footer={
                    <Button variant="secondary" onClick={() => setDetail(null)}>
                        Tutup
                    </Button>
                }
            >
                {detail && (
                    <div className="space-y-5">
                        {detailLoading ? (
                            <PageLoader label="Memuat detail..." />
                        ) : (
                            <>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Supplier</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">{detail.supplier?.name ?? '-'}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Tanggal</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(detail.purchase_date)}</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Petugas</p>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">{detail.user?.name ?? '-'}</p>
                                    </div>
                                </div>

                                <div className="overflow-hidden rounded-xl border border-slate-200">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                                <th className="px-4 py-2.5">Produk</th>
                                                <th className="px-3 py-2.5 text-center">Qty</th>
                                                <th className="px-3 py-2.5 text-right">Harga Beli</th>
                                                <th className="px-4 py-2.5 text-right">Subtotal</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {(detail.details ?? []).map((item) => (
                                                <tr key={item.id}>
                                                    <td className="px-4 py-2.5 text-xs font-semibold text-slate-700">
                                                        {item.product_name ?? 'Produk'}
                                                        <span className="ml-1 text-[10px] font-normal text-slate-400">{item.sku}</span>
                                                    </td>
                                                    <td className="px-3 py-2.5 text-center text-xs text-slate-600">{item.quantity}</td>
                                                    <td className="px-3 py-2.5 text-right text-xs text-slate-600">
                                                        {formatCurrency(item.unit_cost)}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right text-xs font-semibold text-slate-800">
                                                        {formatCurrency(item.subtotal)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="ml-auto max-w-xs space-y-1.5 text-xs">
                                    <div className="flex justify-between text-slate-500">
                                        <span>Subtotal</span>
                                        <span>{formatCurrency(detail.subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-slate-500">
                                        <span>Diskon</span>
                                        <span>-{formatCurrency(detail.discount)}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                                        <span>Total</span>
                                        <span>{formatCurrency(detail.total)}</span>
                                    </div>
                                </div>

                                {detail.notes && (
                                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Catatan</p>
                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{detail.notes}</p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}
            </Modal>
        </div>
    );
}
