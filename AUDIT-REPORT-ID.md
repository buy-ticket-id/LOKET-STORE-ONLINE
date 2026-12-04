# Laporan Audit ETATIX — 25 November 2026

## Teknologi
Next.js 15 (App Router) + React 19 + TypeScript, Supabase (Auth/Postgres RLS/Edge Functions Deno), Midtrans Snap, qrcode.react. 6 migration SQL, 4 Edge Function.

## Batas pengujian (jujur)
Sandbox tidak punya akses jaringan: `npm install` tidak dapat mengunduh paket, serta tidak ada Postgres/Deno. Maka **`npm run build`, `lint`, server dev, uji browser, uji database, dan uji Midtrans TIDAK dijalankan**. Yang dijalankan: parsing sintaks seluruh 24 file TS/TSX (0 error), pengecekan semua import lokal (semua ada), pengecekan keseimbangan tanda kurung/`$$` pada 6 migration SQL, pemindaian secret, dan verifikasi dokumentasi Midtrans via web. Type-check penuh dan semua uji fungsional harus dijalankan di mesin Anda.

## Masalah ditemukan → perbaikan
| # | Masalah | Dampak | Perbaikan |
|---|---|---|---|
| 1 | Role `authenticated` tidak punya GRANT insert/update pada `etx_events` & `etx_ticket_types` | Organizer tidak bisa membuat event/tiket (permission denied) | Migration 006 (grant per kolom) |
| 2 | Tidak ada jalur menerbitkan event (`published`) maupun UI kategori tiket | Katalog selalu kosong; tidak ada tiket dijual | RPC admin + UI organizer & admin |
| 3 | Settlement menolak pembayaran jika tiba setelah `expires_at` | Pembeli sudah bayar tapi tiket tak terbit; webhook gagal berulang | `etx_mark_order_paid` baru: reservasi ulang stok bila order `expired` |
| 4 | Job `etx_expire_pending_orders` tidak pernah dijadwalkan | Stok tertahan selamanya | pg_cron di migration 006 |
| 5 | Error Edge Function (non-2xx) tampil generik "non-2xx" | Pembeli/staf tak tahu penyebab | `lib/function-error.ts`, dipakai checkout & scanner |
| 6 | `.event-panel` hanya didefinisikan inline di halaman detail event | `/payment/result` tampil tanpa gaya | Dipindah ke `globals.css` |
| 7 | Tidak ada `middleware.ts` padahal helper server mengandalkannya | Sesi server bisa kedaluwarsa → redirect `/login` acak | `middleware.ts` |
| 8 | `etx-create-order` mengirim respons mentah Midtrans ke browser & menahan stok saat gagal | Kebocoran detail, stok tertahan 15 menit | Log di server, stok langsung dilepas |
| 9 | Webhook hanya menerima Signature Secret Key | Gagal bila akun masih memakai Server Key | Terima keduanya (Signature Secret diprioritaskan) |
| 10 | `@eslint/eslintrc` tidak ada di devDependencies | `npm run lint` gagal | Ditambahkan (+ `@types/react-dom`) |
| 11 | Insert aplikasi organizer boleh mengisi `reviewed_by/at` | Pemohon bisa memalsukan metadata review | Grant kolom terbatas |
| 12 | Pesan duplikat pengajuan organizer berupa error SQL mentah | UX buruk | Pesan Indonesia |
| 13 | `dashboard` redirect ke `/login` tanpa `next` | Setelah login tak kembali | `?next=/dashboard` |

## File dihapus / dibuat
- Dihapus: `index.html`, `admin.html` (identik byte-per-byte dengan `legacy-reference/`, tidak dipakai Next.js); `tsconfig.tsbuildinfo` (artefak build 114 KB); `UPGRADE-REPORT-ID.md` (klaim usang); dependency tak terpakai `lucide-react`.
- Dipindah: `public-logo.svg` → `public/logo.svg` (kini dipakai sebagai ikon situs).
- Dibuat: `middleware.ts`, `lib/function-error.ts`, `supabase/migrations/202611250006_event_workflow_and_fixes.sql`, `AUDIT-REPORT-ID.md`; `README.md` ditulis ulang.
- Diubah: `package.json`, `.gitignore`, `app/layout.tsx`, `app/globals.css`, `app/dashboard`, `app/events/[slug]` (page & checkout), `app/organizer` (page, apply, scanner), `app/admin`, `etx-create-order`, `etx-midtrans-webhook`, 3 dokumen setup.

## Keamanan
Tidak ditemukan secret (service role/server key). Yang ada hanya project URL dan *publishable key* di `legacy-reference/*.html` dan `KONFIGURASI-SUPABASE-BARU.md` — kunci ini memang publik, tetapi pastikan RLS aktif (sudah, di migration 001). Tidak ada `package-lock.json` karena tak bisa dibuat offline; `npm install` akan membuatnya.

