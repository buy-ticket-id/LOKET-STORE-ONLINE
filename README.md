# LOKET STORE — Platform Tiket Event (Next.js 15 + Supabase + Midtrans)

Marketplace tiket multi-organizer: katalog event, checkout Midtrans Snap, e-ticket QR, scanner check-in, dashboard organizer, dan panel Super Admin.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Supabase (Auth, Postgres + RLS, Edge Functions/Deno) · Midtrans Snap.

## Struktur
| Path | Fungsi |
|---|---|
| `app/` | Halaman: `/`, `/events`, `/events/[slug]`, `/login`, `/register`, `/dashboard`, `/my-tickets`, `/payment/result`, `/organizer`, `/organizer/apply`, `/organizer/scanner`, `/admin` |
| `lib/` | Klien Supabase (browser/server) + `function-error.ts` (pesan error Edge Function) |
| `middleware.ts` | Menyegarkan sesi Supabase untuk halaman yang butuh login |
| `supabase/migrations/` | Skema database — **001 → 010 berurutan** |
| `supabase/functions/` | Edge Functions: `etx-create-order`, `etx-midtrans-webhook`, `etx-checkin`, `etx-my-tickets` |
| `legacy-reference/` | HTML versi lama, hanya referensi (bukan bagian aplikasi aktif) |

## 1. Menjalankan secara lokal
Butuh Node.js 20+.
```bash
npm install
cp .env.example .env.local     # isi URL & publishable/anon key Supabase
npm run dev                    # http://localhost:3000
```
Pemeriksaan kualitas: `npm run typecheck`, `npm run lint`, `npm run build`.
> Tanpa `.env.local`, halaman statis tetap tampil, tetapi katalog/login/checkout menampilkan pesan "belum terhubung".

## 2. Database Supabase (project KOSONG)
SQL Editor → jalankan satu per satu, berurutan:
`202611250001` → `002` → `003` → `004` → `005` → `006` → `202611300007_super_admin_cms.sql` → `202611300008_multi_category_checkout.sql` → `202612010009_event_cover_upload.sql` → `202612020010_admin_platform_organizer.sql`. Jalankan hanya migration yang belum pernah diterapkan.
Untuk database yang sudah berisi: backup dulu, lalu hanya jalankan migration yang belum pernah diterapkan (001–003 jangan diulang; lihat `DEPLOY-ETATIX-MY-ID.md`).

Migration 006 mengaktifkan pg_cron untuk melepas stok pesanan kedaluwarsa tiap menit. Bila ekstensi tidak bisa diaktifkan otomatis, aktifkan di *Database → Extensions* atau jadwalkan `select public.etx_expire_pending_orders();` setiap menit.

**Admin pertama:** daftar lewat `/register`, salin UUID di *Authentication → Users*, lalu di SQL Editor:
```sql
update public.etx_profiles set platform_role = 'admin' where id = 'UUID_AKUN_ANDA';
```

