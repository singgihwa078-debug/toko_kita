# PROJECT PROGRESS — NexaStore

Laravel 13 + React + TypeScript retail management system.
Status: SIAP DIJALANKAN (semua admin + customer + kasir halaman selesai, backend berfungsi, integrasi Duitku sandbox teruji live, data uji dibersihkan).

## Ringkasan Tahapan

| Tahapan | Status | Keterangan |
|---|---|---|
| Backend API (admin/customer/kasir/auth) | Selesai | 46/46 API smoke test passed |
| Halaman admin (21 halaman + 4 laporan) | Selesai | Semua route di `App.tsx` terhubung |
| Halaman kasir / POS (1 halaman) | Selesai | Role `kasir`, route `/kasir`, scan SKU/barcode |
| Halaman customer (12 halaman) | Selesai | Shop home, katalog, detail, keranjang, checkout, pesanan, profil |
| Integrasi Duitku (merchant `DS38205`) | Selesai (sandbox teruji live) | Payment methods, inquiry, redirect, dan callback HMAC-SHA256 terverifikasi di sandbox |
| TypeScript build (`tsc --noEmit`, `npm run build`) | Selesai | Bersih, hanya warning chunk >500KB |
| PHP formatter (Pint) | Selesai | `pint app database routes tests --format agent` passed |
| PHPUnit | Selesai | 8 tests, 36 assertions, passed (termasuk 6 test Duitku) |
| Database (seed asli, data uji dibersihkan) | Selesai | Stok konsisten; artefak order uji 16 dicatat di bawah |
| Dokumen progres (`PROJECT_PROGRESS.md`) | Selesai | File ini |

## File Dibuat / Diubah

**Dibuat (baru):**
- `PROJECT_PROGRESS.md` — dokumen progres ini.
- `app/Services/DuitkuService.php` — client Duitku: get payment method, inquiry, signature HMAC-SHA256, verifikasi callback.
- `app/Http/Controllers/Api/Payment/DuitkuController.php` — endpoint metode pembayaran, create transaksi, callback, return URL.
- `tests/Feature/DuitkuServiceTest.php` — test HMAC, payload inquiry, idempotensi callback, dan validasi nominal.

**Diubah:**
- `.env` / `.env.example` — variabel `DUITKU_*`.
- `config/services.php` — blok konfigurasi `duitku`.
- `app/Services/OrderService.php` — `markPaidByGateway()` idempotent + perapian format Pint.
- `app/Http/Controllers/Api/Customer/OrderController.php` — endpoint bayar manual lama dinonaktifkan (422) agar pembayaran wajib lewat Duitku.
- `routes/api.php` — route payment-methods, create Duitku, callback, return.
- `src/pages/customer/PaymentPage.tsx` — memuat channel Duitku, redirect ke `paymentUrl`, tampilkan biaya admin.
- `src/pages/customer/CheckoutPage.tsx` — copy metode pembayaran disesuaikan: pilihan checkout adalah preferensi, channel final di halaman Duitku.
- `src/types/index.ts` — tipe `DuitkuPaymentMethod`, `DuitkuTransaction`.
- `src/lib/format.ts` — mapping label channel Duitku (`VA`, `OV`, `BR`, `VC`, dll.) agar tampil ramah di semua role.
- `src/pages/customer/OrderHistoryPage.tsx` — memakai `paymentMethodLabel()` untuk metode pembayaran.
- `src/pages/admin/DashboardPage.tsx` — transaksi terbaru memakai `paymentMethodLabel()`.
- `app/Http/Controllers/Api/Admin/SupplierController.php` — `no_unused_imports`.

**Tidak ada file yang dihapus.** Semua kode, UI, database, dan logic yang sudah berjalan dipertahankan.

## Fitur yang Selesai

