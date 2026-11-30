# API Documentation — Homemade Opal

Base URL: `http://localhost:3000/api/v1`
Format: JSON. Respons standar `{ success, message, data }`.
Autentikasi admin: header `Authorization: Bearer <token>`.

## Publik

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/health` | Cek status server |
| GET | `/products` | Daftar produk (filter: `category`, `featured`, `search`) |
| GET | `/products/:idOrSlug` | Detail produk + varian |
| GET | `/categories` | Kategori aktif |
| GET | `/schedules/available` | Slot jadwal yang masih tersedia (otomatis H-3) |
| POST | `/orders` | Checkout (buat pesanan) |
| GET | `/orders/track?order_code=&whatsapp=` | Lacak pesanan |
| GET | `/payments/bank-accounts` | Rekening bank toko |
| POST | `/payments` | Unggah bukti transfer (multipart: `image`) |

### POST /orders (body)
```json
{
  "items": [{ "variant_id": 1, "quantity": 2 }],
  "customer": { "name": "Budi", "whatsapp": "081234567890", "email": null },
  "schedule_id": 1,
  "fulfillment_method": "pickup",
  "customer_note": "Kurangi gula",
  "delivery": { "recipient_name": "", "recipient_phone": "", "address": "", "city": "", "postal_code": "" }
}
```
`delivery` wajib bila `fulfillment_method = delivery`. Harga diambil dari DB, validasi H-3 & kapasitas di server dalam satu transaksi.

### POST /payments (multipart/form-data)
Field: `order_id`, `payment_type` (`dp`|`settlement`), `amount`, `bank_account_id`, `transfer_reference` (opsional), `image` (file JPG/PNG/WebP maks 5MB).

## Admin (butuh Bearer token)

| Method | Endpoint | Role | Keterangan |
| --- | --- | --- | --- |
| POST | `/auth/login` | - | Login admin |
| GET | `/auth/me` | any | Profil admin |
| GET/POST | `/auth/admins` | owner | Kelola admin |
| GET | `/admin/dashboard` | any | Statistik dashboard |
| GET | `/admin/reports/sales?days=7` | owner,admin | Laporan penjualan |
| GET | `/admin/reports/finance?from=&to=` | owner | Laporan keuangan |
| GET | `/admin/orders` | any | Daftar pesanan (filter status/payment/search/tanggal) |
| GET | `/admin/orders/:id` | any | Detail pesanan |
| PATCH | `/admin/orders/:id/status` | any | Ubah status (`status`, `note`) |
| GET | `/admin/production/summary?date=` | owner,admin,production | Ringkasan produksi |
| GET/POST | `/admin/production/batches` | owner,admin,production | Batch produksi |
| GET | `/admin/deliveries` | owner,admin,delivery | Daftar pengiriman |
| PATCH | `/admin/deliveries/:id` | owner,admin,delivery | Update pengiriman |
| GET | `/admin/customers?search=` | owner,admin,cashier | Pelanggan |
| GET/POST | `/admin/expenses` | owner | Pengeluaran |
| GET | `/admin/expense-categories` | owner | Kategori pengeluaran |
| GET | `/admin/settings` | owner | Pengaturan toko |
| PUT | `/admin/settings/:key` | owner | Update pengaturan (`value`) |
| GET/POST/PATCH/DELETE | `/admin/categories...` | owner/admin | CRUD kategori |
| GET/POST/PATCH/DELETE | `/admin/products...` | owner/admin | CRUD produk |
| POST | `/admin/products/:id/variants` | owner/admin | Tambah varian |
| PATCH/DELETE | `/admin/variants/:id` | owner/admin | Ubah/hapus varian |
| GET | `/schedules` | any | Semua jadwal (admin) |
| POST | `/schedules` | owner,admin | Buat jadwal |
| PATCH | `/schedules/:id/active` | owner,admin | Buka/tutup slot |
| GET | `/payments/pending` | owner,admin,cashier | Pembayaran menunggu verifikasi |
| PATCH | `/payments/:id/verify` | owner,admin,cashier | Verifikasi (`status`: approved/rejected, `note`) |

## Status pesanan
`waiting_payment → waiting_verification → confirmed → in_production → ready → shipping → completed`
(dengan `cancelled` / `expired`). Transisi divalidasi di backend.

## Aturan bisnis
- Minimal pre-order H-3 (zona Asia/Jakarta), divalidasi ulang di server.
- DP default 50% (diatur di `store_settings.preorder_rules`), pelunasan wajib sebelum penyerahan.
- Kapasitas dihitung per jumlah pesanan; slot dikunci via `SELECT ... FOR UPDATE`.
- `amount_paid` hanya berubah setelah pembayaran disetujui admin.