## 3. Edge Functions & Midtrans (Sandbox dulu)
Secrets (Supabase → Edge Functions → Secrets): `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_SECRET_KEY`, `MIDTRANS_IS_PRODUCTION=false`, `ETATIX_SITE_URL`. (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` disediakan otomatis.)
```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy etx-create-order
supabase functions deploy etx-my-tickets
supabase functions deploy etx-checkin
supabase functions deploy etx-midtrans-webhook --no-verify-jwt
```
Set *Payment Notification URL* di Midtrans ke `https://<project-ref>.supabase.co/functions/v1/etx-midtrans-webhook`. Detail: `MIDTRANS-SETUP-ID.md`, deploy Vercel: `DEPLOY-VERCEL-ID.md`, `DEPLOY-ETATIX-MY-ID.md`. Checklist pengujian dan kriteria sebelum produksi: `CHECKLIST-QA-DEPLOY-ID.md`.

## 4. Alur penggunaan
1. Pengguna `/register` → `/organizer/apply` → admin menyetujui di `/admin`.
2. Organizer: `/organizer` → buat event (draft) → **+ Kategori tiket** → **Ajukan review**.
3. Admin: `/admin` → **Setujui & tayangkan** → event muncul di `/events`.
4. Pembeli: pilih tiket → isi data → bayar via Midtrans → webhook menerbitkan tiket → `/my-tickets` (QR).
5. Staf: `/organizer/scanner` (HTTPS/localhost + izin kamera) memindai QR atau input kode manual.

## Batasan yang diketahui (belum selesai, bukan bug)
Payout/refund otomatis, laporan penjualan lanjutan, email/WhatsApp tiket, dan beberapa konten homepage masih perlu pengembangan lanjutan. **Jangan menerima pembayaran nyata sebelum seluruh alur diuji end-to-end di Sandbox.**

## Keamanan
Jangan memasukkan service role key / secret Midtrans ke browser, Git, atau variabel `NEXT_PUBLIC_*`. ZIP ini tidak berisi secret. Lihat `AUDIT-REPORT-ID.md`.


## 5. Super Admin & CMS
Jalankan migration 007–010 setelah migration 001–006 (atau jalankan hanya migration yang belum pernah diterapkan). Dashboard `/admin` memiliki ringkasan omzet, manajemen event (buat/edit/terbitkan/hapus), organizer platform LOKET STORE agar Super Admin dapat membuat event sendiri, pengelolaan banyak kategori tiket (harga, kuota, aktif/nonaktif, edit/hapus), upload banner ke Supabase Storage, database pesanan/pembeli, daftar e-ticket, serta review organizer/event. Bucket publik `etx-site-media` dibuat oleh migration; hanya akun `platform_role=admin` yang dapat mengunggah atau menghapus media.

E-ticket tetap diterbitkan otomatis oleh webhook Midtrans setelah status pembayaran terverifikasi; dashboard hanya menampilkan data tiket yang sudah diterbitkan. Penghapusan event yang sudah memiliki transaksi dapat ditolak oleh foreign key agar riwayat pembelian tetap utuh.

## Environment variables — batas website dan Edge Functions

Di Vercel/Next.js gunakan hanya `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` sesuai `.env.example`. Source Next.js saat ini tidak membaca service-role key atau kredensial Midtrans. Simpan `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_SECRET_KEY`, `MIDTRANS_IS_PRODUCTION`, dan `ETATIX_SITE_URL` sebagai secrets Supabase Edge Functions. Environment bawaan `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` harus tersedia untuk Edge Functions. Jangan pernah mengekspos secret melalui `NEXT_PUBLIC_*`, browser, atau Git.

Untuk instalasi reproducible, jalankan `npm install`, commit `package-lock.json` yang dihasilkan, lalu gunakan `npm ci` pada CI/deploy. ZIP sumber ini belum menyertakan lockfile.

## Header bersama
Seluruh route memakai identitas LOKET STORE melalui `components/site-header.tsx` dan `app/layout.tsx`. Desainnya mengikuti header pada `legacy-reference/index-v1.html` karena tidak ada `index.html` aktif di root project. Logo LOKET STORE menggunakan `public/loket-store-logo.webp` (logo lama tetap disimpan sebagai referensi).


## Catatan pembaruan Super Admin (migration 007–010)
Di `/admin` → tab **Event**, gunakan tombol **Buat / gunakan organizer LOKET STORE** satu kali. Setelah itu pilih organizer LOKET STORE untuk membuat event langsung sebagai Super Admin. Bagian **Kelola kategori tiket** dapat menambah kategori tambahan, mengubah harga/kuota, menonaktifkan, atau menghapus kategori yang belum memiliki reservasi/penjualan. Kategori dengan transaksi tidak dapat dihapus demi menjaga jejak pesanan; nonaktifkan saja.
