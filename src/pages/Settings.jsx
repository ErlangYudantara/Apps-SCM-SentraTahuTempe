import { useState } from 'react';
import { Building2, LogOut, Save, UserRound } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import useApp from '../context/useApp';
import RecipeSettings from '../components/settings/RecipeSettings';

const defaultProfile = {
  name: 'Admin SENTRA', email: 'admin@sentrascm.id', role: 'Administrator',
  factory: 'Sentra Produksi Tempe Tahu Berkualitas Tanjung Barat',
  address: 'Jl. Seratus / Jl. Sonton No. 3, 3, Lenteng Agung, Jagakarsa, Jakarta Selatan, DKI Jakarta.',
};

export default function Settings({ notify, data, commit, onLogout }) {
  const { userProfile, setUserProfile } = useApp();
  const [profile, setProfile] = useState({ ...defaultProfile, ...userProfile });
  const update = (key, value) => setProfile((current) => ({ ...current, [key]: value }));
  const save = (event) => {
    event.preventDefault();
    setUserProfile({ ...profile, initials: profile.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() });
    notify('Pengaturan disimpan', 'Profil dan informasi pabrik tersimpan di perangkat ini.');
  };
  return <>
    <PageHeader title="Pengaturan" description="Kelola profil pengguna dan informasi aplikasi." />
    <form onSubmit={save} className="max-w-3xl space-y-6">
      <section className="rounded-xl border border-slate-200/80 bg-white shadow-xs"><div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4"><span className="rounded-lg bg-emerald-50 p-2 text-[#087C50]"><UserRound className="h-4 w-4" /></span><div><h2 className="font-semibold text-slate-900">Profil pengguna</h2><p className="text-xs text-slate-500">Informasi akun pengelola aplikasi</p></div></div><div className="grid gap-4 p-5 sm:grid-cols-2">{[['name', 'Nama pengguna', 'text'], ['email', 'Email', 'email'], ['role', 'Jabatan', 'text']].map(([key, label, type]) => <label key={key} className="text-sm font-medium text-slate-700">{label}<input required type={type} value={profile[key] || ''} onChange={(event) => update(key, event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal focus:border-[#087C50] focus:outline-none focus:ring-2 focus:ring-[#087C50]/15" /></label>)}</div></section>
      <section className="rounded-xl border border-slate-200/80 bg-white shadow-xs"><div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4"><span className="rounded-lg bg-emerald-50 p-2 text-[#087C50]"><Building2 className="h-4 w-4" /></span><div><h2 className="font-semibold text-slate-900">Informasi aplikasi</h2><p className="text-xs text-slate-500">Identitas fasilitas operasional</p></div></div><div className="grid gap-4 p-5 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700 sm:col-span-2">Nama pabrik<input required value={profile.factory || ''} onChange={(event) => update('factory', event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal" /></label><label className="text-sm font-medium text-slate-700 sm:col-span-2">Alamat<input required value={profile.address || ''} onChange={(event) => update('address', event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal" /></label><div className="text-sm font-medium text-slate-700">Versi aplikasi<p className="mt-1.5 rounded-lg bg-slate-50 px-3 py-2.5 font-normal text-slate-600">SENTRA SCM · 1.0.0 · Supabase</p></div><div className="text-sm font-medium text-slate-700">Layanan operasional<p className="mt-1.5 rounded-lg bg-slate-50 px-3 py-2.5 font-normal text-slate-600">Restoran · Katering · Pedagang sayur · Pengantaran · Operasional 24 jam</p></div></div></section>
      <div className="flex justify-end"><button className="inline-flex items-center gap-2 rounded-lg bg-[#087C50] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#066340]"><Save className="h-4 w-4" />Simpan Pengaturan</button></div>
    </form>
    {data && commit && <div className="mt-6 max-w-3xl"><RecipeSettings data={data} commit={commit} notify={notify} /></div>}
    {onLogout && <section className="mt-6 flex max-w-3xl items-center justify-between rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-xs"><div><h2 className="font-semibold text-slate-900">Sesi</h2><p className="text-xs text-slate-500">Keluar dari akun di perangkat ini</p></div><button type="button" onClick={onLogout} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><LogOut className="h-4 w-4" />Keluar</button></section>}
  </>;
}