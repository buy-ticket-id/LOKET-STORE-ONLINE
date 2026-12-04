# Changelog dokumentasi — ZIP Final LOKET STORE

Tanggal: 4 Desember 2026

## Perubahan
1. `DEPLOY-VERCEL-ID.md` diselaraskan dengan source Next.js: hanya dua environment variable Supabase publik yang dipakai di Vercel.
2. Secret Midtrans dan service-role diarahkan ke Supabase Edge Functions; tidak dianjurkan di Vercel/browser/Git.
3. `DEPLOY-ETATIX-MY-ID.md`, `MIDTRANS-SETUP-ID.md`, dan `README.md` diselaraskan dengan sepuluh migration (001–010), dengan instruksi project kosong vs project existing.
4. `CHECKLIST-QA-DEPLOY-ID.md` ditambahkan untuk build, deployment, database, RLS, Edge Functions, Midtrans Sandbox, QR check-in, responsif, aksesibilitas, keamanan, dan keputusan go/no-go.
5. `AUDIT-REPORT-ID.md` diberi addendum bertanggal untuk membedakan catatan audit historis dengan status source terbaru.

## Tidak dilakukan / belum dapat diklaim
- Tidak ada perubahan pada source aplikasi runtime (`app/`, `components/`, `lib/`, Edge Functions).
- Tidak ada migration yang dijalankan terhadap database pengguna.
- Tidak ada deployment Vercel/Supabase atau transaksi Midtrans yang dilakukan.
- Tidak ada `package-lock.json` yang dibuat karena lockfile harus dihasilkan oleh npm pada environment dengan registry/dependency yang sesuai; jangan membuat lockfile secara manual.
- `npm install`, `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`, dan browser QA tetap harus dijalankan sebelum produksi.

## Catatan status
Arsip ini adalah ZIP source dengan dokumentasi deployment yang diselaraskan dan checklist QA siap digunakan. Ini bukan build artifact dan bukan jaminan aplikasi sudah lulus runtime/integrasi.
