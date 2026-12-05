export function stockStatus(stock, minimum) {
  if (stock <= 0) return 'Habis';
  if (stock <= minimum) return 'Menipis';
  return 'Aman';
}

export function normalizeInventoryName(name = '') {
  return String(name).trim().toLocaleLowerCase('id-ID').replace(/^pelastik(?=\s)/, 'plastik');
}

export function findInventoryItem(data, itemName) {
  const requested = normalizeInventoryName(itemName);
  return data.persediaan.find((item) => String(item.item).trim().toLocaleLowerCase('id-ID') === String(itemName).trim().toLocaleLowerCase('id-ID'))
    || data.persediaan.find((item) => normalizeInventoryName(item.item) === requested);
}

export function sameInventoryItem(data, leftName, rightName) {
  const left = findInventoryItem(data, leftName);
  const right = findInventoryItem(data, rightName);
  return left && right ? String(left.id) === String(right.id) : normalizeInventoryName(leftName) === normalizeInventoryName(rightName);
}

export function findProductRecipe(data, productName) {
  const normalizedName = String(productName || '').trim().toLocaleLowerCase('id-ID');
  const recipe = data.recipes?.find((entry) => String(entry.produk || '').trim().toLocaleLowerCase('id-ID') === normalizedName);
  if (!normalizedName.includes('tempe plastik')) return recipe;
  const packaging = findInventoryItem(data, 'Plastik kemasan');
  if (!packaging) return recipe;
  const materials = recipe?.bahan || [];
  const existing = materials.find((material) => normalizeInventoryName(material.item) === 'plastik kemasan');
  const packagingMaterial = existing
    ? { ...existing, item: packaging.item, satuan: packaging.satuan, autoFromOutput: true }
    : { item: packaging.item, jumlahPerUnit: 1, satuan: packaging.satuan, autoFromOutput: true };
  return { ...(recipe || { id: `RESEP-${productName}`, produk: productName }), bahan: [...materials.filter((material) => normalizeInventoryName(material.item) !== 'plastik kemasan'), packagingMaterial] };
}

export function adjustInventory(data, itemName, delta, options = {}) {
  let found = false;
  const matched = findInventoryItem(data, itemName);
  const inventory = data.persediaan.map((item) => {
    if (!matched || String(item.id) !== String(matched.id)) return item;
    found = true;
    const stok = item.stok + delta;
    if (stok < 0) throw new Error(`Stok ${itemName} tidak mencukupi.`);
    return { ...item, stok, status: stockStatus(stok, item.minimum) };
  });
  if (!found) {
    if (delta < 0 || !options.createIfMissing) throw new Error(`Barang ${itemName} belum tersedia di persediaan.`);
    inventory.push({ id: Date.now() + Math.random(), item: itemName, kategori: options.kategori || 'Produk jadi', stok: delta, satuan: options.satuan || 'pcs', minimum: 0, expired: options.expired || '-', status: stockStatus(delta, 0) });
  }
  return { ...data, persediaan: inventory };
}

export function getBatchShipmentAvailability(data, batchId, excludeShipmentId = null) {
  const batch = data.monitoring.find((entry) => String(entry.id) === String(batchId));
  if (!batch || batch.status !== 'Selesai' || batch.batchApplied !== true) return 0;
  const allocated = data.pengiriman.filter((shipment) => String(shipment.batchId) === String(batchId)
    && shipment.id !== excludeShipmentId && shipment.status !== 'Dibatalkan')
    .reduce((sum, shipment) => sum + Number(shipment.jumlah || 0), 0);
  return Math.max(0, Number(batch.jumlah || 0) - allocated);
}

