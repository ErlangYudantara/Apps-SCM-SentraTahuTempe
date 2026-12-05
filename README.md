# SENTRA SCM

Aplikasi manajemen rantai pasok (*supply chain management*) untuk pabrik tempe. Mengelola supplier kedelai, pembelian bahan, rencana dan monitoring produksi, persediaan, hingga pengiriman dalam satu platform.

## Fitur

- **Landing page dan login admin** dengan autentikasi Supabase Auth
- **Dashboard**: ringkasan stok, produksi, pengiriman aktif, dan pembelian
- **Supplier Kedelai**: data pemasok, harga per kg, dan riwayat pembelian
- **Pembelian Kedelai**: pencatatan PO, penerimaan barang otomatis menambah stok
- **Rencana Produksi**: target produksi dengan pengecekan kecukupan bahan berdasarkan resep
- **Monitoring Produksi**: tahapan dan progres batch, pemakaian bahan aktual, hasil baik dan gagal
- **Persediaan**: bahan baku, bahan pendukung, produk jadi, stok masuk dan keluar, serta laporan mutasi per periode
- **Pengiriman**: pengiriman dari batch produksi yang sudah selesai, lengkap dengan driver dan kendaraan
- **Buku stok (stock ledger)**: setiap perubahan stok tercatat sebagai riwayat transaksi

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Ikon | lucide-react |
| Database dan autentikasi | Supabase (PostgreSQL, Row Level Security, Auth) |

## Struktur Project

```
src/
├── components/         # Komponen UI, layout, dan fitur (inventory, settings)
├── context/            # AppProvider (profil pengguna dan notifikasi)
├── data/mockData.js    # Definisi modul, kolom, form, dan tahapan produksi
├── hooks/              # Hook kustom seperti useNotifications
├── lib/supabase.js     # Inisialisasi klien Supabase
├── pages/              # Landing, Login, Dashboard, ModulePage, InventoryDetail, Settings
├── services/
│   └── supabaseData.js # Membaca dan menyimpan data ke Supabase
├── utils/              # Logika persediaan, buku stok, dan format angka/tanggal
├── App.jsx             # Routing, sesi login, dan state data
└── main.jsx
```

## Cara Kerja

```
Supabase (12 tabel) → services/supabaseData.js → App.jsx (state) → halaman
```

1. **Membaca data.** Saat pengguna berhasil login, fungsi `loadAll()` mengambil data dari 12 tabel Supabase. Hasilnya diubah ke bentuk yang dipahami aplikasi, misalnya nama kolom bahasa Inggris dipetakan ke istilah bahasa Indonesia, dan tabel induk-anak (pembelian dengan item pembelian, batch dengan pemakaian bahan) digabung.
2. **Menyimpan data.** Semua halaman menulis lewat fungsi `commit` di `App.jsx`. Fungsi ini memperbarui tampilan lebih dulu, lalu `saveChanges()` membandingkan kondisi lama dan baru untuk menentukan data mana yang ditambah, diubah, atau dihapus, kemudian menuliskannya ke tabel yang tepat.
3. **Buku stok.** Setiap perubahan stok (pembelian diterima, produksi selesai, pengiriman, penyesuaian manual) dicatat otomatis ke tabel riwayat transaksi stok.
4. **Penanganan gagal simpan.** Jika penyimpanan gagal, pengguna mendapat notifikasi dan data dimuat ulang dari database supaya tampilan selalu sesuai isi database.
5. **Pengaman penghapusan.** Penghapusan lebih dari 3 data dalam satu aksi diblokir untuk mencegah hilangnya data secara massal.

## Prasyarat

