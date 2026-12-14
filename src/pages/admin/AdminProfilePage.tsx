import { useState } from 'react';
import {
    CalendarDays,
    CheckCircle2,
    KeyRound,
    Lock,
    Mail,
    MapPin,
    Phone,
    Save,
    ShieldCheck,
    UserRound,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Input, Textarea } from '@/components/ui/Field';
import api, { getErrorMessage, getFieldErrors } from '@/lib/api';
import { formatDateTime, initials } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { User } from '@/types';

export default function AdminProfilePage() {
    const { user, setUser } = useAuth();
    const { notify } = useToast();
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

    const updateProfileField = (key: keyof typeof profile, value: string) => {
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
        <div className="space-y-5">
            <PageHeader
                eyebrow="Akun"
                title="Profil Administrator"
                description="Perbarui informasi pribadi dan keamanan akun administrator Anda."
            />

            <div className="grid gap-5 xl:grid-cols-[340px_1fr]">
                <aside className="space-y-5">
                    <section className="card-surface overflow-hidden">
                        <div className="h-24 bg-gradient-to-br from-navy-900 via-navy-800 to-emerald-900" />
                        <div className="px-5 pb-5">
                            <div className="-mt-10 flex items-end justify-between">
                                <span className="flex h-20 w-20 items-center justify-center rounded-3xl border-4 border-white bg-emerald-500 text-2xl font-extrabold text-white shadow-lg">
                                    {initials(user?.name ?? 'Admin')}
                                </span>
                                <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-600/20" dot>
                                    Aktif
                                </Badge>
                            </div>
                            <h2 className="mt-3 text-lg font-bold text-slate-900">{user?.name}</h2>
                            <p className="text-xs text-slate-500">{user?.email}</p>
                            <div className="mt-4 flex flex-wrap gap-2">
                                <Badge tone="bg-navy-50 text-navy-800 ring-navy-600/20">
                                    <ShieldCheck className="h-3 w-3" /> Administrator
                                </Badge>
                                {user?.last_login_at && (
                                    <Badge>
                                        <CalendarDays className="h-3 w-3" /> Login {formatDateTime(user.last_login_at)}
                                    </Badge>
                                )}
                            </div>
                            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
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

                    <section className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5">
                        <div className="flex items-center gap-2 text-sky-800">
                            <CheckCircle2 className="h-4 w-4" />
                            <p className="text-xs font-bold">Keamanan Akun</p>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-sky-900/80">
                            Gunakan password yang kuat dan unik. Mengganti password akan mengeluarkan sesi lain
                            yang masih aktif, tetapi sesi ini tetap masuk.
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
                                <p className="text-xs text-slate-500">Data ini digunakan pada aktivitas administrasi.</p>
                            </div>
                        </div>
                        <form onSubmit={submitProfile} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Nama Lengkap"
                                    name="name"
                                    required
                                    value={profile.name}
                                    onChange={(event) => updateProfileField('name', event.target.value)}
                                    error={profileErrors.name}
                                />
                                <Input
                                    label="Email"
                                    name="email"
                                    type="email"
                                    required
                                    value={profile.email}
                                    onChange={(event) => updateProfileField('email', event.target.value)}
                                    error={profileErrors.email}
                                />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Nomor Telepon"
                                    name="phone"
                                    value={profile.phone}
                                    onChange={(event) => updateProfileField('phone', event.target.value)}
                                    error={profileErrors.phone}
                                    placeholder="08xxxxxxxxxx"
                                />
                                <Input
                                    label="URL Avatar"
                                    name="avatar"
                                    value={profile.avatar}
                                    onChange={(event) => updateProfileField('avatar', event.target.value)}
                                    error={profileErrors.avatar}
                                    hint="Opsional."
                                    placeholder="https://..."
                                />
                            </div>
                            <Textarea
                                label="Alamat"
                                name="address"
                                value={profile.address}
                                onChange={(event) => updateProfileField('address', event.target.value)}
                                error={profileErrors.address}
                                placeholder="Alamat lengkap..."
                            />
                            <div className="flex justify-end">
                                <Button type="submit" loading={savingProfile} icon={<Save className="h-4 w-4" />}>
                                    Simpan Profil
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
                                <h2 className="text-sm font-bold text-slate-900">Ganti Password</h2>
                                <p className="text-xs text-slate-500">Minimal 8 karakter dan konfirmasi harus sama.</p>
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
