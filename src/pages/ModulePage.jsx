import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine, Pencil, Plus, Trash2 } from 'lucide-react';
import DataTable from '../components/ui/DataTable';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import PageHeader from '../components/ui/PageHeader';
import StatusBadge from '../components/ui/StatusBadge';
import { formatDate, formatNumber, formatRupiah } from '../utils/formatters';
import { adjustInventory, applyModuleChange, findInventoryItem, findProductRecipe, getBatchShipmentAvailability, sameInventoryItem, stockStatus } from '../utils/inventory';
import { productionStages } from '../data/mockData';
import StockInsights from '../components/inventory/StockInsights';

const receivedPurchaseStatuses = ['Diterima', 'Selesai'];
const couriers = [
  { name: 'Arvin Maulana', vehicle: 'B 1234 AM' },
  { name: 'Rasyid Danendra', vehicle: 'B 5678 RD' },
];
const today = () => new Date().toLocaleDateString('en-CA');

function display(value, type, row) {
  if (type === 'currency') return formatRupiah(value);
  if (type === 'number') return formatNumber(value);
  if (type === 'stock') return `${formatNumber(value)} ${row.satuan || ''}`.trim();
  if (type === 'unit') return row.satuan || '-';
  if (type === 'batchRef') return value ? `${value}${row.batchTanggal ? ` · ${formatDate(row.batchTanggal)}` : ''}` : '-';
  if (type === 'date') return formatDate(value);
  if (type === 'status') return <StatusBadge status={value} />;
  if (type === 'progress') return <div className="flex min-w-28 items-center gap-2"><div className="h-1.5 flex-1 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-[#087C50]" style={{ width: `${value}%` }} /></div><span className="text-xs tabular-nums">{value}%</span></div>;
  return value || '-';
}

