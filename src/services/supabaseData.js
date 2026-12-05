import { supabase } from '../lib/supabase';
import { productionStages } from '../data/mockData';
import { stockStatus } from '../utils/inventory';
import { localDateKey } from '../utils/stockLedger';

// ====== PETA NILAI DATABASE -> APLIKASI ======
const STATUS = {
    active: 'Aktif', inactive: 'Nonaktif', pending: 'Menunggu', received: 'Diterima', cancelled: 'Dibatalkan',
    draft: 'Draft', scheduled: 'Terjadwal', approved: 'Disetujui', delayed: 'Tertunda',
    in_progress: 'Berjalan', running: 'Berjalan', completed: 'Selesai', done: 'Selesai',
    preparing: 'Persiapan', in_transit: 'Dalam Perjalanan', shipped: 'Terkirim', delivered: 'Diterima',
};
const CATEGORY = {
    bahan_baku: 'Bahan baku',
    kemasan: 'Bahan pendukung',
    produk_jadi: 'Produk jadi',
};
const REV_CATEGORY = { 'Bahan baku': 'bahan_baku', 'Bahan pendukung': 'kemasan', 'Produk jadi': 'produk_jadi' };
const LEDGER_TYPES = ['purchase_in', 'production_in', 'production_out', 'shipping_out', 'adjustment_in', 'adjustment_out'];

const label = (value) => STATUS[String(value || '').toLowerCase()] || value || '';
const category = (value) => CATEGORY[String(value || '').toLowerCase()] || value || '';
const num = (value) => Number(value || 0);

function ledgerType(tx, delta) {
    if (LEDGER_TYPES.includes(tx.transaction_type)) return tx.transaction_type;
    const source = String(tx.source_type || '').toLowerCase();
    if (source.includes('pembelian') && delta > 0) return 'purchase_in';
    if (source.includes('monitoring') && delta > 0) return 'production_in';
    if (source.includes('monitoring') && delta < 0) return 'production_out';
    if (source.includes('pengiriman') && delta < 0) return 'shipping_out';
    return delta > 0 ? 'adjustment_in' : 'adjustment_out';
}

async function fetchTable(name, orderBy) {
    let query = supabase.from(name).select('*');
    if (orderBy) query = query.order(orderBy, { ascending: true });
    const { data, error } = await query;
    if (error) throw new Error(`Gagal memuat ${name}: ${error.message}`);
    return data || [];
}

