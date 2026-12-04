# Audit Review ETATIX — 29 November 2026

## Ringkasan
Arsip sumber `ETATIX RAWR.zip` berhasil diekstrak. Di dalamnya terdapat dua salinan proyek:
- `TERBARU UNTUK GITHUB/etatix/`
- `TERBARU UNTUK VERCEL/`

Kedua salinan dibandingkan berdasarkan SHA-256 untuk seluruh file dan terbukti identik byte-per-byte. Paket final menyertakan satu salinan proyek di folder `etatix/` agar tidak ada dua root proyek yang membingungkan saat diunggah ke Vercel/GitHub. Tidak ada file runtime dari salinan identik yang dihilangkan; folder `legacy-reference/` dan seluruh dokumen/migrasi tetap disertakan.

## Cakupan yang diperiksa
- Next.js App Router, seluruh route `app/`, komponen, helper, CSS, konfigurasi TypeScript/Next, dan `package.json`.
- 6 migration SQL Supabase.
- 4 Supabase Edge Functions.
- 2 HTML lama di `legacy-reference/` sebagai referensi, bukan runtime Next.js.
- Dokumen setup, deployment, Midtrans, Supabase, dan laporan audit terdahulu.
- Struktur serta kesetaraan dua salinan proyek dalam ZIP sumber.

## Temuan dan perbaikan pada review ini
1. **Cover event digunakan langsung dalam CSS `background`/`backgroundImage`.** Nilai URL berasal dari database dan sebelumnya diinterpolasi ke string CSS tanpa validasi protokol. Ditambahkan `lib/safe-image-url.ts` yang hanya menerima URL absolut HTTPS dan memvalidasi melalui `URL`; helper diterapkan pada beranda, katalog event, dan detail event. URL yang tidak valid/tidak aman akan jatuh ke tampilan placeholder/gradient.
2. **Dua salinan proyek identik dalam arsip.** Untuk mencegah salah memilih folder root saat deployment, paket final merapikan arsip menjadi satu proyek kanonis di `etatix/`. Semua file dalam proyek dipertahankan.

## Validasi yang benar-benar dijalankan
- 25 file TypeScript/TSX diproses dengan transpiler/parser TypeScript global: **0 diagnostic sintaks**.
- Seluruh import lokal `@/` dan relatif yang terdeteksi diperiksa: **tidak ada target import lokal yang hilang**.
- Dua HTML referensi berhasil diparse oleh HTML parser; seluruh inline JavaScript yang ditemukan lolos `node --check`.
- Dua salinan proyek sumber dibandingkan dengan SHA-256: **49 dari 49 file cocok** sebelum review.
- Arsip sumber dapat dibaca dan diekstrak.

## Batasan pengujian — jangan dianggap lulus
Lingkungan audit tidak memiliki `node_modules`, tidak ada `package-lock.json`, serta tidak menyediakan layanan Supabase/Postgres/Deno dan kredensial milik pemilik proyek. Karena itu hal berikut belum dapat diverifikasi:
- `npm run typecheck`, `npm run lint`, dan `npm run build` penuh.
- Browser end-to-end, layout pada perangkat nyata, dan console runtime Next.js.
- Eksekusi migration SQL pada database staging/produksi, kebijakan RLS aktual, pg_cron, dan Edge Functions yang telah di-deploy.
- Transaksi Midtrans Sandbox/Production, webhook nyata, rekonsiliasi, serta alur pembayaran kedaluwarsa.
- Kredensial dan environment variable yang harus diisi di akun milik pemilik proyek.

Paket ini **siap diunggah sebagai source project**, tetapi belum boleh dianggap sebagai sistem pembayaran produksi yang sudah terkonfigurasi atau lulus uji end-to-end.

## Langkah wajib sebelum deployment
1. Di folder `etatix/`, jalankan `npm install`.
2. Jalankan `npm run typecheck`, `npm run lint`, dan `npm run build`; selesaikan setiap error yang muncul.
3. Buat environment variable Vercel dari `.env.example` sesuai URL dan publishable/anon key Supabase yang benar.
4. Terapkan migration `supabase/migrations/` secara berurutan pada project Supabase yang benar.
5. Deploy seluruh Edge Functions dan isi secrets sesuai panduan `MIDTRANS-SETUP-ID.md` serta `README.md`. Jangan masukkan service-role key atau secret Midtrans ke frontend.
6. Bootstrap akun admin sesuai panduan, lalu uji akun customer, organizer, dan admin.
7. Uji transaksi Sandbox end-to-end, termasuk webhook, pembayaran gagal/kedaluwarsa, tiket terbit, dan check-in ganda sebelum beralih ke Production.

## Catatan fitur
Laporan ini tidak mengklaim fitur yang memang belum dibangun sebagai selesai. Laporan audit sumber mencatat payout, refund, laporan, email tiket, dan edit event penuh/upload cover sebagai pekerjaan lanjutan. Verifikasi fungsional atas fitur yang sudah ada tetap memerlukan build dan pengujian terhadap layanan staging.