function makeNumber(prefix, rows) {
  const max = rows.reduce((highest, row) => {
    const match = row.nomor?.match(/(\d+)$/);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  return `${prefix}-${new Date().getFullYear()}-${String(max + 1).padStart(3, '0')}`;
}

export default function ModulePage({ moduleKey, config, data, rows, commit, notify }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua status');
  const [categoryFilter, setCategoryFilter] = useState('Semua kategori');
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [stockAction, setStockAction] = useState(null);
  const [stockAmount, setStockAmount] = useState('');
  const [stockNote, setStockNote] = useState('');
  const [supplierHistory, setSupplierHistory] = useState(null);

  const filtered = useMemo(() => rows.filter((row) => {
    const matchesQuery = Object.values(row).some((value) => String(value).toLowerCase().includes(query.trim().toLowerCase()));
    const matchesStatus = statusFilter === 'Semua status' || row.status === statusFilter;
    const matchesCategory = categoryFilter === 'Semua kategori' || row.kategori === categoryFilter;
    return matchesQuery && matchesStatus && matchesCategory;
  }), [rows, query, statusFilter, categoryFilter]);

  const openForm = (row = null) => {
    const base = row ? { ...row } : {};
    if (row && moduleKey === 'pembelian') Object.assign(base, { item: row.item || 'Kedelai impor', hargaPerUnit: row.hargaPerUnit ?? row.hargaPerKg ?? 0, satuan: row.satuan || 'kg', status: row.status === 'Diproses' ? 'Menunggu' : row.status === 'Selesai' ? 'Diterima' : row.status });
    if (row && moduleKey === 'monitoring' && !Array.isArray(row.bahanTerpakai)) Object.assign(base, { bahanTerpakai: [{ item: 'Kedelai impor', jumlah: Number(row.kedelaiTerpakai || 0), satuan: 'kg' }], batchApplied: row.status === 'Selesai' });
    if (row && moduleKey === 'monitoring' && !base.batchApplied) {
      const recipe = findProductRecipe(data, base.produk);
      const existingUsage = Array.isArray(base.bahanTerpakai) ? base.bahanTerpakai : [];
      const missingUsage = (recipe?.bahan || []).filter((material) => !existingUsage.some((usage) => sameInventoryItem(data, usage.item, material.item))).map((material) => ({ item: material.item, jumlah: Number(base.jumlah || 0) * material.jumlahPerUnit, satuan: material.satuan, autoFromOutput: material.autoFromOutput }));
      const normalizedUsage = existingUsage.map((usage) => {
        const masterItem = findInventoryItem(data, usage.item);
        const material = recipe?.bahan.find((entry) => sameInventoryItem(data, entry.item, usage.item));
        const normalized = masterItem ? { ...usage, item: masterItem.item, satuan: masterItem.satuan } : usage;
        return material?.autoFromOutput ? { ...normalized, satuan: material.satuan, autoFromOutput: true, jumlah: Number(base.jumlah || 0) * material.jumlahPerUnit } : normalized;
      });
      base.bahanTerpakai = [...normalizedUsage, ...missingUsage];
    }
    if (!row) {
      if (moduleKey === 'supplier') Object.assign(base, { kode: `SUP-${String(Math.max(0, ...rows.map((item) => Number(item.kode?.split('-')[1]) || 0)) + 1).padStart(3, '0')}`, status: 'Aktif', harga: 0 });
      if (moduleKey === 'pembelian') {
        const supplier = data.supplier.find((item) => item.status === 'Aktif');
        const item = data.persediaan.find((entry) => entry.kategori !== 'Produk jadi');
        Object.assign(base, { nomor: makeNumber('PO', rows), supplier: supplier?.nama || '', item: item?.item || '', satuan: item?.satuan || '', tanggal: today(), jumlah: 0, hargaPerUnit: supplier?.harga || 0, total: 0, status: 'Menunggu' });
      }
      if (moduleKey === 'rencana') Object.assign(base, { nomor: makeNumber('PR', rows), produk: data.persediaan.find((item) => item.kategori === 'Produk jadi')?.item || '', target: 0, kebutuhan: 0, jadwal: today(), status: 'Draft' });
      if (moduleKey === 'monitoring') Object.assign(base, { nomor: makeNumber('BTH', rows), jumlah: 0, hasilGagal: 0, bahanTerpakai: [], tanggal: today(), tahap: productionStages[0], progress: 0, status: 'Terjadwal' });
      if (moduleKey === 'persediaan') Object.assign(base, { kategori: 'Bahan baku', stok: 0, satuan: 'kg', minimum: 0, expired: '-', status: 'Kritis' });
      if (moduleKey === 'pengiriman') Object.assign(base, { nomor: makeNumber('KRM', rows), batchId: '', batchNomor: '', batchTanggal: '', produk: '', pelanggan: '', tujuan: '', jumlah: 0, driver: couriers[0].name, kendaraan: couriers[0].vehicle, status: 'Persiapan' });
    }
    setEditing(row);
    setForm(base);
    setFormError('');
    setModalOpen(true);
  };

  const updateField = (key, value) => {
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (moduleKey === 'pembelian' && key === 'supplier') {
        const supplier = data.supplier.find((item) => item.nama === value);
        next.hargaPerUnit = supplier?.harga || 0;
      }
      if (moduleKey === 'pembelian' && key === 'item') next.satuan = data.persediaan.find((item) => item.item === value)?.satuan || '';
      if (moduleKey === 'pembelian' && ['jumlah', 'hargaPerUnit'].includes(key)) next.total = Number(next.jumlah || 0) * Number(next.hargaPerUnit || 0);
      if (moduleKey === 'rencana' && ['produk', 'target'].includes(key)) {
        const recipe = findProductRecipe(data, next.produk);
        const soy = recipe?.bahan.find((material) => material.item.toLowerCase().includes('kedelai'));
        next.kebutuhan = Number(next.target || 0) * Number(soy?.jumlahPerUnit || 0);
      }
      if (moduleKey === 'monitoring' && key === 'rencanaId') {
        const plan = data.rencana.find((item) => String(item.id) === String(value));
        if (plan) {
          next.produk = plan.produk;
          next.jumlah = plan.target;
          next.bahanTerpakai = (findProductRecipe(data, plan.produk)?.bahan || []).map((material) => ({ item: material.item, jumlah: material.jumlahPerUnit * plan.target, satuan: material.satuan, autoFromOutput: material.autoFromOutput }));
        }
      }
      if (moduleKey === 'pengiriman' && key === 'batchId') {
        const batch = data.monitoring.find((entry) => String(entry.id) === String(value));
        const available = batch ? getBatchShipmentAvailability(data, value, editing?.id) : 0;
        next.produk = batch?.produk || '';
        next.batchNomor = batch?.nomor || '';
        next.batchTanggal = batch?.tanggal || '';
        next.jumlah = available;
      }
      if (moduleKey === 'pengiriman' && key === 'driver') next.kendaraan = couriers.find((courier) => courier.name === value)?.vehicle || '';
      if (moduleKey === 'monitoring' && key === 'jumlah') {
        const previousQuantity = Number(current.jumlah || 0);
        const recipe = findProductRecipe(data, current.produk);
        next.bahanTerpakai = current.bahanTerpakai?.length
          ? current.bahanTerpakai.map((material) => {
            const recipeMaterial = recipe?.bahan.find((entry) => sameInventoryItem(data, entry.item, material.item));
            return { ...material, autoFromOutput: recipeMaterial?.autoFromOutput ?? material.autoFromOutput, jumlah: recipeMaterial?.autoFromOutput ? Number(value || 0) * recipeMaterial.jumlahPerUnit : previousQuantity > 0 ? Number(material.jumlah || 0) * Number(value || 0) / previousQuantity : Number(value || 0) * Number(recipeMaterial?.jumlahPerUnit || 0) };
          })
          : (recipe?.bahan || []).map((material) => ({ item: material.item, jumlah: Number(value || 0) * material.jumlahPerUnit, satuan: material.satuan, autoFromOutput: material.autoFromOutput }));
      }
      if (moduleKey === 'monitoring' && key === 'produk' && !next.rencanaId) {
        next.bahanTerpakai = (findProductRecipe(data, value)?.bahan || []).map((material) => ({ item: material.item, jumlah: material.jumlahPerUnit * Number(next.jumlah || 0), satuan: material.satuan, autoFromOutput: material.autoFromOutput }));
      }
      if (moduleKey === 'monitoring' && key === 'produk' && next.rencanaId) {
        const plan = data.rencana.find((item) => String(item.id) === String(next.rencanaId));
        if (plan?.produk !== value) {
          next.rencanaId = '';
          next.bahanTerpakai = (findProductRecipe(data, value)?.bahan || []).map((material) => ({ item: material.item, jumlah: material.jumlahPerUnit * Number(next.jumlah || 0), satuan: material.satuan, autoFromOutput: material.autoFromOutput }));
        }
      }
      if (moduleKey === 'monitoring' && key === 'tahap') {
        next.progress = Math.round(productionStages.indexOf(value) / (productionStages.length - 1) * 100);
        next.status = value === 'Selesai' ? 'Selesai' : value === productionStages[0] ? 'Terjadwal' : 'Berjalan';
      }
      if (moduleKey === 'monitoring' && key === 'status') {
        if (value === 'Selesai') { next.tahap = 'Selesai'; next.progress = 100; }
        else if (value === 'Terjadwal') { next.tahap = productionStages[0]; next.progress = 0; }
        else if (value === 'Berjalan' && next.tahap === productionStages[0]) { next.tahap = productionStages[1]; next.progress = Math.round(1 / (productionStages.length - 1) * 100); }
        else if (next.tahap === 'Selesai') { next.tahap = 'Pengemasan'; next.progress = 89; }
      }
      if (moduleKey === 'persediaan' && ['stok', 'minimum'].includes(key)) next.status = stockStatus(Number(next.stok || 0), Number(next.minimum || 0));
      if (moduleKey === 'persediaan' && key === 'kategori') next.satuan = value === 'Bahan baku' ? 'kg' : 'pcs';
      return next;
    });
  };

  const save = (event) => {
    event.preventDefault();
    const row = { ...form, id: editing?.id || crypto.randomUUID(), updatedAt: new Date().toISOString() };
    if (moduleKey === 'pembelian') {
      row.hargaPerUnit = Number(row.hargaPerUnit ?? row.hargaPerKg ?? 0);
      row.satuan = data.persediaan.find((item) => item.item === row.item)?.satuan || row.satuan || 'kg';
      row.total = Number(row.jumlah) * row.hargaPerUnit;
    }
    if (moduleKey === 'monitoring') {
      const stageIndex = productionStages.indexOf(row.tahap);
      row.progress = row.status === 'Selesai' ? 100 : Math.max(0, Math.round(stageIndex / (productionStages.length - 1) * 100));
      if (row.status === 'Selesai') row.tahap = 'Selesai';
      row.kedelaiTerpakai = (row.bahanTerpakai || []).filter((material) => material.item.toLowerCase().includes('kedelai')).reduce((sum, material) => sum + Number(material.jumlah || 0), 0);
      const recipe = findProductRecipe(data, row.produk);
      row.bahanTerpakai = (row.bahanTerpakai || []).map((usage) => {
        const recipeMaterial = recipe?.bahan.find((material) => material.item === usage.item);
        return recipeMaterial?.autoFromOutput ? { ...usage, satuan: recipeMaterial.satuan, autoFromOutput: true, jumlah: Number(row.jumlah || 0) * recipeMaterial.jumlahPerUnit } : usage;
      });
    }
    if (moduleKey === 'persediaan') row.status = stockStatus(Number(row.stok), Number(row.minimum));
    if (moduleKey === 'persediaan' && editing && (editing.kategori !== row.kategori || editing.satuan !== row.satuan) && (editing.stok > 0 || (data.stockTransactions || []).some((transaction) => String(transaction.itemId) === String(editing.id)))) {
      setFormError('Kategori dan satuan dikunci setelah barang memiliki stok atau riwayat transaksi.');
      return;
    }
    if (moduleKey === 'pengiriman') row.stockDeducted = ['Dalam Perjalanan', 'Terkirim', 'Selesai', 'Diterima'].includes(row.status);
    if (moduleKey === 'pengiriman' && editing?.status === 'Terkirim' && (row.produk !== editing.produk || Number(row.jumlah) !== Number(editing.jumlah) || row.status !== editing.status)) {
      setFormError('Pengiriman yang sudah terkirim tidak dapat diubah pada bagian yang memengaruhi saldo stok. Buat koreksi melalui penyesuaian stok.');
      return;
    }
    if (moduleKey === 'monitoring' && editing && data.pengiriman.some((shipment) => String(shipment.batchId) === String(editing.id)) && (row.produk !== editing.produk || Number(row.jumlah) !== Number(editing.jumlah) || row.status !== 'Selesai')) {
      setFormError('Batch ini sudah dipakai sebagai sumber pengiriman. Produk, jumlah hasil baik, dan status selesai dikunci agar sisa batch tetap konsisten.');
      return;
    }
    if (moduleKey === 'pembelian' && (!row.item || Number(row.jumlah) <= 0 || Number(row.hargaPerUnit) <= 0)) { setFormError('Pilih bahan serta isi jumlah dan harga per satuan lebih besar dari nol.'); return; }
    if (moduleKey === 'supplier' && Number(row.harga) <= 0) { setFormError('Harga kedelai harus lebih besar dari nol.'); return; }
    if (moduleKey === 'monitoring' && (Number(row.jumlah) <= 0 || Number(row.hasilGagal || 0) < 0 || (row.bahanTerpakai || []).some((material) => Number(material.jumlah) < 0))) { setFormError('Jumlah hasil baik harus lebih besar dari nol dan hasil gagal/pemakaian bahan tidak boleh negatif.'); return; }
    if (moduleKey === 'monitoring' && row.status === 'Selesai' && !editing?.batchApplied) {
      const recipe = findProductRecipe(data, row.produk);
      const missingMaterials = recipe?.bahan.filter((material) => !(row.bahanTerpakai || []).some((usage) => usage.item === material.item)) || [];
      if (!recipe || missingMaterials.length) { setFormError(`Resep atau pemakaian aktual belum lengkap${missingMaterials.length ? `: ${missingMaterials.map((material) => material.item).join(', ')}` : ''}.`); return; }
    }
    if (moduleKey === 'pengiriman' && Number(row.jumlah) <= 0) { setFormError('Jumlah produk harus lebih besar dari nol.'); return; }
    if (moduleKey === 'pengiriman' && !row.batchId && !editing) { setFormError('Pilih batch produksi selesai sebagai sumber barang.'); return; }
    if (moduleKey === 'monitoring' && editing?.batchApplied && row.status === 'Dibatalkan') { setFormError('Batch yang sudah selesai tidak dapat dibatalkan. Buat penyesuaian dengan catatan jika diperlukan.'); return; }
    if (moduleKey === 'rencana') {
      const recipe = findProductRecipe(data, row.produk);
      if (!recipe || Number(row.target) <= 0) { setFormError('Pilih produk dengan resep aktif dan target produksi lebih besar dari nol.'); return; }
      row.kebutuhan = Number(row.target) * Number(recipe.bahan.find((material) => material.item.toLowerCase().includes('kedelai'))?.jumlahPerUnit || 0);
      const shortages = recipe.bahan.map((material) => ({ ...material, need: Number(row.target) * material.jumlahPerUnit, stock: data.persediaan.find((item) => item.item === material.item)?.stok || 0 })).filter((material) => material.stock < material.need);
      if (shortages.length) { setFormError(`Stok bahan kurang: ${shortages.map((item) => `${item.item} kurang ${formatNumber(item.need - item.stock)} ${item.satuan}`).join(', ')}.`); return; }
    }
    if (moduleKey === 'persediaan' && Number(row.minimum) < 0) { setFormError('Stok minimum tidak boleh negatif.'); return; }
    if (moduleKey === 'pembelian' && receivedPurchaseStatuses.includes(row.status) && !data.persediaan.some((item) => item.item === row.item)) {
      setFormError('Tambahkan bahan tersebut ke persediaan sebelum menerima pembelian.');
      return;
    }
    const duplicate = rows.some((item) => item.id !== editing?.id && (item.kode && item.kode === row.kode || item.nomor && item.nomor === row.nomor || moduleKey === 'persediaan' && item.item.toLowerCase() === row.item.toLowerCase() || moduleKey === 'supplier' && item.nama.toLowerCase() === row.nama.toLowerCase()));
    if (duplicate) { setFormError('Kode atau nomor tersebut sudah digunakan.'); return; }
    try {
      let next = applyModuleChange(data, moduleKey, editing, row);
      if (moduleKey === 'supplier' && editing?.nama !== row.nama) {
        next = { ...next, pembelian: next.pembelian.map((purchase) => purchase.supplier === editing?.nama ? { ...purchase, supplier: row.nama } : purchase) };
      }
      next = { ...next, [moduleKey]: editing ? next[moduleKey].map((item) => item.id === editing.id ? row : item) : [row, ...next[moduleKey]] };
      commit(() => next, `${config.singular} ${editing ? 'diperbarui' : 'ditambahkan'}${moduleKey === 'pembelian' && receivedPurchaseStatuses.includes(row.status) ? ` · ${row.item} +${row.jumlah - (editing && receivedPurchaseStatuses.includes(editing.status) ? editing.jumlah : 0)} ${row.satuan}` : moduleKey === 'pengiriman' ? ` · ${row.nomor}${row.batchNomor ? ` dari batch ${row.batchNomor}` : ''}` : moduleKey === 'monitoring' ? ` · batch ${row.nomor}` : ''}`, moduleKey);
      notify(`${config.singular} ${editing ? 'diperbarui' : 'ditambahkan'}`, 'Perubahan tersimpan.');
      setModalOpen(false);
    } catch (error) {
      setFormError(error.message);
      notify('Perubahan belum disimpan', error.message);
    }
  };

  const remove = () => {
    const row = pendingDelete;
    try {
      let next = applyModuleChange(data, moduleKey, row, null);
      next = { ...next, [moduleKey]: next[moduleKey].filter((item) => item.id !== row.id) };
      commit(() => next, `${config.singular} ${row.nama || row.nomor || row.item} dihapus`, moduleKey);
      notify(`${config.singular} dihapus`, 'Data dan penyesuaian stok berhasil diperbarui.');
      setPendingDelete(null);
    } catch (error) {
      notify('Data belum dihapus', error.message);
      setPendingDelete(null);
    }
  };

  const saveStockAction = (event) => {
    event.preventDefault();
    const amount = Number(stockAmount);
    if (!Number.isFinite(amount) || amount <= 0) { notify('Jumlah tidak valid', 'Masukkan jumlah lebih besar dari nol.'); return; }
    try {
      const delta = stockAction.type === 'in' ? amount : -amount;
      const next = adjustInventory(data, stockAction.row.item, delta);
      const actionNote = stockNote.trim() || 'Penyesuaian stok manual';
      commit(() => next, `${actionNote} · ${stockAction.row.item} ${stockAction.type === 'in' ? 'masuk' : 'keluar'} ${formatNumber(amount)} ${stockAction.row.satuan}`, 'persediaan');
      notify('Stok diperbarui', `Stok ${stockAction.row.item} berhasil diperbarui.`);
      setStockAction(null);
      setStockAmount('');
      setStockNote('');
    } catch (error) {
      notify('Stok belum diperbarui', error.message);
    }
  };

  const columns = config.columns.map(([key, label, type]) => ({ key, label, render: (row) => display(moduleKey === 'persediaan' && key === 'status' ? stockStatus(row.stok, row.minimum) : moduleKey === 'pembelian' && key === 'status' ? row.status === 'Diproses' ? 'Menunggu' : row.status === 'Selesai' ? 'Diterima' : row.status : key === 'item' && moduleKey === 'pembelian' ? row.item || 'Kedelai impor' : key === 'hargaPerUnit' && moduleKey === 'pembelian' ? row.hargaPerUnit ?? row.hargaPerKg : row[key], type, row) }));
  columns.push({
    key: 'actions', label: 'Aksi', align: 'right', render: (row) => <div className="flex justify-end gap-0.5">
      {moduleKey === 'supplier' && <button type="button" onClick={() => setSupplierHistory(row)} className="rounded-md px-2 py-2 text-xs font-medium text-[#087C50] hover:bg-emerald-50">Riwayat</button>}
      {moduleKey === 'persediaan' && <Link to={`/persediaan/${row.id}`} className="rounded-md px-2 py-2 text-xs font-medium text-[#087C50] hover:bg-emerald-50">Detail</Link>}
      {moduleKey === 'persediaan' && <><button type="button" onClick={() => setStockAction({ row, type: 'in' })} className="rounded-md p-2 text-slate-500 hover:bg-emerald-50 hover:text-[#087C50]" aria-label={`Stok masuk ${row.item}`} title="Stok masuk"><ArrowDownToLine className="h-4 w-4" /></button><button type="button" onClick={() => setStockAction({ row, type: 'out' })} className="rounded-md p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700" aria-label={`Stok keluar ${row.item}`} title="Stok keluar"><ArrowUpFromLine className="h-4 w-4" /></button></>}
      <button type="button" onClick={() => openForm(row)} className="rounded-md p-2 text-slate-500 hover:bg-emerald-50 hover:text-[#087C50]" aria-label={`Edit ${config.singular}`} title="Edit"><Pencil className="h-4 w-4" /></button>
      <button type="button" onClick={() => setPendingDelete(row)} className="rounded-md p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600" aria-label={`Hapus ${config.singular}`} title="Hapus"><Trash2 className="h-4 w-4" /></button>
    </div>
  });

  const filters = [];
  const statusOptions = ['Semua status', ...new Set(rows.map((row) => row.status).filter(Boolean))];
  filters.push({ value: statusFilter, onChange: setStatusFilter, options: statusOptions.map((value) => ({ value, label: value })) });
  if (moduleKey === 'persediaan') {
    const categoryOptions = ['Semua kategori', 'Bahan baku', 'Bahan pendukung', 'Produk jadi'];
    filters.unshift({ value: categoryFilter, onChange: setCategoryFilter, options: categoryOptions.map((value) => ({ value, label: value })) });
  }

  return <>
    <PageHeader title={config.title} description={config.description} action={<button type="button" onClick={() => openForm()} className="inline-flex items-center gap-2 rounded-lg bg-[#087C50] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#066340]"><Plus className="h-4 w-4" />{config.button}</button>} />
    {moduleKey === 'persediaan' && <StockInsights data={data} />}
    <DataTable columns={columns} data={filtered} searchQuery={query} onSearchChange={setQuery} searchPlaceholder={config.search} filters={filters} />

    <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={`${editing ? 'Edit' : 'Tambah'} ${config.singular}`} subtitle="Lengkapi informasi berikut.">
      <form onSubmit={save} className="space-y-4">
        {config.fields.map(([key, label, type, options]) => {
          const dynamicOptions = type === 'supplier' ? data.supplier.filter((item) => item.status === 'Aktif').map((item) => item.nama) : type === 'product' ? data.persediaan.filter((item) => item.kategori === 'Produk jadi').map((item) => item.item) : type === 'inventoryItem' ? data.persediaan.filter((item) => item.kategori !== 'Produk jadi').map((item) => item.item) : type === 'courier' ? couriers.map((courier) => courier.name) : type === 'plan' ? data.rencana.filter((plan) => plan.status !== 'Selesai').map((plan) => plan) : type === 'batch' ? data.monitoring.filter((batch) => batch.status === 'Selesai' && getBatchShipmentAvailability(data, batch.id, editing?.id) > 0) : type === 'stage' ? productionStages : options;
          const readOnly = ['calculated', 'calculatedUnit', 'calculatedText', 'batchProduct', 'courierVehicle'].includes(type) || moduleKey === 'persediaan' && key === 'stok' && Boolean(editing) || moduleKey === 'persediaan' && key === 'satuan' && Boolean(editing) && (editing.stok > 0 || (data.stockTransactions || []).some((transaction) => String(transaction.itemId) === String(editing.id)));
          if (type === 'materials') {
            const recipe = findProductRecipe(data, form.produk);
            const estimates = (recipe?.bahan || []).map((material) => ({ ...material, estimate: Number(form.jumlah || 0) * Number(material.jumlahPerUnit || 0), stock: Number(findInventoryItem(data, material.item)?.stok || 0) }));
            const shortages = (form[key] || []).map((usage) => ({ ...usage, master: findInventoryItem(data, usage.item) })).filter((usage) => Number(usage.jumlah || 0) > Number(usage.master?.stok || 0));
            return <div key={key} className="space-y-4 rounded-lg border border-slate-200 p-3">
              <section>
                <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-sm font-medium text-slate-700">Kebutuhan resep</h3><span className="text-xs text-slate-500">Untuk {formatNumber(form.jumlah || 0)} pcs</span></div>
                {estimates.length ? <div className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                  {estimates.map((material) => <div key={material.item} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <span className="text-slate-700">{material.item}{material.autoFromOutput && <span className="ml-1.5 text-xs text-[#087C50]">otomatis</span>}</span>
                    <span className="text-right tabular-nums"><span className="font-medium text-slate-900">{formatNumber(material.estimate)} {material.satuan}</span><span className="ml-2 text-xs text-slate-500">stok {formatNumber(material.stock)}</span></span>
                  </div>)}
                </div> : <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Resep belum tersedia untuk produk ini.</p>}
                {shortages.length > 0 && <p role="alert" className="mt-2 text-xs font-medium text-rose-700">Stok belum mencukupi: {shortages.map((item) => `${item.master?.item || item.item} (tersedia ${formatNumber(item.master?.stok || 0)} ${item.satuan}, dibutuhkan ${formatNumber(item.jumlah)} ${item.satuan})`).join('; ')}. Batch tidak dapat diselesaikan.</p>}
              </section>
              <section className="border-t border-slate-100 pt-3">
                <h3 className="mb-2 text-sm font-medium text-slate-700">Pemakaian aktual</h3>
                {(form[key] || []).length ? <div className="space-y-2">{form[key].map((material, index) => {
                  const recipeMaterial = recipe?.bahan.find((entry) => sameInventoryItem(data, entry.item, material.item));
                  const automatic = Boolean(material.autoFromOutput || recipeMaterial?.autoFromOutput);
                  const amount = automatic ? Number(form.jumlah || 0) * Number(recipeMaterial?.jumlahPerUnit || 0) : material.jumlah;
                  return <label key={`${material.item}-${index}`} className="grid grid-cols-[minmax(0,1fr)_110px_44px] items-center gap-2 text-xs text-slate-600">
                    <span>{material.item}{automatic && <span className="ml-1 text-[10px] text-[#087C50]">otomatis</span>}</span>
                    <input aria-label={`Pemakaian ${material.item}`} type="number" min="0" step="any" readOnly={automatic} value={amount} onChange={(event) => updateField(key, form[key].map((entry, entryIndex) => entryIndex === index ? { ...entry, jumlah: Number(event.target.value) } : entry))} className={`w-full rounded-lg border border-slate-200 px-2 py-2 text-sm text-slate-800 ${automatic ? 'bg-slate-50' : ''}`} />
                    <span>{material.satuan}</span>
                  </label>;
                })}</div> : <p className="text-xs text-slate-500">Pilih rencana atau produk untuk memuat bahan resep.</p>}
              </section>
            </div>;
          }
          return <label key={key} className="block text-sm font-medium text-slate-700">{label}
            {type === 'select' || ['supplier', 'product', 'stage', 'inventoryItem', 'courier'].includes(type) ? <select required value={form[key] || ''} onChange={(event) => updateField(key, event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">Pilih</option>{(dynamicOptions || []).map((option) => <option key={option}>{option}</option>)}</select>
              : type === 'courierVehicle' ? <input value={form.kendaraan || ''} readOnly className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600" />
                : type === 'batchProduct' ? <input value={form.produk || ''} readOnly className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600" />
                  : type === 'batch' ? <><select required={!(editing && !form.batchId)} value={form[key] || ''} onChange={(event) => updateField(key, event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">Pilih batch selesai</option>{dynamicOptions.map((batch) => <option key={batch.id} value={batch.id}>{batch.nomor} · {batch.produk} · {formatDate(batch.tanggal)} · sisa {getBatchShipmentAvailability(data, batch.id, editing?.id)} pcs</option>)}</select>{!dynamicOptions.length && <span className="mt-1 block text-xs text-amber-700">Belum ada batch selesai dengan produk yang tersedia.</span>}</>
                    : type === 'calculatedText' ? <input value={key === 'batchNomor' ? `${form.batchNomor || '-'}${form.batchTanggal ? ` · ${formatDate(form.batchTanggal)}` : ''}` : form[key] || ''} readOnly className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600" />
                      : type === 'plan' ? <select value={form[key] || ''} onChange={(event) => updateField(key, event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">Batch tanpa rencana</option>{dynamicOptions.map((plan) => <option key={plan.id} value={plan.id}>{plan.nomor} · {plan.produk} · {formatNumber(plan.target)} pcs</option>)}</select>
                        : type === 'calculated' ? <input value={moduleKey === 'pembelian' ? formatRupiah(Number(form.jumlah || 0) * Number(form.hargaPerUnit ?? form.hargaPerKg ?? 0)) : `${formatNumber(form.kebutuhan || 0)} kg kedelai`} readOnly className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600" />
                          : type === 'calculatedUnit' ? <input value={form.satuan || (data.persediaan.find((item) => item.item === form.item)?.satuan || '')} readOnly className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600" />
                            : type === 'unit' ? <select required value={form[key] || ''} onChange={(event) => updateField(key, event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="kg">kg</option><option value="gram">gram</option><option value="liter">liter</option><option value="pcs">pcs</option><option value="pack">pack</option></select>
                              : <input required={!(moduleKey === 'pengiriman' && key === 'pelanggan' && editing)} type={type === 'date' ? 'date' : ['number', 'stock'].includes(type) ? 'number' : type || 'text'} min={['number', 'stock'].includes(type) ? 0 : undefined} step={type === 'number' ? 'any' : undefined} value={form[key] ?? ''} readOnly={readOnly} onChange={(event) => updateField(key, ['number', 'stock'].includes(type) ? Number(event.target.value) : event.target.value)} className={`mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-[#087C50] focus:outline-none focus:ring-2 focus:ring-[#087C50]/15 ${readOnly ? 'bg-slate-50 text-slate-500' : ''}`} />}
            {moduleKey === 'pengiriman' && key === 'jumlah' && form.batchId && <span className="mt-1 block text-xs font-normal text-slate-500">Sisa batch yang dapat dikirim: {formatNumber(getBatchShipmentAvailability(data, form.batchId, editing?.id))} pcs</span>}
          </label>;
        })}
        {formError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Batal</button><button className="rounded-lg bg-[#087C50] px-4 py-2 text-sm font-medium text-white">Simpan</button></div>
      </form>
    </Modal>

    <Modal isOpen={Boolean(stockAction)} onClose={() => setStockAction(null)} title={stockAction?.type === 'in' ? 'Stok Masuk' : 'Stok Keluar'} subtitle={stockAction?.row.item}>
      <form onSubmit={saveStockAction} className="space-y-4"><label className="block text-sm font-medium text-slate-700">Jumlah ({stockAction?.row.satuan})<input autoFocus required type="number" min="0.01" step="any" value={stockAmount} onChange={(event) => setStockAmount(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label><label className="block text-sm font-medium text-slate-700">Catatan transaksi<input value={stockNote} onChange={(event) => setStockNote(event.target.value)} placeholder="Contoh: koreksi hasil opname" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setStockAction(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Batal</button><button className="rounded-lg bg-[#087C50] px-4 py-2 text-sm font-medium text-white">Simpan</button></div></form>
    </Modal>

    <ConfirmDialog isOpen={Boolean(pendingDelete)} title={`Hapus ${config.singular.toLowerCase()}?`} message="Data ini akan dihapus. Perubahan stok terkait ikut diperhitungkan." onCancel={() => setPendingDelete(null)} onConfirm={remove} />

    <Modal isOpen={Boolean(supplierHistory)} onClose={() => setSupplierHistory(null)} title={`Riwayat pembelian · ${supplierHistory?.nama || ''}`} subtitle="Transaksi yang terhubung dengan supplier ini.">
      <div className="max-h-[60vh] overflow-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="sticky top-0 bg-slate-50 text-xs text-slate-500"><tr>{['Nomor PO', 'Bahan', 'Tanggal', 'Jumlah', 'Status'].map((heading) => <th key={heading} className="px-3 py-2 font-medium">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{data.pembelian.filter((purchase) => purchase.supplier === supplierHistory?.nama).map((purchase) => <tr key={purchase.id}><td className="px-3 py-3 font-medium">{purchase.nomor}</td><td className="px-3 py-3">{purchase.item || 'Kedelai impor'}</td><td className="px-3 py-3">{formatDate(purchase.tanggal)}</td><td className="px-3 py-3">{formatNumber(purchase.jumlah)} {purchase.satuan || 'kg'}</td><td className="px-3 py-3"><StatusBadge status={purchase.status === 'Diproses' ? 'Menunggu' : purchase.status === 'Selesai' ? 'Diterima' : purchase.status} /></td></tr>)}{!data.pembelian.some((purchase) => purchase.supplier === supplierHistory?.nama) && <tr><td colSpan="5" className="px-3 py-8 text-center text-slate-400">Belum ada transaksi pembelian.</td></tr>}</tbody></table></div>
    </Modal>
  </>;
}