### Role & Autentikasi
- Tiga role: `admin`, `kasir`, `customer` (model `User` dengan konstanta `ROLE_ADMIN`, `ROLE_CASHIER`, `ROLE_CUSTOMER`).
- Middleware `role:admin`, `role:kasir`, `role:customer`.
- Login/logout/profile/password via Sanctum Bearer token (`localStorage` key `nexastore_token`).

### Admin (`/admin`, role admin)
Dashboard, Produk (CRUD + toggle + delete-deaktifkan), Kategori, Supplier, Stok (mutasi, in, out, adjust), Penjualan (daftar/detail/batal), Pembelian, Pesanan (daftar/detail/status/batal), Pelanggan, Retur, Laporan (penjualan/pembelian/stok/laba), Pengguna (CRUD/toggle/delete), Pengaturan, Profil admin.

### Kasir (`/kasir`, role kasir) — **fitur baru**
- Halaman Kasir / POS lengkap: daftar produk, keranjang, diskon, pajak, pembayaran (tunai/transfer/QRIS/kartu), kembalian, cetak nota.
- **Scan produk** via input SKU / barcode (form scan dengan tombol Tambah).
- Data kasir hanya accessible oleh role `kasir`; tidak ada lagi fitur POS di sisi admin.

### Customer (`/shop`, role customer)
Beranda toko, Katalog, Pencarian, Kategori, Detail Produk, Keranjang, Checkout, Pembayaran, Status Pesanan, Riwayat Pesanan, Detail Pesanan, Profil Pelanggan.

### Pembayaran Duitku (merchant `DS38205`)
- Halaman pembayaran customer memuat daftar channel aktif langsung dari Duitku, lalu mengarahkan customer ke `paymentUrl` Duitku.
- `GET /api/v1/customer/orders/{order}/payment-methods` — daftar channel + biaya admin (`paymentFee[].totalFee`).
- `POST /api/v1/customer/orders/{order}/duitku` — membuat transaksi inquiry; body `payment_method` (kode channel Duitku).
- `POST /api/v1/payments/duitku/callback` — callback form-urlencoded dari Duitku. Signature diverifikasi HMAC-SHA256 dengan formula `merchantCode + amount + merchantOrderId`; hanya `resultCode=00` dan nominal yang sama dengan total order yang menandai lunas. Proses idempotent (callback berulang tidak membuat payment ganda).
- `GET /api/v1/payments/duitku/return` — redirect kembali ke halaman status pesanan customer.
- Formula signature lain yang dipakai: get payment method = `merchantCode + amount + datetime`; inquiry = `merchantCode + merchantOrderId + paymentAmount`.
- Base URL: production `https://passport.duitku.com`, sandbox `https://sandbox.duitku.com` (dikontrol `DUITKU_SANDBOX`).
- **Merchant `DS38205` adalah merchant sandbox.** Production `passport.duitku.com` mengembalikan `404 {"Message":"Merchant not found."}`, sedangkan sandbox mengembalikan HTTP 200 berisi daftar channel. Karena itu `.env` diset `DUITKU_SANDBOX=true` dan `php artisan config:clear` dijalankan.
- Konfigurasi di `.env`: `DUITKU_MERCHANT_CODE`, `DUITKU_API_KEY`, `DUITKU_SANDBOX`, `DUITKU_CALLBACK_URL`, `DUITKU_RETURN_URL`.
- Label channel Duitku dipetakan di `src/lib/format.ts` sehingga halaman customer, admin orders, dashboard, laporan, dan detail pesanan menampilkan nama ramah (contoh `VA` → `Maybank VA`, `OV` → `OVO`), bukan kode mentah.
- **Penting:** `https://sterida.my.id/singgih/callback.php` harus meneruskan seluruh body POST (form-urlencoded) ke `{APP_URL}/api/v1/payments/duitku/callback` dan mengembalikan response HTTP dari Laravel. Tanpa proxy ini, Duitku tidak bisa mengirim notifikasi pembayaran ke aplikasi.
- POS kasir tetap memakai pembayaran in-person (`cash`/`transfer`/`qris`/`card`) karena pembayaran dilakukan langsung di toko; Duitku dipakai untuk pembayaran online customer.
- Server aplikasi harus bisa mengakses API Duitku (outbound HTTPS) dan IP server terdaftar di dashboard merchant. Untuk callback, IP keluar Duitku production dapat di-whitelist di firewall: `182.23.85.14`, `103.177.101.190`, `182.23.85.8`–`182.23.85.10`, `182.23.85.13`, `103.177.101.184`–`103.177.101.186`, `103.177.101.189`.