// ====== BACA DATA ======
export async function loadAll() {
    const [suppliers, items, transactions, purchases, purchaseItems, recipeRows, recipeItems, plans, batches, usages, shipments, shipmentItems] =
        await Promise.all([
            fetchTable('suppliers'), fetchTable('inventory_items'), fetchTable('inventory_transactions', 'transaction_date'),
            fetchTable('purchases'), fetchTable('purchase_items'), fetchTable('production_recipes'), fetchTable('recipe_items'),
            fetchTable('production_plans'), fetchTable('production_batches'), fetchTable('batch_material_usage'),
            fetchTable('shipments'), fetchTable('shipment_items'),
        ]);

    const itemById = new Map(items.map((item) => [item.id, item]));
    const supplierById = new Map(suppliers.map((supplier) => [supplier.id, supplier]));
    const itemName = (id) => itemById.get(id)?.name || '';

    const supplier = suppliers.map((s) => ({
        id: s.id, kode: s.code || '', nama: s.name, kontak: s.phone || s.contact_person || '',
        alamat: s.address || '', harga: num(s.price_per_kg), status: label(s.status),
    }));

    const persediaan = items.map((item) => ({
        id: item.id, item: item.name, kategori: category(item.item_type), stok: num(item.current_stock),
        satuan: item.unit, minimum: num(item.minimum_stock), expired: item.expiry_date || '-',
        status: stockStatus(num(item.current_stock), num(item.minimum_stock)),
    }));

    const recipes = recipeRows.map((recipe) => ({
        id: recipe.id,
        produk: itemName(recipe.product_id),
        bahan: recipeItems.filter((entry) => entry.recipe_id === recipe.id).map((entry) => ({
            item: itemName(entry.item_id), jumlahPerUnit: num(entry.quantity_per_unit),
            satuan: itemById.get(entry.item_id)?.unit || '', autoFromOutput: Boolean(entry.auto_from_output),
        })),
    }));

    const pembelian = purchases.map((purchase) => {
        const line = purchaseItems.find((entry) => entry.purchase_id === purchase.id);
        return {
            id: purchase.id, nomor: purchase.po_number || '-', supplier: supplierById.get(purchase.supplier_id)?.name || '',
            item: itemName(line?.item_id), tanggal: purchase.purchase_date || '', jumlah: num(line?.quantity),
            satuan: itemById.get(line?.item_id)?.unit || '', hargaPerUnit: num(line?.unit_price),
            total: num(line?.subtotal ?? purchase.total_amount), status: label(purchase.status),
        };
    });

    const rencana = plans.map((plan) => {
        const produk = itemName(plan.product_id);
        const soy = recipes.find((recipe) => recipe.produk === produk)?.bahan.find((m) => m.item.toLowerCase().includes('kedelai'));
        return {
            id: plan.id, nomor: plan.plan_number || '-', produk, target: num(plan.planned_quantity),
            kebutuhan: num(plan.planned_quantity) * num(soy?.jumlahPerUnit), jadwal: plan.production_date || '', status: label(plan.status),
        };
    });

    const monitoring = batches.map((batch) => {
        const status = label(batch.status);
        const tahap = batch.stage || (status === 'Selesai' ? 'Selesai' : status === 'Terjadwal' ? productionStages[0] : productionStages[1]);
        const index = Math.max(0, productionStages.indexOf(tahap));
        const bahanTerpakai = usages.filter((usage) => usage.batch_id === batch.id).map((usage) => ({
            item: itemName(usage.item_id), jumlah: num(usage.actual_quantity), satuan: itemById.get(usage.item_id)?.unit || '',
        }));
        return {
            id: batch.id, nomor: batch.batch_code || '-', rencanaId: batch.plan_id || '', produk: itemName(batch.product_id),
            jumlah: num(batch.good_quantity ?? batch.planned_quantity), hasilGagal: num(batch.failed_quantity),
            bahanTerpakai, kedelaiTerpakai: bahanTerpakai.filter((m) => m.item.toLowerCase().includes('kedelai')).reduce((sum, m) => sum + m.jumlah, 0),
            tanggal: (batch.completed_at || batch.started_at || '').slice(0, 10), tahap,
            progress: status === 'Selesai' ? 100 : Math.round(index / (productionStages.length - 1) * 100), status,
            batchApplied: batch.stock_applied ?? status === 'Selesai',
        };
    });

    const pengiriman = shipments.map((shipment) => {
        const line = shipmentItems.find((entry) => entry.shipment_id === shipment.id);
        const batch = monitoring.find((entry) => entry.id === shipment.batch_id);
        const status = label(shipment.status);
        return {
            id: shipment.id, nomor: shipment.shipment_number || '-', batchId: shipment.batch_id || '', batchNomor: batch?.nomor || '',
            batchTanggal: batch?.tanggal || '', pelanggan: shipment.recipient || '', tujuan: shipment.destination || '',
            produk: itemName(line?.item_id), jumlah: num(line?.quantity), driver: shipment.driver || '', kendaraan: shipment.vehicle || '', status,
            stockDeducted: shipment.stock_deducted ?? ['Dalam Perjalanan', 'Terkirim', 'Selesai', 'Diterima'].includes(status),
        };
    });

    // Buku stok: saldo awal = stok sekarang dikurangi seluruh mutasi tercatat
    const deltaSum = new Map();
    const ledger = transactions.map((tx, index) => {
        const delta = num(tx.quantity_in) - num(tx.quantity_out);
        deltaSum.set(tx.item_id, (deltaSum.get(tx.item_id) || 0) + delta);
        const item = itemById.get(tx.item_id);
        const occurredAt = tx.transaction_date || new Date().toISOString();
        return {
            id: tx.id, number: `TRX-${localDateKey(occurredAt).replaceAll('-', '')}-${String(index + 1).padStart(3, '0')}`,
            itemId: String(tx.item_id), item: item?.name || '', kategori: category(item?.item_type), satuan: item?.unit || '',
            date: localDateKey(occurredAt), occurredAt, delta, quantity: Math.abs(delta),
            inflow: Math.max(0, delta), outflow: Math.max(0, -delta), type: ledgerType(tx, delta),
            source: tx.source_type || 'persediaan', reference: tx.notes || '', note: tx.notes || '',
        };
    });
    const stockOpeningBalances = Object.fromEntries(items.map((item) => [String(item.id), num(item.current_stock) - (deltaSum.get(item.id) || 0)]));
    const running = { ...stockOpeningBalances };
    for (const tx of ledger) { running[tx.itemId] += tx.delta; tx.balanceAfter = running[tx.itemId]; }

    return {
        supplier, pembelian, rencana, monitoring, persediaan, recipes, pengiriman, activities: [],
        stockBaselineAt: ledger[0]?.occurredAt || new Date().toISOString(), stockOpeningBalances, stockTransactions: ledger,
    };
}

