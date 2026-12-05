import { AlertTriangle, Boxes, CalendarDays, ClipboardCheck, PackageCheck, Truck } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import { formatDate, formatNumber, formatRupiah } from '../utils/formatters';
import { useState } from 'react';

export default function Dashboard({ data }) {
  const [now] = useState(() => new Date());
  const dateToday = now.toLocaleDateString('en-CA');
  const expiryLimit = new Date(`${dateToday}T00:00:00`);
  expiryLimit.setDate(expiryLimit.getDate() + 7);
  const expiryLimitString = expiryLimit.toLocaleDateString('en-CA');
  const soyStock = data.persediaan.find((item) => item.kategori === 'Bahan baku' && item.item.toLowerCase().includes('kedelai'));
  const finishedGoods = data.persediaan.filter((item) => item.kategori === 'Produk jadi');
  const finishedStock = finishedGoods.reduce((sum, item) => sum + item.stok, 0);
  const productionToday = data.monitoring.filter((batch) => batch.tanggal === dateToday).reduce((sum, batch) => sum + batch.jumlah, 0);
  const activeDeliveries = data.pengiriman.filter((shipment) => ['Persiapan', 'Dalam Perjalanan'].includes(shipment.status)).length;
  const purchasesToday = data.pembelian.filter((purchase) => purchase.tanggal === dateToday);
  const purchaseTotalToday = purchasesToday.reduce((sum, purchase) => sum + Number(purchase.total || 0), 0);
  const lowStock = data.persediaan.filter((item) => item.stok <= item.minimum);
  const nearExpiry = data.persediaan.filter((item) => item.expired && item.expired !== '-' && item.expired <= expiryLimitString);
  const activities = data.activities || [];
  const operationCounts = [
    { label: 'Pembelian', value: data.pembelian.length, color: 'bg-[#087C50]' },
    { label: 'Batch produksi', value: data.monitoring.length, color: 'bg-[#0D3528]' },
    { label: 'Pengiriman', value: data.pengiriman.length, color: 'bg-amber-500' },
  ];
  const maxOperationCount = Math.max(1, ...operationCounts.map((entry) => entry.value));

  return <>
    <PageHeader title="Dashboard" description="Ringkasan operasional pabrik tempe hari ini." action={<div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600"><CalendarDays className="h-4 w-4" />{new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(now)}</div>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Stok Kedelai" value={`${formatNumber(soyStock?.stok || 0)} kg`} subtitle="Bahan baku tersedia" icon={Boxes} />
      <StatCard title="Stok Produk Tempe" value={`${formatNumber(finishedStock)} pcs`} subtitle="Seluruh produk jadi" icon={PackageCheck} accent="secondary" />
      <StatCard title="Produksi Hari Ini" value={`${formatNumber(productionToday)} pcs`} subtitle={`${data.monitoring.filter((batch) => batch.tanggal === dateToday).length} batch tercatat`} icon={ClipboardCheck} accent="amber" />
      <StatCard title="Pengiriman Aktif" value={activeDeliveries} subtitle="Persiapan atau dalam perjalanan" icon={Truck} />
    </div>

    <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_1fr]">
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div><h2 className="font-semibold text-slate-900">Aktivitas operasional</h2><p className="mt-1 text-sm text-slate-500">Perubahan terbaru di aplikasi</p></div>
        <div className="mt-5 divide-y divide-slate-100">{activities.length ? activities.slice(0, 5).map((activity) => <div key={activity.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"><span className="rounded-lg bg-emerald-50 p-2 text-[#087C50]"><ClipboardCheck className="h-4 w-4" /></span><div className="min-w-0 flex-1"><p className="text-sm font-medium text-slate-800">{activity.text}</p><p className="mt-1 text-xs text-slate-400">{activity.time}</p></div></div>) : <p className="py-8 text-center text-sm text-slate-400">Belum ada aktivitas.</p>}</div>
      </section>
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div><h2 className="font-semibold text-slate-900">Perlu perhatian</h2><p className="mt-1 text-sm text-slate-500">Stok minimum dan kedaluwarsa 7 hari ke depan</p></div>
        <div className="mt-4 space-y-3">
          {lowStock.map((item) => <div key={`stock-${item.id}`} className="flex items-center gap-3 rounded-lg bg-amber-50/70 p-3"><AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-800">{item.item}</p><p className="text-xs text-slate-500">Stok {formatNumber(item.stok)} {item.satuan}; minimum {formatNumber(item.minimum)}</p></div><StatusBadge status={item.stok <= 0 ? 'Habis' : item.stok <= item.minimum ? 'Menipis' : 'Aman'} /></div>)}
          {nearExpiry.map((item) => <div key={`expiry-${item.id}`} className="flex items-center gap-3 rounded-lg bg-rose-50/70 p-3"><AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-800">{item.item}</p><p className="text-xs text-slate-500">Kedaluwarsa {formatDate(item.expired)}</p></div><span className="text-xs font-medium text-rose-700">Segera</span></div>)}
          {!lowStock.length && !nearExpiry.length && <p className="py-8 text-center text-sm text-slate-400">Tidak ada peringatan saat ini.</p>}
        </div>
      </section>
    </div>

    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-xs">
      <div><p className="text-sm font-medium text-slate-800">Pembelian hari ini</p><p className="mt-1 text-xs text-slate-500">Berdasarkan tanggal transaksi yang tersimpan</p></div>
      <div className="text-right"><p className="text-lg font-semibold text-[#0D3528]">{purchasesToday.length} transaksi</p><p className="text-xs text-slate-500">{formatRupiah(purchaseTotalToday)}</p></div>
    </div>

    <section className="mt-5 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div><h2 className="font-semibold text-slate-900">Ringkasan transaksi operasional</h2><p className="mt-1 text-sm text-slate-500">Jumlah catatan yang tersimpan saat ini</p></div>
      <div className="mt-5 space-y-4">{operationCounts.map((entry) => <div key={entry.label} className="grid grid-cols-[110px_1fr_42px] items-center gap-3"><span className="text-sm text-slate-600">{entry.label}</span><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${entry.color}`} style={{ width: `${entry.value / maxOperationCount * 100}%` }} /></div><span className="text-right text-sm font-semibold tabular-nums text-slate-800">{formatNumber(entry.value)}</span></div>)}</div>
    </section>

    <section className="mt-6 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
      <div className="px-5 py-4"><h2 className="font-semibold text-slate-900">Ringkasan produksi</h2><p className="mt-1 text-sm text-slate-500">Progress batch produksi terbaru</p></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500"><tr>{['Nomor Batch', 'Produk', 'Jumlah', 'Tahapan', 'Progress', 'Status'].map((heading) => <th key={heading} className="px-5 py-3 font-medium">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{[...data.monitoring].sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || ''))).slice(0, 4).map((batch) => <tr key={batch.id}><td className="px-5 py-3.5 font-medium text-slate-800">{batch.nomor}</td><td className="px-5 py-3.5 text-slate-600">{batch.produk}</td><td className="px-5 py-3.5 text-slate-600">{formatNumber(batch.jumlah)} pcs</td><td className="px-5 py-3.5 text-slate-600">{batch.tahap}</td><td className="px-5 py-3.5"><div className="flex min-w-24 items-center gap-2"><div className="h-1.5 flex-1 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-[#087C50]" style={{ width: `${batch.progress}%` }} /></div><span className="text-xs">{batch.progress}%</span></div></td><td className="px-5 py-3.5"><StatusBadge status={batch.status} /></td></tr>)}</tbody></table></div>
    </section>

    <section className="mt-6 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
      <div className="px-5 py-4"><h2 className="font-semibold text-slate-900">Pengiriman terbaru</h2><p className="mt-1 text-sm text-slate-500">Distribusi produk ke pelanggan</p></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500"><tr>{['Nomor', 'Tujuan', 'Produk', 'Jumlah', 'Status'].map((heading) => <th key={heading} className="px-5 py-3 font-medium">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{[...data.pengiriman].slice(0, 3).map((item) => <tr key={item.id}><td className="px-5 py-3.5 font-medium text-slate-800">{item.nomor}</td><td className="px-5 py-3.5 text-slate-600">{item.tujuan}</td><td className="px-5 py-3.5 text-slate-600">{item.produk}</td><td className="px-5 py-3.5 text-slate-600">{formatNumber(item.jumlah)} pcs</td><td className="px-5 py-3.5"><StatusBadge status={item.status} /></td></tr>)}</tbody></table></div>
    </section>
  </>;
}
