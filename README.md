# Homemade Opal — Bolu & Bolen (Pre-Order System)

Website katalog + sistem manajemen Pre-Order untuk toko kue **Homemade Opal Bolu & Bolen**.
Arsitektur terpisah: **React (frontend)** + **Express.js (backend)** + **PostgreSQL**.

## Struktur

```
Opal-homemade/
├── backend/      # Express API + PostgreSQL (pg) + JWT
├── frontend/     # React + Vite (menyusul)
├── logo/         # Aset logo toko
└── docs/         # Dokumentasi API
```

## Prasyarat
- Node.js 20+ (diciptakan dengan Node 24)
- PostgreSQL 14+ (diuji dengan PostgreSQL 18)
- Database `opal_bakery`

## Menjalankan Backend

```powershell
cd backend
npm install

# sesuaikan backend/.env (DATABASE_URL, JWT_SECRET)
npm run db:schema   # buat 18 tabel + enum + index
npm run db:seed     # seed admin, produk, jadwal, rekening, pengaturan
npm run db:reset    # (opsional) reset schema + seed
npm run dev         # jalankan API di http://localhost:3000
```

Akun admin awal (dari seed):
- Email: `owner@opal.local`
- Password: `Admin123!`

## Endpoint
Lihat [docs/api-documentation.md](docs/api-documentation.md).

## Aturan bisnis utama
- Pre-Order minimal **H-3** (Asia/Jakarta), divalidasi di server.
- Pembayaran **DP + pelunasan** via transfer manual, diverifikasi admin.
- **Pickup** atau **Delivery**.
- Kapasitas jadwal per **jumlah pesanan**, dikunci dengan transaksi DB.
- Pelacakan tanpa akun: **kode pesanan + nomor WhatsApp**.
- Produksi dimulai setelah DP disetujui; penyerahan setelah lunas.

## Identitas visual
Ungu tua, ungu royal, putih, hitam, aksen emas. Tanpa pink, tanpa emoji.

## Menjalankan Frontend

```powershell
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # build produksi ke folder dist/
```

`frontend/.env` berisi `VITE_API_URL=http://localhost:3000/api/v1`.

## Halaman
- Publik: Beranda, Katalog, Detail Produk, Keranjang, Checkout, Pembayaran (upload bukti), Lacak Pesanan.
- Admin: Login, Dashboard (grafik Recharts), Pesanan, Verifikasi Pembayaran, Produk & Kategori, Jadwal, Produksi, Pickup & Delivery, Pelanggan, Laporan (penjualan + keuangan + pengeluaran), Pengaturan.

## Status pengerjaan
- [x] Tahap 1–9: Fondasi backend (DB, auth, katalog, pre-order, pembayaran, order, dashboard/laporan).
- [x] Frontend React: halaman pelanggan + dashboard admin (build sukses).
- [ ] Integrasi & deployment.

## Catatan keamanan
- Ganti `JWT_SECRET` di produksi.
- `npm audit` = 0 kerentanan (express 4.22.x, multer 2.x).
- Bukti transfer divalidasi JPG/PNG/WebP maks 5MB.