// ====== TAHAP 2: SIMPAN KE SUPABASE ======
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_DELETE_PER_COMMIT = 3; // pengaman: cegah hapus massal

const dateOrNull = (v) => (/^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : null);
const tsOrNull = (v) => (dateOrNull(v) ? `${dateOrNull(v)}T00:00:00Z` : null);
const need = (value, what) => { if (!value) throw new Error(`${what} tidak ditemukan di database`); return value; };

async function run(query) {
    const { error } = await query;
    if (error) throw new Error(error.message);
}
const insertRows = async (table, rows) => { if (rows.length) await run(supabase.from(table).insert(rows)); };
const deleteWhere = async (table, column, ids) => { if (ids.length) await run(supabase.from(table).delete().in(column, ids)); };

function diffRows(prev = [], next = []) {
    const before = new Map(prev.map((row) => [row.id, row]));
    const after = new Map(next.map((row) => [row.id, row]));
    const added = [], changed = [], removed = [];
    for (const [id, row] of after) {
        const old = before.get(id);
        if (!old) added.push({ row });
        else if (JSON.stringify(old) !== JSON.stringify(row)) changed.push({ row, old });
    }
    for (const [id, row] of before) if (!after.has(id)) removed.push(row);
    return { added, changed, removed };
}

function makeSpecs(next) {
    const item = (name) => need(next.persediaan.find((i) => i.item === name)?.id, `Barang "${name}"`);
    const supplierId = (name) => need(next.supplier.find((s) => s.nama === name)?.id, `Supplier "${name}"`);
    const recipeId = (product) => next.recipes.find((r) => r.produk === product)?.id;
    const recipeUuid = (product) => (UUID.test(String(recipeId(product))) ? recipeId(product) : null);

    return {
        supplier: {
            table: 'suppliers',
            row: (r) => ({ id: r.id, code: r.kode, name: r.nama, phone: r.kontak, address: r.alamat, price_per_kg: Number(r.harga || 0), status: r.status }),
        },
        persediaan: {
            table: 'inventory_items',
            row: (r, old) => ({
                id: r.id, name: r.item, unit: r.satuan, current_stock: Number(r.stok || 0), minimum_stock: Number(r.minimum || 0),
                expiry_date: dateOrNull(r.expired),
                ...(!old || old.kategori !== r.kategori ? { item_type: REV_CATEGORY[r.kategori] } : {}),
            }),
        },
        rencana: {
            table: 'production_plans',
            row: (r) => ({ id: r.id, plan_number: r.nomor, product_id: item(r.produk), planned_quantity: Number(r.target || 0), production_date: dateOrNull(r.jadwal), status: r.status, recipe_id: recipeUuid(r.produk) }),
        },
        monitoring: {
            table: 'production_batches',
            row: (r, old) => ({
                id: r.id, plan_id: UUID.test(String(r.rencanaId)) ? r.rencanaId : null, batch_code: r.nomor, product_id: item(r.produk),
                ...(!old ? { planned_quantity: Number(r.jumlah || 0) } : {}),
                good_quantity: Number(r.jumlah || 0), failed_quantity: Number(r.hasilGagal || 0), status: r.status, stage: r.tahap,
                stock_applied: Boolean(r.batchApplied), started_at: tsOrNull(r.tanggal), completed_at: r.status === 'Selesai' ? tsOrNull(r.tanggal) : null,
            }),
            child: {
                table: 'batch_material_usage', fk: 'batch_id', rows: (r) => (r.bahanTerpakai || []).map((m) => ({
                    id: crypto.randomUUID(), batch_id: r.id, item_id: item(m.item), planned_quantity: Number(m.jumlah || 0), actual_quantity: Number(m.jumlah || 0),
                }))
            },
        },
        pembelian: {
            table: 'purchases',
            row: (r) => ({ id: r.id, po_number: r.nomor, supplier_id: supplierId(r.supplier), purchase_date: dateOrNull(r.tanggal), status: r.status, total_amount: Number(r.total || 0) }),
            child: {
                table: 'purchase_items', fk: 'purchase_id', rows: (r) => [{
                    id: crypto.randomUUID(), purchase_id: r.id, item_id: item(r.item), quantity: Number(r.jumlah || 0),
                    unit_price: Number(r.hargaPerUnit || 0), subtotal: Number(r.jumlah || 0) * Number(r.hargaPerUnit || 0),
                }]
            },
        },
        pengiriman: {
            table: 'shipments',
            row: (r, old) => ({
                id: r.id, batch_id: UUID.test(String(r.batchId)) ? r.batchId : null, shipment_number: r.nomor, destination: r.tujuan, recipient: r.pelanggan,
                status: r.status, driver: r.driver, vehicle: r.kendaraan, stock_deducted: Boolean(r.stockDeducted),
                ...(!old ? { shipment_date: localDateKey() } : {}),
            }),
            child: {
                table: 'shipment_items', fk: 'shipment_id', rows: (r) => [{
                    id: crypto.randomUUID(), shipment_id: r.id, item_id: item(r.produk), quantity: Number(r.jumlah || 0),
                }]
            },
        },
    };
}

