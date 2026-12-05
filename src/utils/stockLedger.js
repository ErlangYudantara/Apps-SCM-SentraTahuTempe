const pad = (value) => String(value).padStart(2, '0');

export function localDateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dateAtNoon(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

function shiftDate(dateKey, offset) {
  const date = dateAtNoon(dateKey);
  date.setDate(date.getDate() + offset);
  return localDateKey(date);
}

export function ensureStockTracking(data, now = new Date()) {
  if (data.stockBaselineAt && data.stockOpeningBalances) {
    return data.stockTransactions ? data : { ...data, stockTransactions: [] };
  }
  return {
    ...data,
    stockBaselineAt: now.toISOString(),
    stockOpeningBalances: Object.fromEntries(data.persediaan.map((item) => [String(item.id), item.stok])),
    stockTransactions: data.stockTransactions || [],
  };
}

function classifyStockChange(source, item, delta) {
  if (source === 'pembelian' && delta > 0) return 'purchase_in';
  if (source === 'monitoring' && item.kategori === 'Produk jadi' && delta > 0) return 'production_in';
  if (source === 'monitoring' && item.kategori !== 'Produk jadi' && delta < 0) return 'production_out';
  if (source === 'pengiriman' && delta < 0) return 'shipping_out';
  return delta > 0 ? 'adjustment_in' : 'adjustment_out';
}

export function recordStockChanges(previous, next, source, reference, operationId = `${Date.now()}-${Math.random()}`, now = new Date()) {
  const before = new Map(previous.persediaan.map((item) => [String(item.id), item]));
  const after = new Map(next.persediaan.map((item) => [String(item.id), item]));
  const changed = [];
  const ids = new Set([...before.keys(), ...after.keys()]);

  for (const id of ids) {
    const oldItem = before.get(id);
    const newItem = after.get(id);
    const delta = (newItem?.stok || 0) - (oldItem?.stok || 0);
    if (delta === 0) continue;
    const item = newItem || oldItem;
    changed.push({
      id: `${operationId}-${id}`,
      number: `TRX-${localDateKey(now).replaceAll('-', '')}-${String(changed.length + 1).padStart(3, '0')}`,
      itemId: id,
      item: item.item,
      kategori: item.kategori,
      satuan: item.satuan || '',
      date: localDateKey(now),
      occurredAt: now.toISOString(),
      delta,
      quantity: Math.abs(delta),
      inflow: Math.max(0, delta),
      outflow: Math.max(0, -delta),
      balanceAfter: Number(newItem?.stok || 0),
      type: classifyStockChange(source, item, delta),
      source,
      reference,
      note: reference,
    });
  }

  return changed;
}

export function getPeriodRange(preset, now = new Date(), customStart = '', customEnd = '') {
  const today = localDateKey(now);
  if (preset === 'today') return { start: today, end: today };
  if (preset === '7d') return { start: shiftDate(today, -6), end: today };
  if (preset === '30d') return { start: shiftDate(today, -29), end: today };
  if (preset === 'month') return { start: `${today.slice(0, 7)}-01`, end: today };
  if (preset === 'year') return { start: `${today.slice(0, 4)}-01-01`, end: today };
  return { start: customStart || shiftDate(today, -6), end: customEnd || today };
}

function sumDeltas(transactions) {
  return transactions.reduce((sum, transaction) => sum + transaction.delta, 0);
}

function bucketEnd(start, grouping) {
  const date = dateAtNoon(start);
  if (grouping === 'weekly') {
    const daysUntilSunday = (7 - date.getDay()) % 7;
    date.setDate(date.getDate() + daysUntilSunday);
  } else if (grouping === 'monthly') {
    date.setMonth(date.getMonth() + 1, 0);
  }
  return localDateKey(date);
}

function totalsFor(transactions) {
  const totals = { purchaseIn: 0, productionIn: 0, adjustmentIn: 0, productionOut: 0, shippingOut: 0, adjustmentOut: 0 };
  for (const transaction of transactions) {
    const key = {
      purchase_in: 'purchaseIn',
      production_in: 'productionIn',
      adjustment_in: 'adjustmentIn',
      production_out: 'productionOut',
      shipping_out: 'shippingOut',
      adjustment_out: 'adjustmentOut',
    }[transaction.type];
    if (key) totals[key] += transaction.quantity;
  }
  return totals;
}

export function buildStockReport(data, itemId, start, end, grouping = 'daily') {
  const baselineDate = data.stockBaselineAt ? localDateKey(data.stockBaselineAt) : localDateKey();
  const item = data.persediaan.find((entry) => String(entry.id) === String(itemId));
  const openingBalances = data.stockOpeningBalances || {};
  const baselineStock = Object.hasOwn(openingBalances, String(itemId))
    ? Number(openingBalances[String(itemId)])
    : data.stockBaselineAt ? 0 : Number(item?.stok || 0);
  const transactions = (data.stockTransactions || [])
    .filter((transaction) => String(transaction.itemId) === String(itemId))
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  const effectiveStart = start < baselineDate ? baselineDate : start;
  const unavailable = end < baselineDate || effectiveStart > end;

  if (unavailable) {
    return { item, baselineDate, effectiveStart, unavailable: true, opening: null, closing: null, current: item?.stok || 0, inflow: 0, outflow: 0, net: 0, buckets: [], transactions: [] };
  }

  const opening = baselineStock + sumDeltas(transactions.filter((transaction) => transaction.date < effectiveStart));
  const periodTransactions = transactions.filter((transaction) => transaction.date >= effectiveStart && transaction.date <= end);
  const buckets = [];
  let cursor = effectiveStart;
  while (cursor <= end) {
    const finalDate = bucketEnd(cursor, grouping);
    const bucketStop = finalDate < end ? finalDate : end;
    const bucketTransactions = periodTransactions.filter((transaction) => transaction.date >= cursor && transaction.date <= bucketStop);
    const bucketOpening = baselineStock + sumDeltas(transactions.filter((transaction) => transaction.date < cursor));
    const bucketTotals = totalsFor(bucketTransactions);
    const inflow = bucketTransactions.reduce((sum, transaction) => sum + Math.max(0, transaction.delta), 0);
    const outflow = bucketTransactions.reduce((sum, transaction) => sum + Math.max(0, -transaction.delta), 0);
    buckets.push({ start: cursor, end: bucketStop, opening: bucketOpening, closing: bucketOpening + sumDeltas(bucketTransactions), inflow, outflow, ...bucketTotals });
    cursor = shiftDate(bucketStop, 1);
  }

  const inflow = periodTransactions.reduce((sum, transaction) => sum + Math.max(0, transaction.delta), 0);
  const outflow = periodTransactions.reduce((sum, transaction) => sum + Math.max(0, -transaction.delta), 0);
  return {
    item,
    baselineDate,
    effectiveStart,
    unavailable: false,
    opening,
    closing: opening + sumDeltas(periodTransactions),
    current: item?.stok ?? opening + sumDeltas(transactions),
    inflow,
    outflow,
    net: inflow - outflow,
    buckets,
    transactions: periodTransactions.slice().reverse(),
  };
}

export function formatBucketPeriod(start, end, grouping, locale = 'id-ID') {
  const date = dateAtNoon(start);
  if (grouping === 'daily') return new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short' }).format(date);
  if (grouping === 'weekly') return `${new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short' }).format(date)} – ${new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short' }).format(dateAtNoon(end))}`;
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(date);
}

export const stockTransactionLabels = {
  purchase_in: 'Masuk dari pembelian',
  production_in: 'Masuk dari hasil produksi',
  production_out: 'Keluar untuk produksi',
  shipping_out: 'Keluar karena pengiriman',
  adjustment_in: 'Penyesuaian stok masuk',
  adjustment_out: 'Penyesuaian stok keluar',
};