## Masih butuh tindakan Anda
Menjalankan migration 001–006, mengisi `.env.local`, secrets & deploy Edge Functions, bootstrap admin, uji Sandbox Midtrans end-to-end (termasuk webhook, pembayaran kedaluwarsa, check-in ganda), serta `npm run build`. Fitur belum ada: payout, refund, laporan, email tiket, edit event penuh/upload cover.


## Audit lanjutan — penyatuan header (25 November 2026)

- ZIP yang diterima tidak memiliki `index.html` di root. Acuan desain yang tersedia adalah `legacy-reference/index-v1.html`; file tersebut berada di folder arsip referensi dan bukan runtime Next.js.
- Header master kini disediakan oleh `components/site-header.tsx` dan dipasang satu kali melalui `app/layout.tsx`, sehingga mencakup seluruh route App Router.
- Struktur visual mengacu pada header referensi: latar biru `#12337D`, logo `public/logo.svg` ukuran 42 px (38 px pada layar kecil), identitas ETATIX/TIX, kontrol bahasa ID, tombol pencarian, menu dropdown, serta navigasi bawah fixed.
- Navigasi bawah menautkan Beranda, Jelajah, dan Tiket Saya. Menu dropdown menyediakan tautan ke route utama aplikasi.
- Pencarian header membuka input dan meneruskan query ke `/events?search=...`; katalog melakukan pencarian judul event.
- Masthead/brand link lokal dan pemanggilan `SiteHeader` per halaman dihapus agar tidak terjadi header ganda.
- CSS header diisolasi dengan prefiks `site-` untuk mengurangi benturan dengan gaya halaman lama.

### Validasi lanjutan
- Pemeriksaan statis dilakukan pada struktur file dan perubahan referensi komponen.
- Build Next.js, lint, typecheck penuh, browser test, console test, dan pemeriksaan viewport nyata belum dapat diklaim lulus karena dependensi belum diinstal dan layanan Supabase/Midtrans tidak tersedia di lingkungan audit. Jalankan `npm install`, `npm run typecheck`, `npm run lint`, dan `npm run build` sebelum deploy.
- `legacy-reference/index-v1.html` tetap dipertahankan tanpa perubahan; aplikasi aktif menggunakan Next.js App Router.


## Audit final — penyelarasan header master (27 November 2026)

### Cakupan dan struktur
- Project utama berada di `TERBARU UNTUK VERCEL/` dan memiliki salinan identik di `TERBARU UNTUK GITHUB/etatix/` (seluruh file sebelum perubahan cocok byte-per-byte).
- Aplikasi aktif memakai Next.js App Router: **12 route page** (`app/**/page.tsx`), 1 komponen checkout tambahan, 1 root layout, serta 2 HTML arsip di `legacy-reference/`.
- Tidak ditemukan `index.html` aktif di root aplikasi. Satu-satunya acuan berkas bernama index adalah `legacy-reference/index-v1.html`; karena itu header master diambil dari header pada file referensi tersebut, bukan mengarang desain baru.
- `app/layout.tsx` memasang `SiteHeader` satu kali pada root, sehingga header diwariskan ke seluruh 12 route aplikasi. Tidak ditemukan header tambahan di halaman route TSX.

### Perbaikan yang dilakukan pada audit ini
- `components/site-header.tsx`: identitas teks brand disamakan menjadi `ETATIX` dengan baris `TIX`, mengikuti struktur brand pada `legacy-reference/index-v1.html`.
- `app/globals.css`: ukuran logo 42 px desktop dan 35 px pada breakpoint 480 px, padding header, ukuran tombol/ikon, tipografi brand, serta ukuran navigasi bawah dikembalikan agar mengikuti nilai header referensi.
- Perubahan yang sama diterapkan pada kedua salinan project (Vercel dan GitHub) agar isinya tetap sinkron.
- Artefak cache `tsconfig.tsbuildinfo` dihapus dari kedua salinan; file tersebut bukan source project dan sudah diabaikan oleh `.gitignore`.

### Validasi yang benar-benar dijalankan
- 24 file TypeScript/TSX berhasil diproses parser/transpiler TypeScript tanpa diagnostic sintaks.
- Pemeriksaan import lokal: tidak ditemukan import lokal yang menunjuk ke file/komponen yang hilang.
- Pemeriksaan route internal statis: seluruh path internal yang terdeteksi cocok dengan route aplikasi.
- Kedua salinan project kembali dibandingkan setelah perubahan dan harus identik.
- Integritas ZIP final diperiksa dengan `unzip -t`.