// Urutan penting karena foreign key
const SAVE_ORDER = ['supplier', 'persediaan', 'rencana', 'monitoring', 'pembelian', 'pengiriman'];
const DELETE_ORDER = ['pengiriman', 'monitoring', 'rencana', 'pembelian', 'persediaan', 'supplier'];

export async function saveChanges(prev, next, newTransactions = []) {
    const specs = makeSpecs(next);
    const diffs = Object.fromEntries(SAVE_ORDER.map((key) => [key, diffRows(prev[key], next[key])]));

    const totalRemoved = SAVE_ORDER.reduce((sum, key) => sum + diffs[key].removed.length, 0);
    if (totalRemoved > MAX_DELETE_PER_COMMIT) throw new Error('Penghapusan massal diblokir demi keamanan data.');
    for (const key of SAVE_ORDER) for (const { row } of diffs[key].added) {
        if (!UUID.test(String(row.id))) throw new Error(`ID data baru (${key}) bukan UUID.`);
    }

    // 1. Hapus (anak dulu, lalu induk)
    for (const key of DELETE_ORDER) {
        const { removed } = diffs[key];
        if (!removed.length) continue;
        const ids = removed.map((row) => row.id);
        if (specs[key].child) await deleteWhere(specs[key].child.table, specs[key].child.fk, ids);
        await deleteWhere(specs[key].table, 'id', ids);
    }

    // 2. Tambah dan ubah (induk dulu, lalu anak)
    for (const key of SAVE_ORDER) {
        const spec = specs[key];
        const { added, changed } = diffs[key];
        await insertRows(spec.table, added.map(({ row }) => spec.row(row, null)));
        for (const { row, old } of changed) {
            await run(supabase.from(spec.table).update(spec.row(row, old)).eq('id', row.id));
        }
        if (spec.child) {
            const touched = [...added, ...changed].map(({ row }) => row);
            if (touched.length) {
                await deleteWhere(spec.child.table, spec.child.fk, touched.map((row) => row.id));
                await insertRows(spec.child.table, touched.flatMap((row) => spec.child.rows(row)));
            }
        }
    }

    // 3. Riwayat mutasi stok
    await insertRows('inventory_transactions', newTransactions.map((tx) => ({
        item_id: tx.itemId, transaction_type: tx.type, quantity_in: tx.inflow, quantity_out: tx.outflow,
        source_type: tx.source, notes: tx.note, transaction_date: tx.occurredAt,
    })));
}