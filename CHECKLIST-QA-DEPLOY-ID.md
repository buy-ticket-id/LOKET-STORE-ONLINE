# CHECKLIST QA & DEPLOY — LOKET STORE

Dokumen ini adalah checklist eksekusi staging sebelum produksi. Centang hanya setelah pengujian benar-benar dilakukan dan bukti/log disimpan. Status awal seluruh item adalah belum diuji; checklist ini bukan pernyataan bahwa pengujian telah lulus.

## 0. Informasi pengujian

- [ ] URL staging:
- [ ] Commit / versi source:
- [ ] Tanggal dan penguji:
- [ ] Node.js:
- [ ] Project Supabase (Project Ref, jangan tulis secret):
- [ ] Midtrans: Sandbox
- [ ] Backup database tersedia dan dapat dipulihkan:

## 1. Integritas source dan dependency

- [ ] ZIP dapat diekstrak tanpa error.
- [ ] Root project berisi `package.json`, `app/`, `components/`, `lib/`, `public/`, dan `supabase/`.
- [ ] `.env.local`, token, password, service-role key, dan secret Midtrans tidak ada di Git.
- [ ] Jalankan `npm install` pada Node.js yang didukung.
- [ ] Commit `package-lock.json` yang dihasilkan.
- [ ] Jalankan `npm ci` dari keadaan bersih.
- [ ] `npm run typecheck` selesai dengan exit code 0.
- [ ] `npm run lint` selesai dengan exit code 0.
- [ ] `npm run build` selesai dengan exit code 0.
- [ ] Build Logs ditinjau; tidak ada error atau warning kritis yang diabaikan.

## 2. Konfigurasi hosting dan Auth

- [ ] Vercel memiliki `NEXT_PUBLIC_SUPABASE_URL` yang benar.
- [ ] Vercel memiliki `NEXT_PUBLIC_SUPABASE_ANON_KEY` yang benar.
- [ ] Tidak ada service-role key atau Midtrans secret di Vercel untuk source saat ini.
- [ ] Preview/staging berhasil dibuka melalui HTTPS.
- [ ] Supabase Auth Site URL menunjuk ke domain yang sedang diuji.
- [ ] Redirect URLs mencakup callback/domain staging yang benar.
- [ ] Registrasi, login, logout, refresh session, dan redirect setelah login diuji.
- [ ] Akses halaman terlindungi tanpa login ditolak/diarahkan dengan benar.

## 3. Database dan migration

- [ ] Backup database dibuat sebelum perubahan.
- [ ] Riwayat migration Supabase diperiksa.
- [ ] Migration 001–010 dibandingkan dengan riwayat/skema aktual.
- [ ] Project kosong: migration 001 sampai 010 diterapkan berurutan.
- [ ] Project existing: hanya migration yang belum diterapkan yang dijalankan.
- [ ] Tidak ada migration yang diterapkan ulang secara manual.
- [ ] Semua migration selesai tanpa error.
- [ ] Fungsi/RPC yang dipakai aplikasi tersedia.
- [ ] `pg_cron` aktif dan job expiry diverifikasi; jika tidak tersedia, jadwalkan `public.etx_expire_pending_orders()` sesuai panduan.
- [ ] Bootstrap admin hanya dilakukan untuk UUID akun yang dikuasai pemilik project.

## 4. Edge Functions dan secrets

- [ ] Deploy `etx-create-order`.
- [ ] Deploy `etx-midtrans-webhook` dengan `--no-verify-jwt` sesuai panduan.
- [ ] Deploy `etx-my-tickets`.
- [ ] Deploy `etx-checkin`.
- [ ] Supabase Edge Function memiliki environment bawaan `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] Supabase Edge Function Secrets memiliki `MIDTRANS_SERVER_KEY` Sandbox.
- [ ] Supabase Edge Function Secrets memiliki `MIDTRANS_SIGNATURE_SECRET_KEY` Sandbox.
- [ ] `MIDTRANS_IS_PRODUCTION=false`.
- [ ] `ETATIX_SITE_URL` sesuai URL staging.
- [ ] Tidak ada secret yang dicetak ke log atau dikirim ke browser.
- [ ] Endpoint dan log function diperiksa untuk error 4xx/5xx.

## 5. Fungsionalitas website

- [ ] Homepage dan banner tampil.
- [ ] Katalog `/events` menampilkan event published.
- [ ] Pencarian event bekerja.
- [ ] Detail event dan cover tampil.
- [ ] Registrasi dan login bekerja.
- [ ] `/my-tickets` hanya menampilkan tiket milik pengguna yang login.
- [ ] Alur organizer apply dan status review bekerja.
- [ ] Organizer dapat membuat draft event.
- [ ] Organizer dapat menambah kategori tiket.
- [ ] Upload cover organizer berhasil dan akses Storage sesuai kebijakan.
- [ ] Organizer dapat mengajukan event untuk review.
- [ ] Admin dapat meninjau dan menerbitkan event.
- [ ] Admin dapat membuat/menggunakan organizer platform LOKET STORE.
- [ ] Admin dapat membuat event dan mengelola kategori tiket.
- [ ] Banner CMS dapat dibuat, diaktifkan/nonaktifkan, dan dihapus oleh admin.
- [ ] Event dengan transaksi tidak dapat dihapus dengan cara yang merusak histori.
- [ ] Navigasi, tombol, form validation, loading, empty state, dan error state diuji.

## 6. Checkout dan Midtrans Sandbox

- [ ] Checkout satu kategori berhasil.
- [ ] Checkout beberapa kategori dalam satu event berhasil.
- [ ] Batas kuantitas per transaksi (maksimal 20 tiket) ditegakkan.
- [ ] Harga dan kuota dihitung/divalidasi server-side/database, bukan dipercaya dari browser.
- [ ] Dua pembeli bersamaan tidak dapat oversell kuota terakhir.
- [ ] Order dibuat dengan total yang sesuai.
- [ ] Pembeli diarahkan ke Midtrans Sandbox.
- [ ] Payment Notification URL menunjuk ke `https://<PROJECT_REF>.supabase.co/functions/v1/etx-midtrans-webhook`.
- [ ] Settlement valid mengubah status order dan menerbitkan tiket.
- [ ] Pending tidak menerbitkan tiket.
- [ ] Expire, deny, dan cancel ditangani sesuai status dan melepas reservasi sesuai aturan.
- [ ] Signature webhook valid diterima.
- [ ] Signature webhook tidak valid ditolak.
- [ ] Nominal/transaksi tidak cocok ditolak atau ditangani aman.
- [ ] Webhook duplikat tidak menerbitkan tiket ganda.
- [ ] Pembayaran terlambat setelah expiry diuji sesuai aturan reservasi ulang.
- [ ] Halaman `/payment/result` menampilkan status yang sesuai.
- [ ] Tiket muncul di `/my-tickets` setelah pembayaran terverifikasi.
- [ ] Tidak ada transaksi uang sungguhan selama QA.

