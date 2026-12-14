import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calculator, PackagePlus, Save, ScanLine, Sparkles } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/Field';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import ProductThumb from '@/components/ui/ProductThumb';
import BarcodePreview from '@/components/ui/BarcodePreview';
import { generateEan13 } from '@/lib/barcode';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { Category, Paginated, Product, Supplier } from '@/types';

interface FormState {
    name: string;
    sku: string;
    barcode: string;
    category_id: string;
    supplier_id: string;
    purchase_price: string;
    selling_price: string;
    stock: string;
    min_stock: string;
    unit: string;
    image: string;
    description: string;
    is_active: boolean;
}

const initialForm: FormState = {
    name: '',
    sku: '',
    barcode: '',
    category_id: '',
    supplier_id: '',
    purchase_price: '',
    selling_price: '',
    stock: '0',
    min_stock: '10',
    unit: 'pcs',
    image: '',
    description: '',
    is_active: true,
};

export default function ProductFormPage() {
    const { productId } = useParams();
    const navigate = useNavigate();
    const { notify } = useToast();
    const isEdit = Boolean(productId);
    const [form, setForm] = useState<FormState>(initialForm);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(isEdit);
    const [loadError, setLoadError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (!imageFile) {
            setImagePreview(null);
            return;
        }

        const previewUrl = URL.createObjectURL(imageFile);
        setImagePreview(previewUrl);

        return () => URL.revokeObjectURL(previewUrl);
    }, [imageFile]);

    useEffect(() => {
        setImageFile(null);

        Promise.all([
            api.get<Paginated<Category>>('/admin/categories', { params: { per_page: 100 } }),
            api.get<Paginated<Supplier>>('/admin/suppliers', { params: { per_page: 100 } }),
        ])
            .then(([categoryResponse, supplierResponse]) => {
                setCategories(categoryResponse.data.data);
                setSuppliers(supplierResponse.data.data);
            })
            .catch(() => undefined);
    }, []);

    useEffect(() => {
        if (!productId) {
            setLoading(false);

            return;
        }

        setLoading(true);
        api.get<{ data: Product }>(`/admin/products/${productId}`)
            .then((response) => {
                const product = response.data.data;
                setForm({
                    name: product.name,
                    sku: product.sku,
                    barcode: product.barcode ?? '',
                    category_id: String(product.category_id),
                    supplier_id: product.supplier_id ? String(product.supplier_id) : '',
                    purchase_price: String(product.purchase_price ?? ''),
                    selling_price: String(product.selling_price),
                    stock: String(product.stock),
                    min_stock: String(product.min_stock),
                    unit: product.unit,
                    image: product.image ?? '',
                    description: product.description ?? '',
                    is_active: product.is_active,
                });
            })
            .catch((error) => setLoadError(getErrorMessage(error)))
            .finally(() => setLoading(false));
    }, [productId]);

    const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((current) => ({ ...current, [key]: value }));
        setErrors((current) => {
            const next = { ...current };
            delete next[key];
            return next;
        });
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSubmitting(true);
        setErrors({});

        const payload = new FormData();
        payload.append('name', form.name);
        payload.append('sku', form.sku);
        payload.append('barcode', form.barcode);
        payload.append('category_id', form.category_id);
        payload.append('supplier_id', form.supplier_id);
        payload.append('purchase_price', form.purchase_price || '0');
        payload.append('selling_price', form.selling_price || '0');
        if (!isEdit) {
            payload.append('stock', form.stock || '0');
        }
        payload.append('min_stock', form.min_stock || '0');
        payload.append('unit', form.unit);
        payload.append('description', form.description);
        payload.append('is_active', form.is_active ? '1' : '0');
        if (imageFile) {
            payload.append('image', imageFile);
        }

        try {
            if (isEdit) {
                payload.append('_method', 'PUT');
                await api.post(`/admin/products/${productId}`, payload, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
                notify('Produk berhasil diperbarui.');
            } else {
                await api.post('/admin/products', payload, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
                notify('Produk berhasil ditambahkan.');
            }

            navigate('/admin/products');
        } catch (submitError) {
            setErrors(getFieldErrors(submitError));
            notify(getErrorMessage(submitError), 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const sellingPrice = Number(form.selling_price || 0);
    const purchasePrice = Number(form.purchase_price || 0);
    const margin = sellingPrice > 0 ? ((sellingPrice - purchasePrice) / sellingPrice) * 100 : 0;

    if (loading) {
        return <PageLoader label="Memuat data produk..." />;
    }

    if (loadError) {
        return <ErrorState message={loadError} onRetry={() => window.location.reload()} />;
    }

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Katalog Produk"
                title={isEdit ? 'Edit Produk' : 'Tambah Produk'}
                description={
                    isEdit
                        ? 'Perbarui informasi produk. Perubahan stok dilakukan melalui manajemen stok.'
                        : 'Daftarkan produk baru beserta harga dan stok awalnya.'
                }
                actions={
                    <Button
                        variant="secondary"
                        icon={<ArrowLeft className="h-4 w-4" />}
                        onClick={() => navigate('/admin/products')}
                    >
                        Kembali
                    </Button>
                }
            />

            <form onSubmit={submit} className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
                <div className="space-y-5">
                    <section className="card-surface p-5 sm:p-6">
                        <div className="mb-5 flex items-center gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <PackagePlus className="h-4 w-4" />
                            </span>
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">Informasi Produk</h2>
                                <p className="text-xs text-slate-500">Data utama yang tampil di katalog.</p>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Nama Produk"
                                name="name"
                                required
                                value={form.name}
                                onChange={(event) => update('name', event.target.value)}
                                error={errors.name}
                                placeholder="Contoh: Headphone Wireless NexaSound"
                                wrapperClassName="sm:col-span-2"
                            />
                            <Input
                                label="SKU"
                                name="sku"
                                required
                                value={form.sku}
                                onChange={(event) => update('sku', event.target.value.toUpperCase())}
                                error={errors.sku}
                                placeholder="NX-ELC-001"
                                hint="Kode unik produk untuk identifikasi."
                            />
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <label htmlFor="barcode" className="block text-xs font-semibold text-slate-700">Barcode Produk</label>
                                    <button
                                        type="button"
                                        onClick={() => update('barcode', generateEan13())}
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800"
                                    >
                                        <ScanLine className="h-3.5 w-3.5" /> Generate EAN-13
                                    </button>
                                </div>
                                <div className="relative">
                                    <ScanLine className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        id="barcode"
                                        name="barcode"
                                        autoFocus={!isEdit}
                                        value={form.barcode}
                                        onChange={(event) => update('barcode', event.target.value)}
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter') {
                                                event.preventDefault();
                                            }
                                        }}
                                        className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                                        placeholder="Scan atau generate barcode"
                                        aria-invalid={Boolean(errors.barcode)}
                                    />
                                </div>
                                {errors.barcode ? (
                                    <p className="text-xs font-medium text-rose-600">{errors.barcode}</p>
                                ) : (
                                    <p className="text-[11px] text-slate-500">Scan barcode yang sudah ada atau buat barcode EAN-13 untuk produk ini.</p>
                                )}
                                <BarcodePreview value={form.barcode} />
                            </div>
                            <Input
                                label="Satuan"
                                name="unit"
                                required
                                value={form.unit}
                                onChange={(event) => update('unit', event.target.value)}
                                error={errors.unit}
                                placeholder="pcs"
                            />
                            <Select
                                label="Kategori"
                                name="category_id"
                                required
                                value={form.category_id}
                                onChange={(event) => update('category_id', event.target.value)}
                                error={errors.category_id}
                                placeholder="Pilih kategori"
                                options={categories.map((category) => ({ value: category.id, label: category.name }))}
                            />
                            <Select
                                label="Supplier"
                                name="supplier_id"
                                value={form.supplier_id}
                                onChange={(event) => update('supplier_id', event.target.value)}
                                error={errors.supplier_id}
                                placeholder="Tanpa supplier"
                                options={suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }))}
                            />
                            <Textarea
                                label="Deskripsi"
                                name="description"
                                value={form.description}
                                onChange={(event) => update('description', event.target.value)}
                                error={errors.description}
                                placeholder="Jelaskan keunggulan dan detail produk..."
                                wrapperClassName="sm:col-span-2"
                            />
                            <div className="space-y-2 sm:col-span-2">
                                <label htmlFor="image" className="block text-xs font-semibold text-slate-700">Foto Produk</label>
                                <input
                                    id="image"
                                    name="image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
                                    aria-invalid={Boolean(errors.image)}
                                    className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-white text-sm text-slate-600 file:mr-3 file:cursor-pointer file:border-0 file:bg-emerald-50 file:px-4 file:py-2.5 file:text-xs file:font-bold file:text-emerald-700 hover:file:bg-emerald-100"
                                />
                                {errors.image ? (
                                    <p className="text-xs font-medium text-rose-600">{errors.image}</p>
                                ) : (
                                    <p className="text-[11px] text-slate-500">Pilih foto JPG, PNG, atau WebP maksimal 5 MB.</p>
                                )}
                                {imageFile && (
                                    <p className="text-[11px] font-medium text-emerald-700">Foto dipilih: {imageFile.name}</p>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="card-surface p-5 sm:p-6">
                        <div className="mb-5 flex items-center gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                                <Calculator className="h-4 w-4" />
                            </span>
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">Harga & Stok</h2>
                                <p className="text-xs text-slate-500">Semua nominal dalam Rupiah.</p>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Harga Beli"
                                name="purchase_price"
                                type="number"
                                min={0}
                                required
                                value={form.purchase_price}
                                onChange={(event) => update('purchase_price', event.target.value)}
                                error={errors.purchase_price}
                                placeholder="0"
                            />
                            <Input
                                label="Harga Jual"
                                name="selling_price"
                                type="number"
                                min={0}
                                required
                                value={form.selling_price}
                                onChange={(event) => update('selling_price', event.target.value)}
                                error={errors.selling_price}
                                placeholder="0"
                            />
                            <Input
                                label={isEdit ? 'Stok Saat Ini' : 'Stok Awal'}
                                name="stock"
                                type="number"
                                min={0}
                                required={!isEdit}
                                disabled={isEdit}
                                value={form.stock}
                                onChange={(event) => update('stock', event.target.value)}
                                error={errors.stock}
                                hint={isEdit ? 'Gunakan menu Manajemen Stok untuk menyesuaikan stok.' : 'Stok awal akan dicatat sebagai stok masuk.'}
                            />
                            <Input
                                label="Stok Minimum"
                                name="min_stock"
                                type="number"
                                min={0}
                                required
                                value={form.min_stock}
                                onChange={(event) => update('min_stock', event.target.value)}
                                error={errors.min_stock}
                                hint="Peringatan muncul saat stok mencapai angka ini."
                            />
                        </div>

                        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Margin Kotor</p>
                            <p className="mt-1 text-lg font-extrabold text-emerald-800">{margin.toFixed(1)}%</p>
                            <p className="mt-0.5 text-[11px] text-emerald-700/80">
                                Potensi laba per unit: {formatCurrency(Math.max(0, sellingPrice - purchasePrice))}
                            </p>
                        </div>
                    </section>
                </div>

                <div className="space-y-5">
                    <section className="card-surface p-5 sm:p-6">
                        <div className="mb-4 flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-amber-500" />
                            <h2 className="text-sm font-bold text-slate-900">Pratinjau</h2>
                        </div>
                        <ProductThumb
                            product={{
                                name: form.name || 'Nama Produk',
                                image: imagePreview ?? form.image ?? null,
                                category: categories.find((category) => String(category.id) === form.category_id),
                            }}
                            className="aspect-[4/3] w-full rounded-2xl"
                            iconClassName="h-12 w-12"
                        />
                        <h3 className="mt-4 line-clamp-2 text-sm font-bold text-slate-900">
                            {form.name || 'Nama Produk Baru'}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                            {categories.find((category) => String(category.id) === form.category_id)?.name ?? 'Kategori'}
                        </p>
                        <p className="mt-2 text-lg font-extrabold text-emerald-700">
                            {formatCurrency(Number(form.selling_price || 0))}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                            Stok: {form.stock || 0} {form.unit || 'pcs'}
                        </p>
                    </section>

                    <section className="card-surface space-y-4 p-5 sm:p-6">
                        <h2 className="text-sm font-bold text-slate-900">Visibilitas</h2>
                        <Checkbox
                            label="Produk aktif"
                            description="Produk aktif akan tampil di katalog pelanggan."
                            name="is_active"
                            checked={form.is_active}
                            onChange={(event) => update('is_active', event.target.checked)}
                        />
                        <div className="flex flex-col gap-2 pt-1">
                            <Button type="submit" loading={submitting} icon={<Save className="h-4 w-4" />}>
                                {isEdit ? 'Simpan Perubahan' : 'Simpan Produk'}
                            </Button>
                            <Button type="button" variant="secondary" onClick={() => navigate('/admin/products')}>
                                Batal
                            </Button>
                        </div>
                    </section>
                </div>
            </form>
        </div>
    );
}
