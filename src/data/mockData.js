export const initialData = {
  supplier: [
    { id: 1, kode: 'SUP-001', nama: 'Koperasi Pangan Tanjung', kontak: '0812-3456-7890', alamat: 'Jagakarsa, Jakarta Selatan', harga: 12800, status: 'Aktif' },
    { id: 2, kode: 'SUP-002', nama: 'Mitra Kedelai Nusantara', kontak: '0813-2222-1100', alamat: 'Pasar Minggu, Jakarta Selatan', harga: 13100, status: 'Aktif' },
    { id: 3, kode: 'SUP-003', nama: 'Sumber Bahan Pangan', kontak: '0856-7788-9900', alamat: 'Depok, Jawa Barat', harga: 12650, status: 'Nonaktif' },
  ],
  pembelian: [],
  rencana: [],
  monitoring: [],
  persediaan: [
    { id: 1, item: 'Kedelai impor', kategori: 'Bahan baku', stok: 0, satuan: 'kg', minimum: 1000, expired: '-', status: 'Habis' },
    { id: 2, item: 'Ragi tempe', kategori: 'Bahan pendukung', stok: 0, satuan: 'kg', minimum: 25, expired: '-', status: 'Habis' },
    { id: 3, item: 'Tempe Daun 400 g', kategori: 'Produk jadi', stok: 0, satuan: 'pcs', minimum: 150, expired: '-', status: 'Habis' },
    { id: 4, item: 'Tempe Plastik 250 g', kategori: 'Produk jadi', stok: 0, satuan: 'pcs', minimum: 150, expired: '-', status: 'Habis' },
    { id: 5, item: 'Plastik kemasan', kategori: 'Bahan pendukung', stok: 0, satuan: 'pcs', minimum: 500, expired: '-', status: 'Habis' },
  ],
  recipes: [
    { id: 'RESEP-TD400', produk: 'Tempe Daun 400 g', bahan: [{ item: 'Kedelai impor', jumlahPerUnit: 0.4, satuan: 'kg' }, { item: 'Ragi tempe', jumlahPerUnit: 0.002, satuan: 'kg' }] },
    { id: 'RESEP-TP250', produk: 'Tempe Plastik 250 g', bahan: [{ item: 'Kedelai impor', jumlahPerUnit: 0.25, satuan: 'kg' }, { item: 'Ragi tempe', jumlahPerUnit: 0.00125, satuan: 'kg' }, { item: 'Plastik kemasan', jumlahPerUnit: 1, satuan: 'pcs', autoFromOutput: true }] },
  ],
  pengiriman: [],
  activities: [],
};

export const productionStages = [
  'Persiapan bahan', 'Perebusan', 'Perendaman', 'Penggilingan', 'Perebusan lanjutan',
  'Pendinginan', 'Pemberian ragi', 'Fermentasi', 'Pengemasan', 'Selesai',
];

