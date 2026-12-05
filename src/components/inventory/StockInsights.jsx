import { useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Boxes, CalendarDays } from 'lucide-react';
import StatCard from '../ui/StatCard';
import { buildStockReport, formatBucketPeriod, getPeriodRange, localDateKey, stockTransactionLabels } from '../../utils/stockLedger';
import { formatNumber } from '../../utils/formatters';

const SERIES = [
  { key: 'opening', label: 'Stok awal periode', color: '#94A3B8' },
  { key: 'inflow', label: 'Stok masuk', color: '#087C50' },
  { key: 'outflow', label: 'Stok keluar', color: '#D98245' },
  { key: 'closing', label: 'Stok akhir periode', color: '#0D3528' },
];

function BarChart({ buckets, grouping, unit }) {
  const [activeBar, setActiveBar] = useState(null);
  if (!buckets.length) return <div className="rounded-lg bg-slate-50 px-4 py-12 text-center text-sm text-slate-500">Belum ada data pada periode ini.</div>;

  const maxValue = Math.max(1, ...buckets.flatMap((bucket) => SERIES.map((series) => bucket[series.key])));
  const roughStep = maxValue / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep || 1));
  const normalized = roughStep / magnitude;
  const step = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
  const axisMax = step * 4;
  const plotTop = 20;
  const plotBottom = 262;
  const plotHeight = plotBottom - plotTop;
  const groupWidth = 72;
  const chartWidth = Math.max(880, 62 + buckets.length * groupWidth);
  const barWidth = Math.min(12, Math.max(5, (groupWidth - 18) / SERIES.length));
  const barGap = 3;
  const labelStep = Math.max(1, Math.ceil(buckets.length / 16));

  return <div>
    <div className="mb-3 min-h-7 text-sm text-slate-600" aria-live="polite">
      {activeBar ? <span><strong className="text-slate-800">{activeBar.series}</strong> · {activeBar.period}: {formatNumber(activeBar.value)} {unit}</span> : <span>Arahkan kursor atau pilih batang untuk melihat nilainya.</span>}
    </div>
    <div className="overflow-x-auto rounded-lg border border-slate-100 bg-white">
      <svg role="img" aria-label="Grafik batang stok masuk dan keluar berdasarkan periode" viewBox={`0 0 ${chartWidth} 320`} width={chartWidth} height="320" className="block max-w-none">
        {[0, 1, 2, 3, 4].map((tick) => {
          const y = plotBottom - tick * plotHeight / 4;
          return <g key={tick}>
            <line x1="54" x2={chartWidth - 12} y1={y} y2={y} stroke="#E7ECE9" strokeDasharray={tick === 0 ? undefined : '3 4'} />
            <text x="46" y={y + 4} textAnchor="end" fontSize="10" fill="#718096">{formatNumber(step * tick)}</text>
          </g>;
        })}
        {buckets.map((bucket, index) => {
          const center = 64 + index * groupWidth + groupWidth / 2;
          const startX = center - (SERIES.length * (barWidth + barGap) - barGap) / 2;
          const period = formatBucketPeriod(bucket.start, bucket.end, grouping);
          return <g key={`${bucket.start}-${index}`}>
            {SERIES.map((series, seriesIndex) => {
              const value = bucket[series.key];
              const height = Math.max(0, value / axisMax * plotHeight);
              const x = startX + seriesIndex * (barWidth + barGap);
              const y = plotBottom - height;
              const selected = activeBar?.bucket === index && activeBar?.series === series.label;
              return <rect
                key={series.key}
                x={x}
                y={height === 0 ? plotBottom - 1 : y}
                width={barWidth}
                height={height === 0 ? 1 : height}
                rx="2"
                fill={series.color}
                opacity={selected ? 1 : 0.88}
                role="button"
                tabIndex="0"
                aria-label={`${series.label}, ${period}: ${formatNumber(value)} ${unit}`}
                onMouseEnter={() => setActiveBar({ bucket: index, series: series.label, period, value })}
                onFocus={() => setActiveBar({ bucket: index, series: series.label, period, value })}
                onClick={() => setActiveBar({ bucket: index, series: series.label, period, value })}
              ><title>{`${series.label} · ${period}: ${formatNumber(value)} ${unit}`}</title></rect>;
            })}
            {index % labelStep === 0 && <text x={center} y="286" textAnchor="middle" fontSize="10" fill="#718096">{period}</text>}
          </g>;
        })}
        <text x="16" y="18" fontSize="10" fill="#718096">{unit}</text>
      </svg>
    </div>
    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
      {SERIES.map((series) => <span key={series.key} className="inline-flex items-center gap-2 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: series.color }} />{series.label}</span>)}
    </div>
  </div>;
}

export default function StockInsights({ data, initialItemId = '' }) {
  const defaultRange = useMemo(() => getPeriodRange('7d'), []);
  const [preset, setPreset] = useState('7d');
  const [range, setRange] = useState(defaultRange);
  const [grouping, setGrouping] = useState('daily');
  const [selectedItemId, setSelectedItemId] = useState(initialItemId);

  const availableItems = useMemo(() => {
    const items = new Map(data.persediaan.map((item) => [String(item.id), item]));
    for (const transaction of data.stockTransactions || []) {
      if (!items.has(String(transaction.itemId))) items.set(String(transaction.itemId), transaction);
    }
    return [...items.values()].sort((a, b) => {
      const aSoy = a.item.toLowerCase().includes('kedelai') ? 0 : 1;
      const bSoy = b.item.toLowerCase().includes('kedelai') ? 0 : 1;
      return aSoy - bSoy || a.item.localeCompare(b.item, 'id');
    });
  }, [data.persediaan, data.stockTransactions]);

  const itemId = availableItems.some((item) => String(item.id) === selectedItemId)
    ? selectedItemId
    : String(availableItems[0]?.id || '');
  const report = useMemo(() => buildStockReport(data, itemId, range.start, range.end, grouping), [data, itemId, range, grouping]);
  const selectedItem = availableItems.find((item) => String(item.id) === itemId);
  const unit = selectedItem?.satuan || '';
  const rangeIsValid = range.start <= range.end;

  const setPresetRange = (value) => {
    setPreset(value);
    if (value !== 'custom') setRange(getPeriodRange(value));
  };
  const setCustomDate = (key, value) => {
    setPreset('custom');
    setRange((current) => ({ ...current, [key]: value }));
  };

  const transactionBalances = useMemo(() => {
    const chronological = report.transactions.slice().reverse().reduce((state, transaction) => {
      const balance = state.balance + transaction.delta;
      return { balance, rows: [...state.rows, { ...transaction, balance }] };
    }, { balance: report.opening || 0, rows: [] });
    return chronological.rows.slice().reverse();
  }, [report]);

  const hasReconciliationIssue = !report.unavailable && report.item && range.end >= localDateKey() && report.closing !== report.current;

  return <section className="mb-6 space-y-4" aria-labelledby="stock-analysis-title">
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="rounded-lg bg-emerald-50 p-2 text-[#087C50]"><CalendarDays className="h-4 w-4" /></span>
        <div><h2 id="stock-analysis-title" className="font-semibold text-slate-900">Analisis dan riwayat stok</h2><p className="mt-1 text-sm text-slate-500">Pilih barang dan periode untuk melihat pergerakan stok.</p></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr_1fr_1fr]">
        <label className="text-xs font-medium text-slate-600">Barang
          <select value={itemId} onChange={(event) => setSelectedItemId(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#087C50] focus:outline-none focus:ring-2 focus:ring-[#087C50]/15">
            {availableItems.map((item) => <option key={item.id} value={item.id}>{item.item}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">Periode
          <select value={preset} onChange={(event) => setPresetRange(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#087C50] focus:outline-none focus:ring-2 focus:ring-[#087C50]/15">
            <option value="today">Hari ini</option><option value="7d">7 hari terakhir</option><option value="30d">30 hari terakhir</option><option value="month">Bulan ini</option><option value="year">Tahun ini</option><option value="custom">Periode custom</option>
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">Tanggal awal
          <input type="date" value={range.start} onChange={(event) => setCustomDate('start', event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#087C50] focus:outline-none focus:ring-2 focus:ring-[#087C50]/15" />
        </label>
        <label className="text-xs font-medium text-slate-600">Tanggal akhir
          <input type="date" value={range.end} onChange={(event) => setCustomDate('end', event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#087C50] focus:outline-none focus:ring-2 focus:ring-[#087C50]/15" />
        </label>
        <label className="text-xs font-medium text-slate-600">Tampilan grafik
          <select value={grouping} onChange={(event) => setGrouping(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#087C50] focus:outline-none focus:ring-2 focus:ring-[#087C50]/15">
            <option value="daily">Harian</option><option value="weekly">Mingguan</option><option value="monthly">Bulanan</option>
          </select>
        </label>
      </div>
      {!rangeIsValid && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">Tanggal awal harus sama dengan atau sebelum tanggal akhir.</p>}
      {rangeIsValid && !report.unavailable && range.start < report.baselineDate && <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800">Riwayat transaksi tercatat mulai {report.baselineDate}. Saldo sebelumnya menjadi saldo awal; transaksi sebelum tanggal itu tidak direkonstruksi.</p>}
      {report.unavailable && rangeIsValid && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">Belum ada pencatatan stok pada periode yang dipilih.</p>}
      {hasReconciliationIssue && <p role="alert" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Saldo hasil ledger berbeda dari saldo persediaan saat ini. Periksa transaksi stok sebelum melanjutkan.</p>}
    </div>

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Total Stok Saat Ini" value={`${formatNumber(report.current)} ${unit}`.trim()} subtitle={selectedItem?.item || 'Pilih barang'} icon={Boxes} />
      <StatCard title="Total Barang Masuk" value={`${formatNumber(report.inflow)} ${unit}`.trim()} subtitle="Pada periode terpilih" icon={ArrowDownRight} accent="secondary" />
      <StatCard title="Total Barang Keluar" value={`${formatNumber(report.outflow)} ${unit}`.trim()} subtitle="Pada periode terpilih" icon={ArrowUpRight} accent="amber" />
      <StatCard title="Selisih Stok" value={`${report.net > 0 ? '+' : ''}${formatNumber(report.net)} ${unit}`.trim()} subtitle="Masuk dikurangi keluar" icon={Activity} />
    </div>

    <section className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-4"><h3 className="font-semibold text-slate-900">Pergerakan stok · {selectedItem?.item || 'Barang'}</h3><p className="mt-1 text-sm text-slate-500">Sumbu mendatar menunjukkan periode; sumbu tegak menunjukkan jumlah stok ({unit}).</p></div>
      {rangeIsValid && !report.unavailable ? <BarChart key={`${itemId}-${range.start}-${range.end}-${grouping}`} buckets={report.buckets} grouping={grouping} unit={unit} /> : <div className="rounded-lg bg-slate-50 px-4 py-12 text-center text-sm text-slate-500">Grafik tidak tersedia untuk rentang ini.</div>}
    </section>

    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
      <div className="px-5 py-4"><h3 className="font-semibold text-slate-900">Ringkasan stok per periode</h3><p className="mt-1 text-sm text-slate-500">Saldo awal + masuk − keluar = saldo akhir</p></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left text-sm"><thead className="bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500"><tr>{['Periode', 'Stok awal', 'Pembelian masuk', 'Produksi masuk', 'Penyesuaian masuk', 'Produksi keluar', 'Pengiriman keluar', 'Penyesuaian keluar', 'Stok akhir'].map((heading) => <th key={heading} className="px-4 py-3 font-medium">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{!report.unavailable && report.buckets.map((bucket) => <tr key={bucket.start}><td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{formatBucketPeriod(bucket.start, bucket.end, grouping)}</td><td className="px-4 py-3">{formatNumber(bucket.opening)}</td><td className="px-4 py-3 text-emerald-700">{formatNumber(bucket.purchaseIn)}</td><td className="px-4 py-3 text-emerald-700">{formatNumber(bucket.productionIn)}</td><td className="px-4 py-3 text-emerald-700">{formatNumber(bucket.adjustmentIn)}</td><td className="px-4 py-3 text-amber-700">{formatNumber(bucket.productionOut)}</td><td className="px-4 py-3 text-amber-700">{formatNumber(bucket.shippingOut)}</td><td className="px-4 py-3 text-amber-700">{formatNumber(bucket.adjustmentOut)}</td><td className="px-4 py-3 font-semibold text-slate-900">{formatNumber(bucket.closing)}</td></tr>)}{(report.unavailable || !report.buckets.length) && <tr><td colSpan="9" className="px-5 py-10 text-center text-sm text-slate-400">Tidak ada saldo tercatat untuk periode ini.</td></tr>}</tbody></table></div>
    </section>

    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
      <div className="px-5 py-4"><h3 className="font-semibold text-slate-900">Riwayat transaksi stok</h3><p className="mt-1 text-sm text-slate-500">Perubahan saldo yang tercatat pada periode ini.</p></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[1060px] text-left text-sm"><thead className="bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500"><tr>{['Tanggal', 'No. transaksi', 'Barang', 'Jenis transaksi', 'Masuk', 'Keluar', 'Saldo setelah', 'Sumber', 'Catatan'].map((heading) => <th key={heading} className="px-4 py-3 font-medium">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{transactionBalances.map((transaction) => <tr key={transaction.id}><td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(transaction.occurredAt))}</td><td className="px-4 py-3.5 font-medium text-slate-700">{transaction.number || transaction.id}</td><td className="px-4 py-3.5">{transaction.item}</td><td className="px-4 py-3.5 text-slate-700">{stockTransactionLabels[transaction.type] || 'Penyesuaian stok'}</td><td className="px-4 py-3.5 text-emerald-700">{formatNumber(transaction.inflow ?? Math.max(0, transaction.delta))} {unit}</td><td className="px-4 py-3.5 text-amber-700">{formatNumber(transaction.outflow ?? Math.max(0, -transaction.delta))} {unit}</td><td className="px-4 py-3.5 font-medium text-slate-800">{formatNumber(transaction.balance)} {unit}</td><td className="px-4 py-3.5 text-slate-600">{transaction.source || '-'}</td><td className="max-w-[260px] truncate px-4 py-3.5 text-slate-500" title={transaction.note || transaction.reference}>{transaction.note || transaction.reference}</td></tr>)}{(!transactionBalances.length || report.unavailable) && <tr><td colSpan="9" className="px-5 py-10 text-center text-sm text-slate-400">Belum ada transaksi stok pada periode ini.</td></tr>}</tbody></table></div>
    </section>
  </section>;
}