export function applyModuleChange(data, moduleKey, oldRow, nextRow) {
  let next = data;
  if (moduleKey === 'supplier') {
    const used = data.pembelian.some((purchase) => purchase.supplier === oldRow?.nama);
    if (!nextRow && used) throw new Error('Supplier tidak bisa dihapus karena masih digunakan oleh transaksi pembelian.');
    if (oldRow && nextRow && oldRow.nama !== nextRow.nama) {
      next = { ...next, pembelian: next.pembelian.map((purchase) => purchase.supplier === oldRow.nama ? { ...purchase, supplier: nextRow.nama } : purchase) };
    }
  }

  if (moduleKey === 'persediaan' && oldRow && (!nextRow || oldRow.item !== nextRow.item)) {
    const hasLedgerHistory = (data.stockTransactions || []).some((transaction) => String(transaction.itemId) === String(oldRow.id));
    if (!nextRow && hasLedgerHistory) throw new Error('Barang memiliki riwayat stok dan tidak dapat dihapus. Pertahankan barang dengan saldo nol agar audit tetap utuh.');
    if (!nextRow && oldRow.stok > 0) throw new Error('Stok barang harus dibuat nol melalui penyesuaian sebelum barang dapat dihapus.');
    if (oldRow.item === 'Kedelai impor' && (data.pembelian.some((purchase) => ['Diterima', 'Selesai'].includes(purchase.status)) || data.monitoring.some((batch) => batch.batchApplied || batch.status !== 'Selesai'))) {
      throw new Error('Nama atau penghapusan stok kedelai inti dikunci karena terhubung ke transaksi operasional.');
    }
    const referenced = data.monitoring.some((batch) => batch.produk === oldRow.item || batch.bahanTerpakai?.some((material) => material.item === oldRow.item))
      || data.pengiriman.some((shipment) => shipment.produk === oldRow.item)
      || data.rencana.some((plan) => plan.produk === oldRow.item)
      || data.pembelian.some((purchase) => (purchase.item || 'Kedelai impor') === oldRow.item)
      || data.recipes?.some((recipe) => recipe.produk === oldRow.item || recipe.bahan.some((material) => material.item === oldRow.item));
    if (referenced && !nextRow) throw new Error('Barang tidak bisa dihapus karena masih digunakan oleh produksi, rencana, atau pengiriman.');
    if (referenced && nextRow && oldRow.item !== nextRow.item) {
      next = {
        ...next,
        pengiriman: next.pengiriman.map((shipment) => shipment.produk === oldRow.item ? { ...shipment, produk: nextRow.item } : shipment),
        rencana: next.rencana.map((plan) => plan.produk === oldRow.item ? { ...plan, produk: nextRow.item } : plan),
        pembelian: next.pembelian.map((purchase) => (purchase.item || 'Kedelai impor') === oldRow.item ? { ...purchase, item: nextRow.item } : purchase),
        recipes: (next.recipes || []).map((recipe) => ({ ...recipe, produk: recipe.produk === oldRow.item ? nextRow.item : recipe.produk, bahan: recipe.bahan.map((material) => material.item === oldRow.item ? { ...material, item: nextRow.item } : material) })),
        monitoring: next.monitoring.map((batch) => ({ ...batch, produk: batch.produk === oldRow.item ? nextRow.item : batch.produk, bahanTerpakai: batch.bahanTerpakai?.map((material) => material.item === oldRow.item ? { ...material, item: nextRow.item } : material) })),
      };
    }
  }

  if (moduleKey === 'pembelian') {
    const received = (row) => row && ['Diterima', 'Selesai'].includes(row.status) ? Number(row.jumlah || 0) : 0;
    if (oldRow && received(oldRow) && !nextRow) throw new Error('Pembelian yang sudah diterima tidak dapat dihapus. Buat transaksi koreksi stok agar riwayat tetap utuh.');
    const oldItem = oldRow?.item || 'Kedelai impor';
    const newItem = nextRow?.item || 'Kedelai impor';
    const oldQty = received(oldRow);
    const newQty = received(nextRow);
    if (oldQty) next = adjustInventory(next, oldItem, -oldQty);
    if (newQty) next = adjustInventory(next, newItem, newQty);
  }

  if (moduleKey === 'monitoring') {
    const inputs = (row) => Array.isArray(row?.bahanTerpakai) && row.bahanTerpakai.length
      ? row.bahanTerpakai.map(({ item, jumlah }) => ({ item, jumlah: Number(jumlah || 0) }))
      : [{ item: 'Kedelai impor', jumlah: Number(row?.kedelaiTerpakai || 0) }];
    if (oldRow?.batchApplied && !nextRow) throw new Error('Batch selesai tidak dapat dihapus karena sudah mengubah stok. Buat koreksi stok dengan catatan audit.');
    if (oldRow?.batchApplied) {
      next = adjustInventory(next, oldRow.produk, -Number(oldRow.jumlah || 0));
      for (const material of inputs(oldRow)) if (material.jumlah) next = adjustInventory(next, material.item, material.jumlah);
    }
    if (nextRow?.status === 'Selesai') {
      if (!oldRow?.batchApplied) {
        const recipe = findProductRecipe(data, nextRow.produk);
        if (!recipe) throw new Error(`Resep ${nextRow.produk} belum tersedia.`);
        const usage = inputs(nextRow);
        const missing = recipe.bahan.filter((material) => !usage.some((entry) => sameInventoryItem(data, entry.item, material.item)));
        if (missing.length) throw new Error(`Pemakaian aktual belum mencakup: ${missing.map((material) => material.item).join(', ')}.`);
        nextRow.bahanTerpakai = recipe.bahan.map((material) => {
          const actual = usage.find((entry) => sameInventoryItem(data, entry.item, material.item));
          return { ...actual, item: material.item, satuan: material.satuan, autoFromOutput: Boolean(material.autoFromOutput), jumlah: material.autoFromOutput ? Number(nextRow.jumlah || 0) * Number(material.jumlahPerUnit || 0) : actual.jumlah };
        });
      }
      for (const material of inputs(nextRow)) if (material.jumlah) next = adjustInventory(next, material.item, -material.jumlah);
      next = adjustInventory(next, nextRow.produk, Number(nextRow.jumlah || 0), { createIfMissing: true, kategori: 'Produk jadi', satuan: 'pcs' });
      nextRow.batchApplied = true;
    } else if (nextRow) nextRow.batchApplied = false;
  }

  if (moduleKey === 'pengiriman') {
    const deliveredStatuses = ['Terkirim', 'Selesai', 'Diterima'];
    if (oldRow?.stockDeducted && !nextRow) throw new Error('Pengiriman yang sudah diberangkatkan tidak dapat dihapus. Batalkan dengan mempertahankan riwayat transaksi.');
    if (oldRow && deliveredStatuses.includes(oldRow.status) && !deliveredStatuses.includes(nextRow?.status)) throw new Error('Pengiriman yang sudah diterima tidak dapat dikembalikan ke status sebelum berangkat.');
    if (nextRow?.batchId && nextRow.status !== 'Dibatalkan') {
      const batch = next.monitoring.find((entry) => String(entry.id) === String(nextRow.batchId));
      const available = getBatchShipmentAvailability(data, nextRow.batchId, oldRow?.id);
      if (!batch || batch.status !== 'Selesai' || available <= 0) throw new Error('Batch sumber tidak lagi memiliki produk layak jual yang tersedia untuk dialokasikan.');
      if (Number(nextRow.jumlah) > available) throw new Error(`Jumlah melebihi sisa batch. Maksimal ${available} pcs masih tersedia.`);
      nextRow.produk = batch.produk;
      nextRow.batchNomor = batch.nomor;
      nextRow.batchTanggal = batch.tanggal;
    }
    if (oldRow?.stockDeducted) next = adjustInventory(next, oldRow.produk, oldRow.jumlah);
    const dispatches = nextRow && ['Dalam Perjalanan', 'Terkirim', 'Selesai', 'Diterima'].includes(nextRow.status);
    if (dispatches) next = adjustInventory(next, nextRow.produk, -nextRow.jumlah);
    if (nextRow) nextRow.stockDeducted = Boolean(dispatches);
  }

  return next;
}
