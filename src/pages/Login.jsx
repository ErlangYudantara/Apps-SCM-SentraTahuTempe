import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import BrandLogo from '../components/ui/BrandLogo';
import { supabase } from '../lib/supabase';

const css = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.sc-font{font-family:'Plus Jakarta Sans',system-ui,sans-serif}
.sc-up{opacity:0;animation:scUp .7s cubic-bezier(.2,.7,.2,1) forwards;animation-delay:var(--d,0s)}
@keyframes scUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.sc-up{opacity:1;animation:none}}
`;
const input = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-normal text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [show, setShow] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [loading, setLoading] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');
        setInfo('');
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) { setError('Email atau kata sandi salah.'); setLoading(false); }
    };

    return <div className="sc-font relative flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
        <style>{css}</style>
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-500" />
        <Link to="/" className="absolute left-6 top-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-700"><ArrowLeft className="h-3.5 w-3.5" />Beranda</Link>

        <form onSubmit={submit} className="sc-up w-full max-w-[420px] rounded-3xl border border-slate-200/70 bg-white p-8 shadow-xl shadow-slate-900/5">
            <BrandLogo center subtitle="Pabrik Sentra Produksi Tempe" />
            <div className="mx-auto my-5 h-px w-12 bg-slate-200" />
            <h1 className="text-center text-2xl font-extrabold tracking-tight text-slate-900">Login Admin</h1>
            <p className="mt-1.5 text-center text-sm text-slate-500">Masuk untuk mengelola sistem supply chain.</p>

            <div className="mt-8 space-y-5">
                <label className="block text-xs font-bold text-slate-700">Email
                    <input required type="email" autoComplete="username" placeholder="admin@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
                </label>
                <label className="block text-xs font-bold text-slate-700">Password
                    <span className="relative block">
                        <input required type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className={`${input} pr-12`} />
                        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'} className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-emerald-700">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                    </span>
                </label>
            </div>

            <div className="mt-3 flex justify-end">
                <button type="button" onClick={() => { setError(''); setInfo('Untuk reset kata sandi, hubungi administrator sistem.'); }} className="text-xs font-semibold text-emerald-700 hover:underline">Lupa password?</button>
            </div>

            {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
            {info && <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{info}</p>}

            <button disabled={loading} className="group mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-60">
                {loading ? 'Memproses...' : <>Masuk <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></>}
            </button>

            <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-5 text-[11px] text-slate-400"><Lock className="h-3 w-3 text-emerald-600" />Akses Terenkripsi & Otentikasi Khusus Internal</div>
        </form>
        <p className="sc-up mt-8 text-center text-[11px] text-slate-400" style={{ '--d': '.3s' }}>© 2026 SENTRA SCM. Pabrik Sentra Produksi Tempe Nusantara. All rights reserved.</p>
    </div>;
}