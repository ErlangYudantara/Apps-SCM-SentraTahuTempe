import { Link } from 'react-router-dom';
import { ArrowRight, FlaskConical, Package, Users } from 'lucide-react';
import BrandLogo from '../components/ui/BrandLogo';

const features = [
    { icon: Users, title: 'Supplier', text: 'Kelola data supplier kedelai' },
    { icon: FlaskConical, title: 'Produksi', text: 'Pantau dan rencanakan produksi' },
    { icon: Package, title: 'Inventory & Pengiriman', text: 'Pantau stok dan pengiriman' },
];

const css = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.sc-font{font-family:'Plus Jakarta Sans',system-ui,sans-serif}
.sc-up{opacity:0;animation:scUp .8s cubic-bezier(.2,.7,.2,1) forwards;animation-delay:var(--d,0s)}
@keyframes scUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
.sc-blob{animation:scFloat 9s ease-in-out infinite}
@keyframes scFloat{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(24px,-30px) scale(1.08)}}
.sc-ping{animation:scPing 1.8s ease-out infinite}
@keyframes scPing{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.6);opacity:0}}
.sc-glow{background-size:200% 100%;animation:scShine 3.5s linear infinite}
@keyframes scShine{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.sc-up{opacity:1;animation:none}.sc-blob,.sc-ping,.sc-glow{animation:none}}
`;

export default function Landing() {
    return <div className="sc-font relative flex min-h-screen flex-col overflow-hidden bg-slate-50 text-slate-900">
        <style>{css}</style>
        <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="sc-blob absolute -right-24 -top-24 h-96 w-96 rounded-full bg-emerald-200/50 blur-3xl" />
            <div className="sc-blob absolute -left-32 top-1/2 h-80 w-80 rounded-full bg-teal-200/40 blur-3xl" style={{ animationDelay: '-4s' }} />
        </div>

        <header className="sc-up relative z-10 border-b border-slate-200/70 bg-white/80 px-6 py-4 backdrop-blur"><BrandLogo /></header>

        <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-6 pb-16 pt-20 text-center">
            <span className="sc-up inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/80 px-3.5 py-1.5 text-xs font-bold tracking-wide text-emerald-800" style={{ '--d': '.1s' }}>
                <span className="relative flex h-2 w-2"><span className="sc-ping absolute inset-0 rounded-full bg-emerald-500" /><span className="relative h-2 w-2 rounded-full bg-emerald-500" /></span>
                PABRIK SENTRA PRODUKSI TEMPE
            </span>
            <h1 className="sc-up mt-7 text-4xl font-extrabold leading-[1.1] tracking-tight text-emerald-950 sm:text-6xl" style={{ '--d': '.2s' }}>Kelola Supply Chain Tempe dengan Lebih Mudah</h1>
            <p className="sc-up mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg" style={{ '--d': '.35s' }}>Sistem terintegrasi untuk mengelola supplier, pembelian kedelai, produksi, stok, dan pengiriman dalam satu platform.</p>
            <Link to="/login" className="sc-up group mt-9 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/30 transition hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-xl hover:shadow-emerald-600/40" style={{ '--d': '.5s' }}>
                Login Admin <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <div className="sc-up mt-12 h-px w-full bg-gradient-to-r from-transparent via-slate-300 to-transparent" style={{ '--d': '.6s' }} />
            <div className="mt-8 grid w-full gap-4 sm:grid-cols-3">
                {features.map(({ icon: Icon, title, text }, index) => <div key={title} className="sc-up group rounded-2xl border border-slate-200/70 bg-white/80 p-6 shadow-sm backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-900/5" style={{ '--d': `${0.7 + index * 0.12}s` }}>
                    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition duration-300 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white"><Icon className="h-5 w-5" /></span>
                    <h3 className="mt-4 text-sm font-bold text-slate-900">{title}</h3>
                    <p className="mt-1 text-xs text-slate-500">{text}</p>
                </div>)}
            </div>
        </main>

        <footer className="relative z-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200/70 bg-white/80 px-6 py-5 text-xs text-slate-400 backdrop-blur sm:flex-row">
            <span className="font-bold text-slate-900">SENTRA SCM</span>
            <span>© 2026 SENTRA SCM. Pabrik Sentra Produksi Tempe Nusantara. All rights reserved.</span>
        </footer>
    </div>;
}