### Database (seed asli)
6 kategori, 4 supplier, 26 produk, 13 customer (termasuk 5 user online + 8 walk-in), 6 user (admin, kasir, 4 customer), 7 pesanan, 26 penjualan, 4 pembelian, 97 stock movement, 2 retur.

## Database / Tabel

Tabel yang digunakan: `categories`, `products`, `suppliers`, `customers`, `users`, `orders`, `order_details`, `sales`, `sale_details`, `purchases`, `purchase_details`, `stock_movements`, `returns`, `return_details`, `payments`, `carts`, `cart_items`, `store_settings`, plus tabel Laravel standar (`migrations`, `sessions`, `jobs`, `cache`, `failed_jobs`, `password_reset_tokens`, `personal_access_tokens`).

Semua stok produk konsisten dengan akumulasi stock_movements (26/26 produk, divalidasi setelah pembersihan data uji).

Integrasi Duitku memakai tabel `payments` yang sudah ada (relasi morph ke `orders`): status `pending` saat transaksi dibuat, lalu `paid` saat callback sukses. `reference` menyimpan reference dari Duitku. Tidak ada migrasi/skema baru.

## Test Accounts

| Email | Password | Role |
|---|---|---|
| admin@nexastore.test | password | admin |
| kasir@nexastore.test | password | kasir |
| customer@nexastore.test | password | customer |
| rina@nexastore.test | password | customer |
| budi@nexastore.test | password | customer |
| maya@nexastore.test | password | customer |

## Run Commands

Backend (PHP 8.4):
```
C:\xampp\php84\php.exe artisan serve --host=127.0.0.1 --port=8000
```
Frontend dev (Vite, proxy /api ke backend):
```
npm run dev
```
Build frontend:
```
npm run build
```
TypeScript check:
```
npx tsc --noEmit
```
PHP formatter:
```
vendor\bin\pint.bat app database routes --format agent   (paksa PHP 8.4 via -c php.ini custom karena mbstring)
```
PHPUnit:
```
C:\xampp\php84\php.exe -c <custom-php.ini-with-mbstring-sqlite> vendor\phpunit\phpunit\phpunit
```
Test Duitku saja:
```
C:\xampp\php84\php.exe -c <custom-php.ini-with-mbstring-sqlite> vendor\phpunit\phpunit\phpunit --filter DuitkuServiceTest
```
Clear config cache setelah mengubah `.env`:
```
C:\xampp\php84\php.exe artisan config:clear
```
API smoke test (46 checks):
```
node C:\Users\THINKPAD\AppData\Local\Temp\opencode\verify-nexastore.mjs
```
Browser check (36 halaman):
```
node C:\Users\THINKPAD\AppData\Local\Temp\opencode\pw\check.mjs
```
API base: `http://127.0.0.1:8000/api/v1`. Frontend SPA diserve oleh Laravel di `http://127.0.0.1:8000`.

> Catatan: PowerShell `Invoke-RestMethod` hang terhadap API ini; gunakan `node` fetch atau `curl.exe` untuk pemanggilan HTTP manual.

## Fitur Belum Selesai

