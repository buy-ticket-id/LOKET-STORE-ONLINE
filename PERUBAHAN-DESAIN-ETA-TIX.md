# Pembaruan desain ETA TIX

## Identitas dan tampilan
- Nama merek pada header, metadata situs, halaman akun, organizer, katalog, dan footer diselaraskan menjadi ETA TIX.
- Simbol yang sudah ada di `public/logo.svg` dipertahankan; teks brand di header ditampilkan sebagai ETA dengan TIX di bawahnya.
- Beranda disusun ulang mengikuti referensi visual yang diberikan: header biru, banner promosi, rekomendasi event, Laris Manis, Konser Kita, kategori event, event terdekat, serta navigasi bawah empat menu.
- Beranda membaca event berstatus `published` dari tabel `etx_events` melalui Supabase. Cover event menggunakan `cover_image_url` dari database. Jika belum ada event, ditampilkan keadaan kosong yang informatif, bukan data event contoh palsu.
- Navigasi pencarian, menu, Jelajah, Tiket, dan Profil tetap mengarah ke route aplikasi yang sudah ada.

## Backend yang dipertahankan
Tidak ada perubahan pada skema/migration Supabase, middleware autentikasi, helper Supabase, Edge Functions, alur checkout, integrasi Midtrans, atau penerbitan dan pemindaian QR tiket.

## Validasi
- Isi kedua ZIP sumber diperiksa sebelum perubahan.
- Arsip keluaran diuji integritasnya dengan `unzip -t`.
- Build Next.js, lint, typecheck, dan pengujian browser belum dapat dijalankan karena instalasi dependency npm tidak selesai dalam batas waktu lingkungan ini. Jalankan `npm install`, `npm run typecheck`, `npm run lint`, dan `npm run build` setelah mengekstrak ZIP sebelum deploy.
- Koneksi Supabase dan data event aktual tetap bergantung pada environment variable dan konfigurasi proyek pengguna.
