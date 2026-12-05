export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'primary' }) {
  const iconBg =
    accent === 'secondary'
      ? 'bg-[#087C50]/10 text-[#087C50]'
      : accent === 'amber'
      ? 'bg-amber-50 text-amber-600'
      : 'bg-[#0D3528]/10 text-[#0D3528]';

  return (
    <div className="rounded-xl bg-white border border-slate-200/80 p-5 shadow-xs">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
