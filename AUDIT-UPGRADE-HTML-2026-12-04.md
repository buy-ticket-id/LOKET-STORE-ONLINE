# Laporan Upgrade & QA HTML — LOKET STORE

Tanggal pemeriksaan: 4 Desember 2026  
Arsip sumber: `LOKET-STORE-FINAL-SIAP-QA(1).zip`

## Ringkasan

Arsip berisi 62 file dan 2 dokumen HTML, keduanya berada di `legacy-reference/`:
- `legacy-reference/admin-v1.html`
- `legacy-reference/index-v1.html`

Aplikasi utama dalam arsip menggunakan Next.js App Router; dua HTML tersebut merupakan referensi legacy, bukan route aktif Next.js. Perubahan difokuskan pada HTML legacy dan tidak mengubah alur aplikasi Next.js, database, Supabase, atau Midtrans.

## Perubahan yang dilakukan

1. `legacy-reference/admin-v1.html`: menambahkan `preconnect` ke `fonts.gstatic.com` dengan atribut `crossorigin`, konsisten dengan halaman index. Ini mengurangi waktu setup koneksi saat font web diunduh.
2. Mempertahankan struktur dan perilaku JavaScript yang ada karena kedua skrip inline lolos pemeriksaan sintaks; tidak dilakukan refactor agresif yang berisiko mengubah alur autentikasi, dashboard, atau marketplace.
3. Mempertahankan perbaikan HTML yang sudah ada pada arsip sumber, termasuk label form, skip link, metadata, tautan lokal, dan warna tombol admin.

## Hasil QA statis

| Pemeriksaan | `admin-v1.html` | `index-v1.html` |
|---|---:|---:|
| UTF-8 dapat dibaca | Lulus | Lulus |
| `lang="id"` | Lulus | Lulus |
| Judul halaman | Ada | Ada |
| Parser HTML (lxml) | Tanpa error pemulihan yang terdeteksi | Tanpa error pemulihan yang terdeteksi |
| ID duplikat | 0 | 0 |
| Referensi file lokal yang hilang | 0 | 0 |
| Kontrol form non-hidden tanpa label | 0 | 0 |
| Kesalahan CSS dari tinycss2 | 0 | 0 |
| Kesalahan sintaks JavaScript (`node --check`) | 0 | 0 |

Jumlah elemen yang diparse: admin memiliki 3 form, 20 tombol, dan 2 elemen gambar statis; index memiliki 1 form, 4 tombol, dan 2 elemen gambar statis. Elemen dinamis yang dibentuk melalui JavaScript tidak dihitung sebagai elemen statis.

## Batas verifikasi

Ini adalah QA statis. Browser automation, pengujian klik/form end-to-end, pengujian responsif visual, koneksi Supabase, autentikasi, pembayaran Midtrans, webhook, RLS, dan check-in tidak dijalankan sebagai bagian dari pemeriksaan ini. Tidak ada klaim bahwa transaksi produksi atau integrasi backend sudah lulus. Jalankan checklist staging `CHECKLIST-QA-DEPLOY-ID.md` sebelum deploy atau menerima pembayaran sungguhan.

## Catatan penggunaan

Dua file HTML berada di folder `legacy-reference/`. Entry point aplikasi aktif tetap Next.js (`app/`), sehingga membuka HTML legacy secara langsung tidak sama dengan menjalankan aplikasi Next.js. Untuk menjalankan aplikasi, ikuti `README.md` dan panduan deploy di dalam arsip.
