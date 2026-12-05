const VARIANT_STYLES = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  warning: 'bg-amber-50 text-amber-700 border-amber-200/80',
  danger: 'bg-rose-50 text-rose-700 border-rose-200/80',
  info: 'bg-sky-50 text-sky-700 border-sky-200/80',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200/80',
};

const STATUS_TO_VARIANT = {
  // General / Supplier
  Aktif: 'success',
  Nonaktif: 'neutral',
  // Pembelian
  Selesai: 'success',
  Diterima: 'success',
  Diproses: 'info',
  Menunggu: 'warning',
  Dibatalkan: 'danger',
  // Rencana & Monitoring Produksi
  Disetujui: 'success',
  Berjalan: 'info',
  'Dalam Proses': 'info',
  Terjadwal: 'warning',
  Draft: 'neutral',
  Tertunda: 'danger',
  // Persediaan
  Aman: 'success',
  Menipis: 'warning',
  Kritis: 'danger',
  Habis: 'danger',
  // Pengiriman
  Terkirim: 'success',
  'Dalam Perjalanan': 'info',
  Persiapan: 'warning',
};

export default function StatusBadge({ status, variant }) {
  const resolvedVariant = variant || STATUS_TO_VARIANT[status] || 'neutral';
  const styleClass = VARIANT_STYLES[resolvedVariant] || VARIANT_STYLES.neutral;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styleClass}`}
    >
      {status}
    </span>
  );
}