### Batasan yang belum dapat dinyatakan lulus
- `tsc --noEmit` dicoba, tetapi gagal karena paket dan deklarasi tipe project (`next`, `react`, dan dependensinya) belum terpasang di lingkungan ini. Ini bukan hasil typecheck yang lulus.
- `npm install`, `npm run lint`, `npm run build`, browser test terhadap aplikasi Next.js yang sedang berjalan, console runtime, Supabase/Postgres, Edge Functions, dan Midtrans tidak dapat diverifikasi tanpa instalasi dependency serta konfigurasi layanan milik pemilik project.
- Karena aplikasi tidak dapat dijalankan di sini, viewport 1920/1366/768/430/375/320 px belum dapat diklaim sebagai uji browser end-to-end. CSS header sudah diselaraskan secara statis; lakukan uji browser setelah `npm install` sebelum deploy.

### File sumber yang berubah pada masing-masing salinan
- `components/site-header.tsx`
- `app/globals.css`
- `AUDIT-REPORT-ID.md`
- `tsconfig.tsbuildinfo` dihapus (artefak build)

## Upgrade Super Admin CMS — 30 November 2026

### Implementasi
- `/admin` diperluas menjadi pusat kendali: ringkasan omzet/pesanan/tiket, pembuatan event beserta kategori tiket, edit nama/kota, penerbitan melalui RPC moderasi admin, dan penghapusan yang tetap tunduk pada foreign key transaksi.
- Upload banner melalui Supabase Storage (`etx-site-media`) dengan validasi MIME dan batas 5 MB; banner dapat diaktifkan/nonaktifkan/dihapus.
- Banner aktif pertama dipakai sebagai gambar latar hero homepage.
- Dashboard menampilkan pesanan/pembeli dan e-ticket yang telah diterbitkan oleh webhook pembayaran.
- Migration `202611300007_super_admin_cms.sql` menambahkan tabel banner, bucket, kebijakan Storage/RLS, dan akses baca admin untuk pesanan, pembayaran, order item, serta tiket.

### Batas validasi
- Parser/transpiler TypeScript berhasil memproses seluruh file TS/TSX tanpa diagnostic sintaks.
- `npm install`, `npm run typecheck`, `npm run lint`, `npm run build`, browser test, dan uji integrasi Supabase/Midtrans belum dijalankan karena dependency dan kredensial layanan tidak tersedia di lingkungan audit.
- Migration 007 wajib dijalankan setelah 001–006. Deploy aplikasi saja tanpa migration akan menyebabkan halaman admin baru gagal memuat tabel banner.
- Penghapusan event yang telah memiliki order/tiket dapat ditolak oleh constraint database untuk menjaga histori transaksi. E-ticket tetap hanya diterbitkan setelah webhook pembayaran terverifikasi; tidak disediakan penerbitan manual untuk pesanan belum dibayar.


---

## Addendum penyelarasan deployment — 4 Desember 2026

Bagian laporan bertanggal 25 November dan 30 November di atas adalah catatan historis pada saat audit tersebut; daftar migration dan fitur di bagian itu tidak mewakili jumlah migration terbaru. Source ZIP saat ini memuat 10 migration berurutan (001–010), dan panduan deployment diperbarui untuk mencerminkan semuanya.

### Penyelarasan yang dilakukan
- Panduan Vercel diperbarui: Next.js hanya memerlukan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` menurut pemanggilan `process.env` yang ditemukan pada source saat ini.
- Kredensial `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_SECRET_KEY`, `MIDTRANS_IS_PRODUCTION`, dan `ETATIX_SITE_URL` ditempatkan pada Supabase Edge Functions Secrets karena dibaca melalui `Deno.env.get(...)`.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` dijelaskan sebagai environment Edge Functions Supabase; jangan menaruh service-role key di browser/Git/Vercel untuk konfigurasi source saat ini.
- Panduan project existing sekarang mencantumkan pemeriksaan migration 007–010 setelah 004–006. Migration yang telah diterapkan tidak boleh dijalankan ulang.
- Ditambahkan `CHECKLIST-QA-DEPLOY-ID.md` berisi pemeriksaan build, browser, RLS, Storage, Edge Functions, pembayaran Sandbox, keamanan, dan kriteria go/no-go.

### Batas verifikasi addendum
Perubahan ini adalah pembaruan dokumentasi dan checklist, bukan bukti build atau integrasi sudah lulus. Tidak ada kredensial layanan pemilik project dalam ZIP, sehingga migrasi database, deployment, DNS, Auth redirect, Edge Functions, Midtrans Sandbox, serta browser runtime tidak dapat dieksekusi/dianggap lulus oleh audit arsip. ZIP ini juga tidak menyertakan `package-lock.json`; jalankan `npm install` di lingkungan dengan akses registry, commit lockfile yang dihasilkan, lalu jalankan `npm ci`, `npm run typecheck`, `npm run lint`, dan `npm run build`.
