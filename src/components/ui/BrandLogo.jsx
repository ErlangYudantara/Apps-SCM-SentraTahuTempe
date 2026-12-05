import { Leaf } from 'lucide-react';

export default function BrandLogo({ subtitle = 'Pabrik Sentra Produksi Tempe', center = false }) {
    return <div className={`flex items-center gap-3 ${center ? 'justify-center' : ''}`}>
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-600/30"><Leaf className="h-5 w-5" /></span>
        <div className="leading-tight"><p className="text-base font-bold text-slate-900">SENTRA SCM</p><p className="text-xs font-medium text-emerald-700">{subtitle}</p></div>
    </div>;
}