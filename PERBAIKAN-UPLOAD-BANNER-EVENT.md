# Perbaikan Upload Banner dan Informasi Event ETATIX

## Perubahan
- Super Admin dapat mengunggah banner/cover saat membuat event.
- Organizer dengan peran `owner` atau `manager` dapat mengunggah banner/cover saat membuat event.
- Form pembuatan event memuat kategori, deskripsi, kota, nama venue, alamat lengkap, tanggal/jam mulai, dan tanggal/jam selesai opsional.
- File cover disimpan ke Supabase Storage bucket `etx-site-media` pada folder `event-covers/`.
- Cover otomatis disimpan ke kolom `etx_events.cover_image_url`.
- Dashboard admin dan organizer menampilkan thumbnail cover event.
- Halaman detail event menampilkan cover, deskripsi, kategori, lokasi, alamat, tanggal/jam mulai, dan jam selesai bila tersedia.
- Katalog event dan homepage yang sudah membaca `cover_image_url` otomatis memakai cover event setelah event diterbitkan.
- Ditambahkan migration `supabase/migrations/202612010009_event_cover_upload.sql` untuk mengizinkan upload cover oleh admin serta organizer owner/manager. Upload organizer dibatasi ke folder milik organizer tersebut.

## Langkah wajib sebelum deploy
1. Buka project ETATIX di Supabase Dashboard.
2. Masuk ke SQL Editor.
3. Jalankan isi file `supabase/migrations/202612010009_event_cover_upload.sql` setelah migration sebelumnya (001–008) sudah diterapkan.
4. Pastikan bucket `etx-site-media` dari migration 007 tersedia dan bersifat public.
5. Deploy ulang project Next.js ke hosting.

## Cara penggunaan
- Super Admin: Dashboard Admin → Event → Buat event baru → pilih file di bagian Banner / cover event → isi informasi event → simpan draft.
- Organizer: Dashboard Organizer → pilih organisasi → Buat event → pilih file di bagian Banner event → isi informasi event → Simpan draft.
- Organizer tetap perlu menambahkan minimal satu kategori tiket aktif sebelum mengajukan event untuk review.
- Super Admin melakukan review dan menerbitkan event sesuai alur yang sudah ada.

## Batasan file
- Format: JPG, PNG, WEBP, AVIF.
- Ukuran maksimal: 5 MB per file.
- Banner homepage tetap dikelola terpisah melalui menu Banner Website; banner event tidak menggantikan banner homepage.

## Catatan validasi
Project menggunakan Next.js 15 dan TypeScript. Pemeriksaan sintaks TypeScript dijalankan, tetapi pemeriksaan tipe/build penuh belum dapat diselesaikan di lingkungan ini karena dependensi npm project belum terpasang (proses `npm install` tidak selesai dalam batas waktu eksekusi). Jalankan `npm install`, `npm run typecheck`, dan `npm run build` di lingkungan deploy sebelum publikasi.
