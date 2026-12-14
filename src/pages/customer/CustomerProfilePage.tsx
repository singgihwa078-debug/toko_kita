import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    KeyRound,
    Lock,
    Mail,
    MapPin,
    Phone,
    Save,
    ShoppingBag,
    ShoppingCart,
    UserRound,
    Wallet,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Input, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { formatCurrency, formatDateTime, formatNumber, initials } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { CustomerHomeData, User } from '@/types';

export default function CustomerProfilePage() {
    const { user, setUser } = useAuth();
    const { notify } = useToast();
    const [stats, setStats] = useState<CustomerHomeData['stats'] | null>(null);
    const [profile, setProfile] = useState({
        name: user?.name ?? '',
        email: user?.email ?? '',
        phone: user?.phone ?? '',
        address: user?.address ?? '',
        avatar: user?.avatar ?? '',
    });
    const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
    const [savingProfile, setSavingProfile] = useState(false);
    const [passwords, setPasswords] = useState({
        current_password: '',
        password: '',
        password_confirmation: '',
    });
    const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
    const [savingPassword, setSavingPassword] = useState(false);

    useEffect(() => {
        api.get<CustomerHomeData>('/customer/dashboard')
            .then((response) => setStats(response.data.stats))
            .catch(() => undefined);
    }, []);

    const updateField = (key: keyof typeof profile, value: string) => {
        setProfile((current) => ({ ...current, [key]: value }));
        setProfileErrors((current) => {
            const next = { ...current };
            delete next[key];
            return next;
        });
    };

    const submitProfile = async (event: React.FormEvent) => {
        event.preventDefault();
        setSavingProfile(true);
        setProfileErrors({});

        try {
            const response = await api.put<{ message: string; data: User }>('/auth/profile', {
                name: profile.name,
                email: profile.email,
                phone: profile.phone || null,
                address: profile.address || null,
                avatar: profile.avatar || null,
            });
            setUser(response.data.data);
            notify(response.data.message);
        } catch (saveError) {
            setProfileErrors(getFieldErrors(saveError));
            notify(getErrorMessage(saveError), 'error');
        } finally {
            setSavingProfile(false);
        }
    };

    const submitPassword = async (event: React.FormEvent) => {
        event.preventDefault();
        setSavingPassword(true);
        setPasswordErrors({});

        try {
            const response = await api.put<{ message: string }>('/auth/password', passwords);
            notify(response.data.message);
            setPasswords({ current_password: '', password: '', password_confirmation: '' });
        } catch (saveError) {
            setPasswordErrors(getFieldErrors(saveError));
            notify(getErrorMessage(saveError), 'error');
        } finally {
            setSavingPassword(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Akun Saya</p>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Profil Pelanggan</h1>
                <p className="mt-1 text-sm text-slate-500">Kelola informasi akun dan keamanan untuk pengalaman belanja yang lebih baik.</p>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-[320px_1fr]">
                <aside className="space-y-4">
                    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                        <div className="h-24 bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700" />
                        <div className="px-5 pb-5">
                            <div className="-mt-10 flex items-end justify-between">
                                <span className="flex h-20 w-20 items-center justify-center rounded-3xl border-4 border-white bg-emerald-100 text-2xl font-extrabold text-emerald-700 shadow-lg">
                                    {initials(user?.name ?? 'Pelanggan')}
                                </span>
                                <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-600/20" dot>Aktif</Badge>
                            </div>
                            <h2 className="mt-3 text-lg font-bold text-slate-900">{user?.name}</h2>
                            <p className="text-xs text-slate-500">{user?.email}</p>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                                <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-600/20">Pelanggan</Badge>
                                {user?.last_login_at && (
                                    <Badge>
                                        <CalendarDays className="h-3 w-3" /> {formatDateTime(user.last_login_at)}
                                    </Badge>
                                )}
                            </div>
                            <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
                                <p className="flex items-center gap-2">
                                    <Mail className="h-4 w-4 text-slate-400" />
                                    <span className="truncate">{user?.email ?? '-'}</span>
                                </p>
                                <p className="flex items-center gap-2">
                                    <Phone className="h-4 w-4 text-slate-400" />
                                    <span>{user?.phone ?? 'Belum diisi'}</span>
                                </p>
                                <p className="flex items-start gap-2">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                    <span>{user?.address ?? 'Belum diisi'}</span>
                                </p>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">Ringkasan Belanja</h3>
                        <div className="mt-3 grid grid-cols-2 gap-2.5">
                            <div className="rounded-xl bg-slate-50 p-3">
                                <ClipboardList className="h-4 w-4 text-emerald-600" />
                                <p className="mt-2 text-lg font-extrabold text-slate-900">{formatNumber(stats?.total_orders ?? 0)}</p>
                                <p className="text-[10px] font-semibold text-slate-500">Total pesanan</p>
                            </div>
                            <div className="rounded-xl bg-slate-50 p-3">
                                <ShoppingBag className="h-4 w-4 text-sky-600" />
                                <p className="mt-2 text-lg font-extrabold text-slate-900">{formatNumber(stats?.active_orders ?? 0)}</p>
                                <p className="text-[10px] font-semibold text-slate-500">Pesanan aktif</p>
                            </div>
                            <div className="rounded-xl bg-slate-50 p-3">
                                <Wallet className="h-4 w-4 text-violet-600" />
                                <p className="mt-2 truncate text-sm font-extrabold text-slate-900">{formatCurrency(stats?.total_spent ?? 0)}</p>
                                <p className="text-[10px] font-semibold text-slate-500">Total belanja</p>
                            </div>
                            <div className="rounded-xl bg-slate-50 p-3">
                                <ShoppingCart className="h-4 w-4 text-amber-600" />
                                <p className="mt-2 text-lg font-extrabold text-slate-900">{formatNumber(stats?.cart_items ?? 0)}</p>
                                <p className="text-[10px] font-semibold text-slate-500">Item keranjang</p>
                            </div>
                        </div>
                        <Link to="/shop/orders" className="mt-3 flex h-10 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white transition hover:bg-slate-800">
                            Lihat Riwayat Pesanan
                        </Link>
                    </section>

                    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Data tersimpan otomatis
                        </p>
                        <p className="mt-1.5 text-[10px] leading-relaxed text-emerald-900/70">
                            Alamat dan nomor telepon akan otomatis digunakan saat checkout berikutnya.
                        </p>
                    </section>
                </aside>

                <div className="space-y-5">
                    <section className="card-surface p-5">
                        <div className="mb-4 flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <UserRound className="h-5 w-5" />
                            </span>
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">Informasi Pribadi</h2>
                                <p className="text-xs text-slate-500">Perbarui data yang digunakan untuk pengiriman.</p>
                            </div>
                        </div>
                        <form onSubmit={submitProfile} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Nama Lengkap"
                                    name="name"
                                    required
                                    value={profile.name}
                                    onChange={(event) => updateField('name', event.target.value)}
                                    error={profileErrors.name}
                                />
                                <Input
                                    label="Email"
                                    name="email"
                                    type="email"
                                    required
                                    value={profile.email}
                                    onChange={(event) => updateField('email', event.target.value)}
                                    error={profileErrors.email}
                                />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Nomor Telepon"
                                    name="phone"
                                    value={profile.phone}
                                    onChange={(event) => updateField('phone', event.target.value)}
                                    error={profileErrors.phone}
                                    placeholder="08xxxxxxxxxx"
                                />
                                <Input
                                    label="URL Avatar"
                                    name="avatar"
                                    value={profile.avatar}
                                    onChange={(event) => updateField('avatar', event.target.value)}
                                    error={profileErrors.avatar}
                                    hint="Opsional."
                                    placeholder="https://..."
                                />
                            </div>
                            <Textarea
                                label="Alamat Pengiriman Utama"
                                name="address"
                                value={profile.address}
                                onChange={(event) => updateField('address', event.target.value)}
                                error={profileErrors.address}
                                placeholder="Alamat lengkap untuk pengiriman..."
                            />
                            <div className="flex justify-end">
                                <Button type="submit" loading={savingProfile} icon={<Save className="h-4 w-4" />}>
                                    Simpan Perubahan
                                </Button>
                            </div>
                        </form>
                    </section>

                    <section className="card-surface p-5">
                        <div className="mb-4 flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                <Lock className="h-5 w-5" />
                            </span>
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">Keamanan Akun</h2>
                                <p className="text-xs text-slate-500">Ganti password secara berkala untuk keamanan.</p>
                            </div>
                        </div>
                        <form onSubmit={submitPassword} className="space-y-4">
                            <Input
                                label="Password Saat Ini"
                                name="current_password"
                                type="password"
                                required
                                value={passwords.current_password}
                                onChange={(event) => setPasswords((current) => ({ ...current, current_password: event.target.value }))}
                                error={passwordErrors.current_password}
                                icon={<KeyRound className="h-4 w-4" />}
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Password Baru"
                                    name="password"
                                    type="password"
                                    required
                                    value={passwords.password}
                                    onChange={(event) => setPasswords((current) => ({ ...current, password: event.target.value }))}
                                    error={passwordErrors.password}
                                    hint="Minimal 8 karakter."
                                />
                                <Input
                                    label="Konfirmasi Password"
                                    name="password_confirmation"
                                    type="password"
                                    required
                                    value={passwords.password_confirmation}
                                    onChange={(event) => setPasswords((current) => ({ ...current, password_confirmation: event.target.value }))}
                                    error={passwordErrors.password_confirmation}
                                />
                            </div>
                            <div className="flex justify-end">
                                <Button type="submit" variant="dark" loading={savingPassword} icon={<Lock className="h-4 w-4" />}>
                                    Perbarui Password
                                </Button>
                            </div>
                        </form>
                    </section>
                </div>
            </div>
        </div>
    );
}