- Node.js 18 atau lebih baru
- Akun [Supabase](https://supabase.com) dengan satu project

## Instalasi

```bash
git clone https://github.com/ErlangYudantara/Apps-SCM-SentraTahuTempe.git
cd Apps-SCM-SentraTahuTempe
npm install
```

### Konfigurasi koneksi

Koneksi ke Supabase memerlukan dua nilai, yaitu URL project dan anon (publishable) key. Keduanya diambil dari menu *Project Settings* → *API Keys* di dashboard Supabase, lalu dimasukkan lewat environment variable yang berawalan `VITE_`. File konfigurasi ini tidak disertakan di repository dan tidak boleh di-commit.

Hal yang perlu diperhatikan:

- Gunakan key bertipe **anon / publishable** saja.
- **Jangan** memakai key `service_role` atau `secret` di frontend, karena key itu punya akses penuh ke database.
- Setelah mengubah konfigurasi, jalankan ulang server pengembangan karena Vite hanya membacanya saat start.

## Setup Database Supabase

### 1. Tabel

Aplikasi memakai 12 tabel:

| Kelompok | Tabel |
|---|---|
| Supplier dan pembelian | `suppliers`, `purchases`, `purchase_items` |
| Persediaan | `inventory_items`, `inventory_transactions` |
| Resep | `production_recipes`, `recipe_items` |
| Produksi | `production_plans`, `production_batches`, `batch_material_usage` |
| Pengiriman | `shipments`, `shipment_items` |

Jenis barang di `inventory_items` memakai tiga nilai: `bahan_baku`, `kemasan`, dan `produk_jadi`.

### 2. Kolom tambahan

Selain kolom bawaan, aplikasi membutuhkan beberapa kolom tambahan:

| Tabel | Kolom tambahan | Fungsi |
|---|---|---|
| `suppliers` | kode supplier, harga per kg | Identitas dan harga kedelai |
| `inventory_items` | tanggal kedaluwarsa | Peringatan barang kedaluwarsa |
| `recipe_items` | penanda jumlah otomatis dari output | Bahan seperti kemasan yang mengikuti jumlah produk jadi |
| `purchases` | nomor PO | Nomor pesanan pembelian |
| `production_plans` | nomor rencana | Nomor rencana produksi |
| `production_batches` | tahapan produksi, penanda stok sudah diterapkan | Progres batch dan pencegahan stok terhitung ganda |
| `shipments` | nomor pengiriman, driver, kendaraan, penanda stok sudah dikurangi | Data pengiriman |

Kolom `id` di tabel riwayat transaksi stok juga perlu diberi nilai bawaan UUID otomatis.

### 3. Keamanan: RLS dan autentikasi

Seluruh tabel memakai **Row Level Security** dan hanya bisa diakses oleh pengguna yang sudah login (`authenticated`).

- Aktifkan RLS di semua 12 tabel.
- Hapus policy akses untuk pengguna anonim (`anon`), baik baca maupun tulis.
- Buat satu policy yang mengizinkan semua operasi (baca, tambah, ubah, hapus) hanya untuk `authenticated`.
- Cabut hak tabel dari `anon`, dan berikan hak select, insert, update, dan delete ke `authenticated`.

Karena anon key terlihat di sisi frontend, pengamanan data bergantung sepenuhnya pada langkah ini. Tanpanya, siapa pun yang mengetahui key dapat membaca atau mengubah data.

### 4. Akun admin

1. Buka *Authentication* → *Users* → *Add user* → *Create new user*.
2. Isi email dan kata sandi, lalu centang **Auto Confirm User** agar akun bisa langsung dipakai.
3. Matikan opsi **Allow new users to sign up** di pengaturan *Sign In / Providers*. Jika dibiarkan aktif, orang asing bisa mendaftar sendiri dan ikut mendapat akses penuh karena policy mengizinkan semua pengguna yang sudah login.

## Menjalankan

```bash
npm run dev       # mode pengembangan, http://localhost:5173
npm run build     # build produksi ke folder dist/
npm run preview   # pratinjau hasil build
```

## Deploy

Aplikasi dapat di-hosting di Vercel, Netlify, atau layanan static hosting lain:

1. Hubungkan repository ke layanan hosting.
2. Atur build command `npm run build` dan output directory `dist`.
3. Masukkan konfigurasi koneksi Supabase lewat pengaturan *Environment Variables* di platform hosting, bukan lewat commit.
4. Tambahkan aturan SPA fallback agar semua alamat diarahkan ke `index.html`.
5. Daftarkan alamat situs di *Authentication* → *URL Configuration* pada Supabase.

## Catatan Keamanan

- Jangan pernah commit file konfigurasi yang berisi key. Jika key pernah terpublikasi, segera ganti lewat *Project Settings* → *API Keys*.
- Semua akun yang dibuat saat ini punya akses penuh. Belum ada pembedaan peran seperti admin dan staf.
- Pastikan pendaftaran publik tetap dimatikan.

## Pemecahan Masalah

| Gejala | Penyebab dan solusi |
|---|---|
| Pesan `permission denied for table` | Belum login, atau hak tabel dan policy untuk `authenticated` belum dibuat. Periksa bagian keamanan, lalu login ulang |
| Data tampil kosong tanpa error | RLS aktif tetapi policy belum dibuat |
| Error `supabaseUrl is required` | Konfigurasi koneksi belum terbaca. Pastikan nama variabel berawalan `VITE_` dan server dijalankan ulang |
| Login gagal padahal data benar | Akun belum dikonfirmasi. Buat ulang akun dengan Auto Confirm User dicentang |
| Notifikasi "Gagal menyimpan ke database" | Baca isi pesannya. Biasanya ada kolom tambahan yang belum dibuat, atau aturan pada kolom menolak nilai tertentu |
| Kode supplier, nomor PO, atau driver tampil `-` | Kolom baru masih kosong untuk data lama. Isi lewat Table Editor Supabase |

## Keterbatasan Saat Ini

- Perubahan resep dari halaman Pengaturan belum tersimpan ke database (hanya dibaca).
- Riwayat aktivitas di Dashboard dan profil di Pengaturan belum tersimpan ke database.
- Penyimpanan ke beberapa tabel dilakukan berurutan dan belum atomik.

## Rencana Pengembangan

- Penyimpanan resep ke database
- Peran pengguna (admin dan staf) dengan policy per peran
- Reset kata sandi lewat email
- Penyimpanan transaksi secara atomik
- Laporan dan ekspor data

## Lisensi

Proyek internal Pabrik Sentra Produksi Tempe. Hak cipta dilindungi.