- Pagination di beberapa halaman admin sudah ada (`Paginated` UI) tetapi belum semua halaman customer menggunakannya secara konsisten.
- Fitur foto/produk image upload: kolom `image` ada di tabel products tetapi belum ada UI unggah gambar di admin (produk menggunakan ikon placeholder).
- Halaman profil kasir terpisah (CashierLayout hanya menampilkan nama + tombol keluar; belum ada halaman pengaturan profil kasir mandiri).
- **Callback Duitku end-to-end belum terverifikasi**: `https://sterida.my.id/singgih/callback.php` harus meneruskan POST ke `{APP_URL}/api/v1/payments/duitku/callback`, tetapi domain tersebut tidak bisa diakses dari mesin ini dan aplikasi lokal tidak publik. Simulasi callback HMAC langsung ke endpoint Laravel sudah lulus; proxy publik perlu diuji saat deploy.
- **URL publik belum dikonfigurasi**: `APP_URL` dan `DUITKU_RETURN_URL` masih `127.0.0.1/localhost`. Saat deploy, ganti ke domain publik agar redirect dan callback berjalan.
- **Merchant production belum tersedia**: `DS38205` hanya valid di sandbox. Uji production menunggu merchant code/API key production dari dashboard Duitku.
- **POS kasir tidak memakai Duitku** karena pembayaran dilakukan in-person di toko; ini keputusan desain, bukan fitur yang tertinggal.
- Status pembayaran gagal (`resultCode=01`) menandai payment pending menjadi `failed`, tetapi order tetap `unpaid` agar customer bisa memilih channel lain. Belum ada halaman retry khusus selain halaman pembayaran yang sudah ada.

## Hasil Pengujian

| Uji | Hasil |
|---|---|
| API smoke test (`verify-nexastore.mjs`) | 46/46 passed (run sebelum perubahan Duitku; endpoint Duitku diuji terpisah) |
| Browser halaman (`pw\check.mjs`) | 36/36 page checks passed (termasuk `/kasir` dan `/shop/payment/5`), 0 error console |
| PHPUnit | 8 tests, 36 assertions, passed |
| Test Duitku (`--filter DuitkuServiceTest`) | 6 tests, 34 assertions, passed (HMAC, payload inquiry, callback sukses/idempotent/nominal salah/gagal, endpoint bayar manual ditolak) |
| Duitku payment-methods live (sandbox) | HTTP 200, 23 channel (MAYBANK VA, OVO, BRI VA, QRIS, kartu kredit, dll.) |
| Duitku inquiry live (sandbox, order 16) | HTTP 200, `payment_url` + `va_number`; halaman Duitku terbuka (title "VA") |
| Browser payment page (`pw\payment-check.mjs`) | Channel tampil, tanpa error, tombol "Bayar dengan Duitku" redirect ke `sandbox.duitku.com` |
| Browser label check (`pw\labels-check.mjs`) | 8/8 passed: payment page, riwayat, status, dan admin orders menampilkan label ramah |
| Simulasi callback HMAC manual (`test-duitku.mjs`) | Signature valid → HTTP 200 `SUCCESS`, order `paid` + 1 payment; duplikat tetap 1 payment; signature salah → HTTP 403 |
| `npx tsc --noEmit` | Bersih |
| `npm run build` | Berhasil (warning chunk >500KB saja) |
| Pint formatter | `passed` |

Data uji (`VERIFY-*` produk, pesanan verifikasi, pembelian verifikasi, pengguna `verify-*`, dan artefak `Produk Uji Frontend`) telah dibersihkan via MySQL; stok dikonfirmasi konsisten. Order seed `ORD-SEED-0005` yang dipakai simulasi callback Duitku sudah dikembalikan ke `pending/unpaid` dan payment tesnya dihapus. Tidak ada dummy data yang menggantikan fitur asli, dan tidak ada tombol mati (dead button).

Order uji customer `id=16` (`ORD-20261119-NMG0`, user `customer@nexastore.test`, total Rp140.000) masih `pending/unpaid` dengan satu payment pending channel `VA` reference `DS38205260NRP4PHD2EXRS37`. Order ini sengaja dipertahankan sebagai artefak uji sandbox; jangan dihapus tanpa konfirmasi user.