## 7. QR dan check-in

- [ ] QR tiket valid dapat dipindai pada HTTPS atau localhost.
- [ ] Izin kamera diminta dan penolakan izin ditangani.
- [ ] Input kode manual bekerja.
- [ ] QR/kode tidak dikenal ditolak.
- [ ] Tiket yang sudah check-in tidak dapat digunakan ulang.
- [ ] Tiket batal/refund/tidak valid ditolak sesuai status.
- [ ] Akun staff hanya dapat check-in sesuai organisasi/izin.

## 8. RLS, otorisasi, dan privasi

- [ ] Uji sebagai customer: tidak dapat membaca/mengubah data pengguna lain.
- [ ] Uji sebagai organizer owner.
- [ ] Uji sebagai organizer manager.
- [ ] Uji sebagai check-in staff.
- [ ] Uji sebagai Super Admin.
- [ ] Uji akses langsung ke route/API tanpa role yang sesuai.
- [ ] Uji Storage upload/delete untuk admin dan organizer yang berhak.
- [ ] Data identitas/alamat pembeli tidak muncul pada halaman publik.
- [ ] Log tidak menyimpan data pribadi/secret yang tidak diperlukan.
- [ ] SECURITY DEFINER/RPC dan policy RLS ditinjau.
- [ ] Kebijakan privasi, retensi data, refund, dan dukungan pelanggan tersedia sebelum produksi.

## 9. Responsif, aksesibilitas, dan browser QA

Uji minimal pada Chrome Android dan desktop Chrome/Firefox/Safari bila tersedia.

- [ ] Viewport 320 px.
- [ ] Viewport 375/390 px.
- [ ] Viewport 768 px.
- [ ] Viewport 1366 px.
- [ ] Viewport 1920 px.
- [ ] Tidak ada horizontal overflow.
- [ ] Teks, tombol, modal, tabel, dan navigasi dapat digunakan di layar kecil.
- [ ] Semua kontrol interaktif dapat dioperasikan dengan keyboard.
- [ ] Fokus keyboard terlihat dan urutannya logis.
- [ ] Form memiliki label dan pesan error yang dapat dipahami.
- [ ] Kontras teks dan kontrol diperiksa.
- [ ] Gambar memiliki alternatif teks yang sesuai.
- [ ] Browser console tidak memiliki error runtime.
- [ ] Network panel tidak menunjukkan request penting gagal.
- [ ] Core Web Vitals/performa diperiksa pada staging.

## 10. Keputusan go/no-go produksi

**GO hanya jika seluruh gerbang kritis berikut lulus:**
- [ ] Build, typecheck, dan lint lulus.
- [ ] Seluruh migration yang dibutuhkan terpasang.
- [ ] RLS/otorisasi lulus untuk setiap role.
- [ ] Edge Functions aktif dan secrets benar.
- [ ] Semua skenario Midtrans Sandbox lulus.
- [ ] Penerbitan tiket dan check-in lulus.
- [ ] Tidak ada secret bocor.
- [ ] Browser/mobile QA dan console lulus.
- [ ] Backup, monitoring, prosedur insiden, refund, dan dukungan pelanggan disiapkan.
- [ ] Pemilik project menyetujui perubahan dari Sandbox ke Production.

Jika satu gerbang kritis belum lulus, status adalah **NO-GO**. Jangan menerima pembayaran sungguhan.

## Batasan fitur yang diketahui dari dokumentasi source

Payout bank otomatis, refund otomatis, email/WhatsApp tiket, dan beberapa laporan lanjutan belum dinyatakan siap. Jangan mengiklankan atau menjanjikan fungsi tersebut sebelum implementasi dan pengujiannya selesai.
