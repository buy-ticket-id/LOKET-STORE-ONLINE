# Panduan deploy LOKET STORE ke Vercel (bahasa Indonesia)

> Gunakan deploy pertama untuk Preview/staging. Jangan menerima pembayaran sungguhan sebelum seluruh checklist di `CHECKLIST-QA-DEPLOY-ID.md` lulus.

## A. Persiapan
1. Ekstrak seluruh isi ZIP ke satu folder project.
2. Buat repository Git pribadi dan upload isi folder project (folder `app/`, `components/`, `lib/`, `public/`, `supabase/`, `package.json`, dan file konfigurasi).
3. Jangan unggah `.env.local`, kredensial, token, atau file rahasia. `.env.example` hanya berisi placeholder dan boleh diunggah.
4. Gunakan Node.js 20 atau versi yang didukung Next.js 15.
5. Dari root project jalankan `npm install`. Simpan `package-lock.json` yang dihasilkan ke Git. Untuk build CI/Vercel yang reproducible, gunakan lockfile dan `npm ci`.

## B. Environment Variables Vercel
Aplikasi Next.js saat ini hanya membaca dua variabel Supabase publik berikut melalui `process.env`:

| Name | Value | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase | URL project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key / anon key | Kunci publik; keamanan data tetap wajib ditegakkan dengan RLS |

Tambahkan variabel tersebut pada environment Vercel yang diperlukan (Preview dan Production). Nilai lokal dapat disimpan di `.env.local` yang tidak boleh masuk Git.

**Jangan tambahkan `SUPABASE_SERVICE_ROLE_KEY`, `MIDTRANS_SERVER_KEY`, atau `MIDTRANS_SIGNATURE_SECRET_KEY` ke Vercel untuk konfigurasi aplikasi saat ini.** Source code yang disertakan membaca kredensial tersebut di Supabase Edge Functions melalui `Deno.env.get(...)`, bukan dari runtime Next.js. Jangan pernah memberi awalan `NEXT_PUBLIC_` pada secret.

## C. Import dan deploy Vercel
1. Vercel → Add New → Project → import repository.
2. Framework preset: Next.js.
3. Root Directory: `.` jika `package.json` berada di root repository.
4. Pastikan Build Command menggunakan `npm run build`.
5. Deploy ke Preview terlebih dahulu. Jika build gagal, perbaiki error pertama dari Build Logs; jangan mengabaikan error lanjutan sebelum akar masalah selesai.

## D. Supabase database
Lihat `README.md` dan `DEPLOY-ETATIX-MY-ID.md` untuk urutan migrasi lengkap 001–010. Untuk project baru kosong, terapkan semua migration 001 sampai 010 secara berurutan. Untuk project existing, backup dahulu, periksa migration history/skema, lalu terapkan hanya migration yang belum pernah diterapkan. Jangan menjalankan ulang migration yang sudah sukses.

## E. Supabase Edge Functions dan Midtrans
1. Deploy empat function dari `supabase/functions/`: `etx-create-order`, `etx-midtrans-webhook`, `etx-my-tickets`, `etx-checkin`.
2. Atur secrets di Supabase Edge Functions → Secrets, bukan di Vercel:
   - `MIDTRANS_SERVER_KEY` (Sandbox)
   - `MIDTRANS_SIGNATURE_SECRET_KEY` (Sandbox)
   - `MIDTRANS_IS_PRODUCTION=false`
   - `ETATIX_SITE_URL` (URL Preview/staging yang akan menerima pembeli kembali)
3. `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` adalah environment bawaan Supabase Edge Functions. Pastikan tersedia pada project; jangan menyalin service-role key ke browser atau Git.
4. Midtrans Sandbox → Payment Notification URL:
   `https://<PROJECT_REF>.supabase.co/functions/v1/etx-midtrans-webhook`
5. Ikuti `MIDTRANS-SETUP-ID.md` dan checklist QA. Pastikan URL `ETATIX_SITE_URL` sesuai domain tempat aplikasi diuji.

Contoh perintah CLI:
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy etx-create-order
supabase functions deploy etx-my-tickets
supabase functions deploy etx-checkin
supabase functions deploy etx-midtrans-webhook --no-verify-jwt
```

Webhook dibuat publik agar Midtrans dapat mengirim notifikasi; verifikasi signature wajib dilakukan oleh function. Jangan menghapus verifikasi signature.

## F. Supabase Auth dan domain
1. Authentication → URL Configuration: set Site URL ke domain staging/produksi yang sesuai.
2. Tambahkan Redirect URLs yang benar-benar dipakai, misalnya `https://DOMAIN-ANDA.vercel.app/**`.
3. Untuk domain kustom, tambahkan domain melalui Vercel → Settings → Domains dan ikuti persis instruksi DNS yang ditampilkan Vercel. Jangan menebak record DNS.
4. Pastikan HTTPS aktif dan `ETATIX_SITE_URL` di Supabase Edge Function sesuai domain aktif.

## G. Batasan dan gerbang produksi
- Build, lint, typecheck, browser, database, RLS, Edge Functions, dan Midtrans harus diuji; ZIP source tidak membuktikan layanan tersebut sudah berjalan.
- Pembayaran tetap Sandbox (`MIDTRANS_IS_PRODUCTION=false`) sampai seluruh pengujian lulus dan pemilik akun menyetujui perpindahan ke Production.
- Payout bank otomatis, refund otomatis, email/WhatsApp tiket, dan beberapa laporan lanjutan belum boleh dijanjikan sebagai fitur siap pakai.
- Lihat `CHECKLIST-QA-DEPLOY-ID.md` untuk daftar uji dan kriteria go/no-go.