export const modules = {
  supplier: {
    title: 'Supplier Kedelai', description: 'Kelola mitra pemasok dan informasi harga kedelai.', search: 'Cari kode, nama, atau kontak supplier...', button: 'Tambah Supplier', singular: 'Supplier',
    columns: [['kode', 'Kode'], ['nama', 'Nama Supplier'], ['kontak', 'Kontak'], ['alamat', 'Alamat'], ['harga', 'Harga / kg', 'currency'], ['status', 'Status', 'status']],
    fields: [['kode', 'Kode supplier'], ['nama', 'Nama Supplier'], ['kontak', 'Kontak', 'tel'], ['alamat', 'Alamat'], ['harga', 'Harga per kg', 'number'], ['status', 'Status', 'select', ['Aktif', 'Nonaktif']]],
  },
  pembelian: {
    title: 'Pembelian Bahan', description: 'Catat pesanan bahan dan penerimaan barang dari supplier.', search: 'Cari nomor PO, bahan, atau supplier...', button: 'Catat Pembelian', singular: 'Pembelian',
    columns: [['nomor', 'Nomor PO'], ['supplier', 'Supplier'], ['item', 'Bahan'], ['tanggal', 'Tanggal', 'date'], ['jumlah', 'Jumlah', 'number'], ['satuan', 'Satuan'], ['hargaPerUnit', 'Harga / satuan', 'currency'], ['total', 'Total Harga', 'currency'], ['status', 'Status', 'status']],
    fields: [['nomor', 'Nomor PO'], ['supplier', 'Supplier', 'supplier'], ['item', 'Nama bahan', 'inventoryItem'], ['tanggal', 'Tanggal pembelian', 'date'], ['jumlah', 'Jumlah', 'number'], ['satuan', 'Satuan', 'calculatedUnit'], ['hargaPerUnit', 'Harga per satuan (Rp)', 'number'], ['total', 'Total harga (Rp)', 'calculated'], ['status', 'Status pembelian', 'select', ['Menunggu', 'Diterima', 'Dibatalkan']]],
  },
  rencana: {
    title: 'Rencana Produksi', description: 'Atur target dan jadwal produksi berdasarkan ketersediaan bahan.', search: 'Cari nomor rencana atau produk...', button: 'Buat Rencana', singular: 'Rencana',
    columns: [['nomor', 'Nomor'], ['produk', 'Produk'], ['target', 'Target (pcs)', 'number'], ['kebutuhan', 'Kedelai (kg)', 'number'], ['jadwal', 'Jadwal', 'date'], ['status', 'Status', 'status']],
    fields: [['nomor', 'Nomor rencana'], ['produk', 'Produk', 'product'], ['target', 'Target produksi (pcs)', 'number'], ['kebutuhan', 'Kebutuhan kedelai (kg)', 'calculated'], ['jadwal', 'Jadwal produksi', 'date'], ['status', 'Status', 'select', ['Draft', 'Terjadwal', 'Disetujui', 'Tertunda']]],
  },
  monitoring: {
    title: 'Monitoring Produksi', description: 'Pantau tahapan dan progres setiap batch produksi.', search: 'Cari batch atau produk...', button: 'Tambah Batch', singular: 'Batch',
    columns: [['nomor', 'Nomor Batch'], ['produk', 'Produk'], ['jumlah', 'Produk baik (pcs)', 'number'], ['hasilGagal', 'Gagal/rusak', 'number'], ['tahap', 'Tahapan'], ['progress', 'Progress', 'progress'], ['status', 'Status', 'status']],
    fields: [['nomor', 'Nomor batch'], ['rencanaId', 'Rencana produksi', 'plan'], ['produk', 'Produk', 'product'], ['jumlah', 'Produk baik (pcs)', 'number'], ['hasilGagal', 'Produk gagal/rusak (pcs)', 'number'], ['bahanTerpakai', 'Pemakaian bahan aktual', 'materials'], ['tahap', 'Tahapan produksi', 'stage'], ['status', 'Status produksi', 'select', ['Terjadwal', 'Berjalan', 'Tertunda', 'Dibatalkan', 'Selesai']]],
  },
  persediaan: {
    title: 'Persediaan', description: 'Kelola bahan baku, bahan pendukung, dan produk jadi.', search: 'Cari nama barang...', button: 'Tambah Barang', singular: 'Barang',
    columns: [['item', 'Nama Barang'], ['kategori', 'Kategori'], ['stok', 'Stok tersedia', 'stock'], ['satuan', 'Satuan', 'unit'], ['minimum', 'Stok Minimum', 'stock'], ['status', 'Status', 'status']],
    fields: [['item', 'Nama barang'], ['kategori', 'Kategori', 'select', ['Bahan baku', 'Bahan pendukung', 'Produk jadi']], ['stok', 'Jumlah stok', 'number'], ['satuan', 'Satuan', 'unit'], ['minimum', 'Stok minimum', 'number'], ['expired', 'Tanggal kedaluwarsa', 'date']],
  },
  pengiriman: {
    title: 'Pengiriman', description: 'Pantau pesanan restoran, katering, pedagang sayur, dan pengantaran.', search: 'Cari nomor atau tujuan...', button: 'Buat Pengiriman', singular: 'Pengiriman',
    columns: [['nomor', 'Nomor'], ['batchNomor', 'Batch produksi', 'batchRef'], ['pelanggan', 'Pelanggan'], ['tujuan', 'Alamat pengiriman'], ['produk', 'Produk'], ['jumlah', 'Jumlah (pcs)', 'number'], ['driver', 'Driver'], ['kendaraan', 'Kendaraan'], ['status', 'Status', 'status']],
    fields: [['nomor', 'Nomor pengiriman'], ['batchId', 'Batch produksi selesai', 'batch'], ['batchNomor', 'Batch dan tanggal produksi', 'calculatedText'], ['pelanggan', 'Nama pelanggan'], ['tujuan', 'Alamat pengiriman'], ['produk', 'Produk', 'batchProduct'], ['jumlah', 'Jumlah yang dikirim (pcs)', 'number'], ['driver', 'Driver', 'courier'], ['kendaraan', 'Kendaraan', 'courierVehicle'], ['status', 'Status pengiriman', 'select', ['Persiapan', 'Dalam Perjalanan', 'Terkirim', 'Selesai', 'Diterima', 'Dibatalkan']]],
  },
};
