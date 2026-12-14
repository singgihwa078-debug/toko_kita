import { useEffect, useState } from 'react';
import {
    Building2,
    CheckCircle2,
    Mail,
    MapPin,
    Percent,
    Phone,
    ReceiptText,
    Save,
    Store,
    Wallet,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import { Input, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import type { StoreSetting } from '@/types';

interface SettingsForm {
    store_name: string;
    logo: string;
    address: string;
    phone: string;
    email: string;
    tax_percent: string;
    currency: string;
    receipt_footer: string;
    low_stock_threshold: string;
}

export default function SettingsPage() {
    const { notify } = useToast();
    const [form, setForm] = useState<SettingsForm | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const load = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get<{ data: StoreSetting }>('/admin/settings');
            const settings = response.data.data;
            setForm({
                store_name: settings.store_name,
                logo: settings.logo ?? '',
                address: settings.address ?? '',
                phone: settings.phone ?? '',
                email: settings.email ?? '',
                tax_percent: String(settings.tax_percent),
                currency: settings.currency,
                receipt_footer: settings.receipt_footer ?? '',
                low_stock_threshold: String(settings.low_stock_threshold),
            });
        } catch (loadError) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void load();
    }, []);

    const updateField = (key: keyof SettingsForm, value: string) => {
        setForm((current) => (current ? { ...current, [key]: value } : current));
        setErrors((current) => {
            const next = { ...current };
            delete next[key];
            return next;
        });
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!form) {
            return;
        }

        setSaving(true);
        setErrors({});

        try {
            await api.put('/admin/settings', {
                store_name: form.store_name,
                logo: form.logo || null,
                address: form.address || null,
                phone: form.phone || null,
                email: form.email || null,
                tax_percent: Number(form.tax_percent || 0),
                currency: form.currency,
                receipt_footer: form.receipt_footer || null,
                low_stock_threshold: Number(form.low_stock_threshold || 0),
            });
            notify('Pengaturan toko berhasil disimpan.');
        } catch (saveError) {
            setErrors(getFieldErrors(saveError));
            notify(getErrorMessage(saveError), 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-5">
            <PageHeader
                eyebrow="Sistem"
                title="Pengaturan Toko"
                description="Atur identitas toko, pajak, dan informasi yang tampil pada struk dan halaman pelanggan."
            />

            {loading ? (
                <PageLoader label="Memuat pengaturan toko..." />
            ) : error || !form ? (
                <ErrorState message={error} onRetry={load} />
            ) : (
                <form onSubmit={submit} className="grid gap-5 xl:grid-cols-[1fr_360px]">
                    <div className="space-y-5">
                        <section className="card-surface p-5">
                            <div className="mb-4 flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                    <Store className="h-5 w-5" />
                                </span>
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900">Identitas Toko</h2>
                                    <p className="text-xs text-slate-500">Informasi utama yang ditampilkan kepada pelanggan.</p>
                                </div>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Nama Toko"
                                    name="store_name"
                                    required
                                    value={form.store_name}
                                    onChange={(event) => updateField('store_name', event.target.value)}
                                    error={errors.store_name}
                                    placeholder="NexaStore"
                                />
                                <Input
                                    label="URL Logo"
                                    name="logo"
                                    value={form.logo}
                                    onChange={(event) => updateField('logo', event.target.value)}
                                    error={errors.logo}
                                    hint="Opsional. Tautan gambar logo toko."
                                    placeholder="https://..."
                                />
                                <Input
                                    label="Email"
                                    name="email"
                                    type="email"
                                    value={form.email}
                                    onChange={(event) => updateField('email', event.target.value)}
                                    error={errors.email}
                                    icon={<Mail className="h-4 w-4" />}
                                    placeholder="hello@tokoku.id"
                                />
                                <Input
                                    label="Nomor Telepon"
                                    name="phone"
                                    value={form.phone}
                                    onChange={(event) => updateField('phone', event.target.value)}
                                    error={errors.phone}
                                    icon={<Phone className="h-4 w-4" />}
                                    placeholder="021-555-0199"
                                />
                            </div>
                            <div className="mt-4">
                                <Textarea
                                    label="Alamat Toko"
                                    name="address"
                                    value={form.address}
                                    onChange={(event) => updateField('address', event.target.value)}
                                    error={errors.address}
                                    placeholder="Alamat lengkap toko..."
                                />
                            </div>
                        </section>

                        <section className="card-surface p-5">
                            <div className="mb-4 flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                                    <Wallet className="h-5 w-5" />
                                </span>
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900">Transaksi & Inventori</h2>
                                    <p className="text-xs text-slate-500">Pengaturan pajak, mata uang, dan ambang stok.</p>
                                </div>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <Input
                                    label="Pajak (%)"
                                    name="tax_percent"
                                    type="number"
                                    min={0}
                                    max={100}
                                    step="0.01"
                                    required
                                    value={form.tax_percent}
                                    onChange={(event) => updateField('tax_percent', event.target.value)}
                                    error={errors.tax_percent}
                                    icon={<Percent className="h-4 w-4" />}
                                />
                                <Input
                                    label="Mata Uang"
                                    name="currency"
                                    required
                                    value={form.currency}
                                    onChange={(event) => updateField('currency', event.target.value)}
                                    error={errors.currency}
                                    placeholder="IDR"
                                />
                                <Input
                                    label="Ambang Stok Rendah"
                                    name="low_stock_threshold"
                                    type="number"
                                    min={0}
                                    required
                                    value={form.low_stock_threshold}
                                    onChange={(event) => updateField('low_stock_threshold', event.target.value)}
                                    error={errors.low_stock_threshold}
                                    hint="Produk di bawah angka ini ditandai menipis."
                                />
                            </div>
                        </section>

                        <section className="card-surface p-5">
                            <div className="mb-4 flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                    <ReceiptText className="h-5 w-5" />
                                </span>
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900">Struk & Catatan</h2>
                                    <p className="text-xs text-slate-500">Teks penutup yang tercetak pada struk transaksi.</p>
                                </div>
                            </div>
                            <Textarea
                                label="Footer Struk"
                                name="receipt_footer"
                                value={form.receipt_footer}
                                onChange={(event) => updateField('receipt_footer', event.target.value)}
                                error={errors.receipt_footer}
                                placeholder="Terima kasih telah berbelanja..."
                            />
                        </section>

                        <div className="flex justify-end">
                            <Button type="submit" loading={saving} icon={<Save className="h-4 w-4" />}>
                                Simpan Pengaturan
                            </Button>
                        </div>
                    </div>

                    <aside className="space-y-5">
                        <section className="card-surface overflow-hidden">
                            <div className="bg-navy-900 px-5 py-5 text-white">
                                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">Pratinjau Toko</p>
                                <div className="mt-3 flex items-center gap-3">
                                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500">
                                        <Building2 className="h-6 w-6" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate text-lg font-extrabold">{form.store_name || 'Nama Toko'}</p>
                                        <p className="truncate text-xs text-slate-400">{form.email || 'email@toko.id'}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-3 p-5 text-xs text-slate-600">
                                <p className="flex items-start gap-2">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                    <span>{form.address || 'Alamat toko belum diisi.'}</span>
                                </p>
                                <p className="flex items-center gap-2">
                                    <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                                    <span>{form.phone || 'Nomor telepon belum diisi.'}</span>
                                </p>
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3">
                                    <span className="font-semibold text-slate-500">Pajak transaksi</span>
                                    <span className="font-bold text-slate-800">{form.tax_percent || 0}%</span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3">
                                    <span className="font-semibold text-slate-500">Mata uang</span>
                                    <span className="font-bold text-slate-800">{form.currency || 'IDR'}</span>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
                            <div className="flex items-center gap-2 text-emerald-800">
                                <CheckCircle2 className="h-4 w-4" />
                                <p className="text-xs font-bold">Tips</p>
                            </div>
                            <p className="mt-2 text-xs leading-relaxed text-emerald-900/80">
                                Perubahan pengaturan toko langsung terlihat pada halaman pelanggan, struk kasir,
                                dan laporan setelah disimpan.
                            </p>
                        </section>
                    </aside>
                </form>
            )}
        </div>
    );
}
