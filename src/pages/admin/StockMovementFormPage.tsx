import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Boxes,
    Info,
    Package,
    Save,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { EmptyState, PageLoader } from '@/components/ui/Feedback';
import ProductThumb from '@/components/ui/ProductThumb';
import api, { getErrorMessage } from '@/lib/api';
import { formatDateTime, formatNumber } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Paginated, Product, StockMovement } from '@/types';

interface StockMovementFormPageProps {
    type: 'in' | 'out';
}

export default function StockMovementFormPage({ type }: StockMovementFormPageProps) {
    const isIn = type === 'in';
    const { notify } = useToast();
    const [searchParams] = useSearchParams();
    const [products, setProducts] = useState<Product[]>([]);
    const [movements, setMovements] = useState<StockMovement[]>([]);
    const [loading, setLoading] = useState(true);
    const [productId, setProductId] = useState(searchParams.get('product_id') ?? '');
    const [quantity, setQuantity] = useState('');
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const load = async () => {
        setLoading(true);

        try {
            const [productResponse, movementResponse] = await Promise.all([
                api.get<{ data: Product[] }>('/admin/catalog/active-products'),
                api.get<Paginated<StockMovement>>('/admin/stock/movements', {
                    params: { type, per_page: 8 },
                }),
            ]);
            setProducts(productResponse.data.data);
            setMovements(movementResponse.data.data);
        } catch (loadError) {
            notify(getErrorMessage(loadError), 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [type]);

    const selected = useMemo(
        () => products.find((product) => String(product.id) === productId) ?? null,
        [products, productId],
    );

    const quantityNumber = Number(quantity || 0);
    const resultingStock = selected
        ? isIn
            ? selected.stock + quantityNumber
            : selected.stock - quantityNumber
        : 0;

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!selected) {
            notify('Pilih produk terlebih dahulu.', 'error');

            return;
        }

        if (!isIn && quantityNumber > selected.stock) {
            notify(`Stok ${selected.name} hanya ${selected.stock} ${selected.unit}.`, 'error');

            return;
        }

        setSubmitting(true);

        try {
            const response = await api.post<{ message: string }>(`/admin/stock/${type}`, {
                product_id: selected.id,
                quantity: quantityNumber,
                notes: notes || null,
            });
            notify(response.data.message);
            setQuantity('');
            setNotes('');
            await load();
        } catch (submitError) {
            notify(getErrorMessage(submitError), 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const Icon = isIn ? ArrowDownToLine : ArrowUpFromLine;

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Inventori"
                title={isIn ? 'Stok Masuk' : 'Stok Keluar'}
                description={
                    isIn
                        ? 'Catat penambahan stok di luar transaksi pembelian, misalnya retur supplier atau koreksi stok.'
                        : 'Catat pengurangan stok untuk barang rusak, hilang, atau kebutuhan operasional toko.'
                }
                actions={
                    <Link
                        to={isIn ? '/admin/stock/out' : '/admin/stock/in'}
                        className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                    >
                        {isIn ? <ArrowUpFromLine className="h-4 w-4" /> : <ArrowDownToLine className="h-4 w-4" />}
                        {isIn ? 'Catat Stok Keluar' : 'Catat Stok Masuk'}
                    </Link>
                }
            />

            {loading ? (
                <PageLoader label="Memuat data produk..." />
            ) : (
                <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
                    <form onSubmit={submit} className="card-surface p-5 sm:p-6">
                        <div className="mb-5 flex items-center gap-2">
                            <span
                                className={
                                    isIn
                                        ? 'flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600'
                                        : 'flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600'
                                }
                            >
                                <Icon className="h-4 w-4" />
                            </span>
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">
                                    Form {isIn ? 'Stok Masuk' : 'Stok Keluar'}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {isIn ? 'Stok akan ditambahkan secara otomatis.' : 'Stok akan dikurangi secara otomatis.'}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <Select
                                label="Produk"
                                name="product_id"
                                required
                                value={productId}
                                onChange={(event) => setProductId(event.target.value)}
                                placeholder="Pilih produk"
                                options={products.map((product) => ({
                                    value: product.id,
                                    label: `${product.name} (${product.sku}) · stok ${product.stock}`,
                                }))}
                            />

                            <Input
                                label={`Jumlah ${isIn ? 'Masuk' : 'Keluar'}`}
                                name="quantity"
                                type="number"
                                min={1}
                                required
                                value={quantity}
                                onChange={(event) => setQuantity(event.target.value)}
                                placeholder="0"
                                hint={
                                    selected
                                        ? `Stok tersedia: ${formatNumber(selected.stock)} ${selected.unit}`
                                        : 'Pilih produk untuk melihat stok tersedia.'
                                }
                            />

                            <Textarea
                                label="Catatan"
                                name="notes"
                                value={notes}
                                onChange={(event) => setNotes(event.target.value)}
                                placeholder={
                                    isIn
                                        ? 'Contoh: Retur dari supplier, koreksi stok opname...'
                                        : 'Contoh: Barang rusak, expired, kebutuhan display...'
                                }
                            />

                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-500">Stok saat ini</span>
                                    <span className="font-bold text-slate-800">
                                        {selected ? `${formatNumber(selected.stock)} ${selected.unit}` : '-'}
                                    </span>
                                </div>
                                <div className="mt-2 flex items-center justify-between text-xs">
                                    <span className="text-slate-500">Setelah transaksi</span>
                                    <span
                                        className={
                                            resultingStock < 0
                                                ? 'font-bold text-rose-600'
                                                : 'font-bold text-emerald-700'
                                        }
                                    >
                                        {selected ? `${formatNumber(resultingStock)} ${selected.unit}` : '-'}
                                    </span>
                                </div>
                            </div>

                            <Button
                                type="submit"
                                loading={submitting}
                                icon={<Save className="h-4 w-4" />}
                                className="w-full"
                                disabled={!selected || quantityNumber < 1}
                            >
                                Simpan {isIn ? 'Stok Masuk' : 'Stok Keluar'}
                            </Button>
                        </div>
                    </form>

                    <div className="space-y-5">
                        <section className="card-surface p-5 sm:p-6">
                            <h2 className="text-sm font-bold text-slate-900">Produk Terpilih</h2>
                            {selected ? (
                                <div className="mt-4">
                                    <div className="flex items-start gap-4">
                                        <ProductThumb
                                            product={selected}
                                            className="h-20 w-20 shrink-0 rounded-2xl"
                                            iconClassName="h-8 w-8"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold text-slate-900">{selected.name}</p>
                                            <p className="mt-0.5 text-[11px] text-slate-400">{selected.sku}</p>
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                <Badge>{selected.category?.name ?? '-'}</Badge>
                                                <Badge
                                                    tone={
                                                        selected.stock <= 0
                                                            ? 'bg-rose-50 text-rose-700 ring-rose-600/20'
                                                            : selected.is_low_stock
                                                              ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
                                                              : 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                                    }
                                                >
                                                    Stok {selected.stock} {selected.unit}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-4 grid grid-cols-2 gap-3">
                                        <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Minimum</p>
                                            <p className="mt-1 text-sm font-bold text-slate-800">{selected.min_stock} {selected.unit}</p>
                                        </div>
                                        <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Kategori</p>
                                            <p className="mt-1 truncate text-sm font-bold text-slate-800">{selected.category?.name ?? '-'}</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
                                    <Package className="mx-auto h-8 w-8 text-slate-300" />
                                    <p className="mt-2 text-xs text-slate-500">Pilih produk dari daftar untuk melihat detail.</p>
                                </div>
                            )}
                        </section>

                        <section className="card-surface overflow-hidden">
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                                <h2 className="text-sm font-bold text-slate-900">
                                    Riwayat {isIn ? 'Stok Masuk' : 'Stok Keluar'}
                                </h2>
                                <Link to="/admin/stock" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">
                                    Manajemen stok
                                </Link>
                            </div>
                            {movements.length === 0 ? (
                                <EmptyState title="Belum ada riwayat" icon={Boxes} />
                            ) : (
                                <div className="divide-y divide-slate-50">
                                    {movements.map((movement) => (
                                        <div key={movement.id} className="flex items-center gap-3 px-5 py-3">
                                            <span
                                                className={
                                                    isIn
                                                        ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600'
                                                        : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600'
                                                }
                                            >
                                                <Icon className="h-3.5 w-3.5" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-semibold text-slate-700">
                                                    {movement.product?.name ?? 'Produk'}
                                                </p>
                                                <p className="mt-0.5 text-[10px] text-slate-400">
                                                    {formatDateTime(movement.created_at)} · oleh {movement.user?.name ?? 'Sistem'}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p
                                                    className={
                                                        isIn
                                                            ? 'text-xs font-bold text-emerald-700'
                                                            : 'text-xs font-bold text-rose-600'
                                                    }
                                                >
                                                    {isIn ? '+' : '-'}
                                                    {movement.quantity}
                                                </p>
                                                <p className="text-[10px] text-slate-400">stok {movement.stock_after}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        <div className="flex items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
                            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                            <p className="text-[11px] leading-relaxed text-sky-800">
                                Setiap perubahan stok tercatat dalam riwayat dan tidak dapat dihapus. Pastikan jumlah
                                dan catatan sudah benar sebelum menyimpan.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
