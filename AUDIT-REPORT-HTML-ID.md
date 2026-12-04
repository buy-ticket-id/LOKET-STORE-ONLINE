# Laporan Audit HTML — LOKET STORE / ETATIX

Tanggal audit: 3 Desember 2026  
Sumber: `LOKET-STORE-SUPER-ADMIN-FINAL.zip`  
Cakupan utama: seluruh file `.html` dan `.htm` di dalam arsip, termasuk subfolder.

## A. Ringkasan eksekutif

**Skor kesehatan statis setelah perbaikan: 84/100.** Skor ini menilai hasil pemeriksaan statis HTML/CSS/JavaScript dan tautan/aset. Skor bukan hasil pengujian browser penuh atau build Next.js.

| Metrik | Hasil |
|---|---:|
| File dalam ZIP sumber | 59 |
| File HTML/HTM diperiksa | 2 |
| Total baris HTML sebelum perbaikan | 1.318 |
| File HTML kosong / rusak / terenkripsi | 0 |
| HTML dengan encoding bukan UTF-8 / gagal decode | 0 |
| HTML dengan error parser HTML | 0 |
| ID duplikat / atribut ganda | 0 / 0 |
| Link file lokal rusak setelah perbaikan | 0 |
| File aset yang terdeteksi tidak terpakai | 0 |

### Lima risiko/temuan utama

1. **Link lokal rusak pada versi sumber**: `index-v1.html` mengarah ke `admin.html` yang tidak ada dan `logo.svg` dengan path yang salah; `admin-v1.html` mengarah ke `index.html` yang tidak ada. Semua path tersebut sudah diperbaiki di ZIP hasil.
2. **Kontras tombol admin tidak memenuhi WCAG AA**: teks putih di atas `#3978f6` hanya sekitar **4,05:1**. Warna tombol sudah diganti menjadi `#2f6fe4` (sekitar **4,65:1**).
3. **Label formulir admin belum terhubung** ke kontrol input/select/textarea. Seluruh label statis pada form event, banner, dan tiket sudah diberi `for` yang cocok.
4. **Aksesibilitas navigasi admin**: tidak ada skip link. Skip link sudah ditambahkan dan target-nya disesuaikan antara layar login dan dashboard.
5. **Uji runtime penuh belum dapat diselesaikan**: file berhasil dilayani melalui HTTP lokal dan menghasilkan 200, tetapi Chromium/Playwright diblokir kebijakan lingkungan (`ERR_BLOCKED_BY_ADMINISTRATOR`). Build Next.js juga tidak dijalankan karena `node_modules` dan `package-lock.json` tidak tersedia. Ini adalah batas verifikasi, bukan klaim bahwa runtime bebas error.

### Konteks struktur proyek

Arsip ini bukan situs statis yang entry point-nya `index.html`. Struktur aplikasi aktif adalah **Next.js App Router** dengan route utama `app/page.tsx`; halaman lain berada di `app/**/page.tsx`. Dua HTML yang ditemukan berada di `legacy-reference/` dan merupakan versi referensi/legacy:

- `legacy-reference/index-v1.html`
- `legacy-reference/admin-v1.html`

Folder aset publik adalah `public/` (berisi `logo.svg` dan `loket-store-logo.webp`), stylesheet aplikasi aktif adalah `app/globals.css`, komponen ada di `components/`, helper di `lib/`, serta migrasi dan Edge Functions Supabase ada di `supabase/`. Tidak ditemukan folder `assets/`, `css/`, `js/`, atau `img/` terpisah.

**Batas cakupan penting:** audit mendalam per-file di bawah berlaku untuk semua HTML/HTM yang ada. Route TSX/React bukan file HTML di arsip, sehingga pemeriksaan semantik HTML hasil render pada route Next.js, pengujian komponen React, serta audit seluruh TypeScript belum termasuk dalam skor ini.

## Inventaris HTML

| File | Ukuran setelah perbaikan | Baris setelah perbaikan | Catatan |
|---|---:|---:|---|
| `legacy-reference/admin-v1.html` | 38.6 KB | 351 | Dashboard pemilik legacy |
| `legacy-reference/index-v1.html` | 62.5 KB | 979 | Marketplace legacy / hash-router |

Kedua file terbaca sebagai UTF-8. CRC arsip lolos uji, tidak ada entri ZIP terenkripsi, dan tidak ada file kosong pada arsip sumber. Tidak ada indikasi file HTML rusak.

## B. Tabel temuan per file

Tingkat: 🔴 Kritis · 🟠 Mayor · 🟡 Minor · 🔵 Saran.

| File | Baris | Tingkat | Masalah / status | Perbaikan yang disarankan / tindakan |
|---|---:|---|---|---|
| `legacy-reference/index-v1.html` | 372 | 🔴 Kritis — selesai | Link `admin.html` tidak menunjuk ke file yang ada. | Diubah menjadi `admin-v1.html`; link lokal sudah diverifikasi ada dan case-sensitive cocok. |
| `legacy-reference/index-v1.html` | 306, 343 | 🔴 Kritis — selesai | `src="logo.svg"` dicari relatif di `legacy-reference/`, padahal file ada di `public/logo.svg`. | Diubah menjadi `../public/logo.svg`; HTTP lokal untuk aset menghasilkan 200. |
| `legacy-reference/admin-v1.html` | 45 | 🔴 Kritis — selesai | Link kembali ke `index.html` yang tidak ada. | Diubah menjadi `index-v1.html`. |
| `legacy-reference/admin-v1.html` | 19 | 🟠 Mayor — selesai | Tombol utama memakai teks putih pada `#3978f6` dengan kontras sekitar 4,05:1, di bawah 4,5:1. | Warna utama diubah ke `#2f6fe4`; kontras putih terhadap warna baru sekitar 4,65:1. |
| `legacy-reference/admin-v1.html` | 37–109 | 🟠 Mayor — selesai | Label form event, banner, dan jenis tiket sebelumnya tidak memiliki relasi eksplisit `for`/`id`. | Semua label statis diberi `for` yang mengarah ke ID kontrol yang sesuai. |
| `legacy-reference/admin-v1.html` | 31, 139–150 | 🟠 Mayor — selesai | Tidak tersedia tautan skip-to-content untuk navigasi keyboard. | Skip link ditambahkan; target berubah ke `#content` setelah login berhasil. |
| `legacy-reference/admin-v1.html` | 12–13, 124 | 🟡 Minor — selesai | CDN Supabase sebelumnya berada di `<head>` (render-blocking) dan versi CDN tidak dipatok. | Script dipindahkan sebelum inline script di akhir body dan dipatok ke `@2.49.1`. CDN tetap tidak memiliki fallback lokal. |
| `legacy-reference/index-v1.html` | 10–18 | 🟡 Minor — selesai | Metadata Open Graph/Twitter tidak tersedia. | `og:type`, `og:title`, `og:description`, `og:image`, dan `twitter:card` ditambahkan. Canonical URL tidak ditetapkan karena domain deploy resmi tidak disediakan. |
| `legacy-reference/admin-v1.html` | 7–17 | 🟡 Minor — selesai | Metadata sosial dan favicon tidak tersedia. | Open Graph, Twitter card, dan favicon SVG ditambahkan. Canonical URL tidak ditetapkan tanpa domain resmi. |
| `legacy-reference/index-v1.html` | 659–671, 878, 906 | 🔵 Saran — sebagian selesai | Sebagian gambar dibuat dinamis dari data event/tiket; dimensi intrinsik tidak selalu disediakan. | Gambar kartu event sudah `loading="lazy"`; gambar tiket diberi `width`/`height` dan lazy loading. Untuk gambar dinamis lain, pertahankan rasio/aspect-ratio agar CLS terkendali. |
| `legacy-reference/admin-v1.html` | 308 | 🔵 Saran — selesai | Thumbnail banner dinamis tidak memiliki ukuran intrinsik/lazy loading. | Ditambahkan `width="112"`, `height="58"`, dan `loading="lazy"`. |
| `legacy-reference/index-v1.html` | 8–18 | 🔵 Saran — terbuka | Canonical URL tidak dapat ditentukan dari arsip karena domain produksi tidak dinyatakan. | Tambahkan `<link rel="canonical" href="https://DOMAIN-RESMI/...">` setelah domain dan URL kanonis dipastikan. Jangan gunakan placeholder saat deploy. |
| `legacy-reference/admin-v1.html` | 124; `index-v1.html` 399 | 🔵 Saran — terbuka | Ketergantungan Supabase JS dan Google Fonts memakai CDN eksternal; tidak ada fallback lokal. | Pertahankan versi CDN yang dipatok, pertimbangkan self-host/fallback, dan monitor kegagalan CDN. Semua URL resource yang ditemukan menggunakan HTTPS. |
| Kedua HTML | — | 🔵 Saran — verifikasi terbatas | Uji navigasi interaktif, console browser, submit form, dan overflow 320/768/1024/1440 belum dapat dieksekusi karena browser automation diblokir. | Jalankan ulang di browser/deployment staging yang mengizinkan akses lokal; checklist ada di bagian C. |

### Hasil validasi struktur dan kode

- `<!DOCTYPE html>`, `<html lang="id">`, `<head>`, UTF-8 charset, dan viewport tersedia pada kedua file.
- Parser HTML recovery (`lxml`) tidak melaporkan error; tidak ditemukan ID ganda maupun atribut ganda.
- CSS inline berhasil diparse oleh `tinycss2` tanpa error.
- Inline JavaScript kedua file lolos `node --check`.
- Tidak ditemukan penggunaan `eval()` atau `document.write()` pada kedua file.
- `innerHTML` dipakai pada renderer legacy. Nilai data dinamis yang ditemukan di-template umumnya melalui fungsi `esc()` sebelum interpolasi; pola ini harus dipertahankan dan jangan memasukkan HTML mentah dari pengguna.
- Tidak ditemukan `http://` sebagai URL resource eksternal. `http://www.w3.org/2000/svg` hanya namespace SVG, bukan mixed-content request.
- Tidak ada `<iframe>`, `<video>`, `<audio>`, atau `<source>` statis yang perlu divalidasi.
- Form HTML legacy memakai JavaScript untuk submit (tanpa `action` server). Field password memakai `autocomplete="current-password"`.
- `index-v1.html` memiliki skip link; skip link juga sudah ditambahkan ke admin.
- `index-v1.html` memiliki satu `<main>` dan struktur `<header>`/`<footer>`; admin memiliki `<main>` dan `<header>`. Konten route marketplace di-render dinamis dari hash-router, jadi heading route tidak semuanya tampak sebagai elemen statis ketika file pertama kali diparse.

### Audit link, aset, dan duplikasi

- Sebelum perbaikan ditemukan tiga referensi lokal rusak: dua logo, link admin, dan link kembali admin (dua referensi logo mengulang satu target yang sama). Seluruh referensi file lokal aktual sudah mengarah ke file yang tersedia setelah perbaikan.
- Anchor `#app` pada skip link index memiliki target `id="app"`. Fragmen `#/`, `#/explore`, `#/tickets`, dan sejenisnya adalah route hash-router, bukan anchor ID biasa.
- `public/logo.svg` dipakai oleh HTML legacy; `public/loket-store-logo.webp` dipakai oleh `app/layout.tsx` dan `components/site-header.tsx`. Tidak ditemukan aset gambar di ZIP yang terindikasi orphan/tidak dipakai.
- Tidak ada gambar lokal berukuran lebih dari 500 KB; `loket-store-logo.webp` berukuran sekitar 158 KB. Format WebP tersedia untuk logo aplikasi aktif.
- Tidak ada duplikasi `title` atau meta description antara dua HTML; masing-masing punya judul dan deskripsi yang berbeda.

## C. Daftar perbaikan terpilih dan kode final

Urutan berdasarkan risiko kegagalan deploy/runtime.

### 1. Pulihkan navigasi lokal dan aset logo — selesai

`legacy-reference/index-v1.html`:

```html
<img src="../public/logo.svg" alt="" width="42" height="42">
<a href="admin-v1.html">Dashboard Pemilik ETATIX</a>
```

`legacy-reference/admin-v1.html`:

```html
<a href="index-v1.html">← Kembali ke website</a>
```

### 2. Pastikan label form dapat dibaca teknologi bantu — selesai

Contoh perbaikan yang diterapkan pada semua field statis:

```html
<label for="evTitle">Judul event *</label>
<input id="evTitle" required maxlength="180">

<label for="bannerFile">Gambar banner *</label>
<input id="bannerFile" type="file" required>

<label for="ticketEvent">Event *</label>
<select id="ticketEvent" required></select>
```

### 3. Perbaiki kontras tombol admin — selesai

```css
:root {
  --blue: #2f6fe4;
}
```

Kontras teks putih terhadap warna tombol baru sekitar 4,65:1 (memenuhi minimum WCAG AA 4,5:1 untuk teks normal).

### 4. Tambahkan skip link admin — selesai

```html
<a id="skipLink" class="skip-link" href="#loginView">Lewati ke konten</a>
```

Setelah autentikasi dan pemeriksaan owner sukses, target diubah ke `#content`; pada layar login/logout target dikembalikan ke `#loginView`.

### 5. Kurangi render-blocking dan pin versi CDN — selesai

```html
<!-- Letakkan menjelang akhir body, sebelum inline script yang memakai window.supabase. -->
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/dist/umd/supabase.min.js"></script>
```

CDN tetap merupakan dependency eksternal; bila aplikasi perlu beroperasi tanpa CDN, bundel library melalui dependency aplikasi atau sediakan fallback yang dikelola sendiri.

### 6. Selesaikan verifikasi sebelum produksi — belum dapat dilakukan di lingkungan audit

Jalankan di staging dengan dependency terpasang:

```bash
npm install
npm run typecheck
npm run lint
npm run build
npm run start
```

Lalu lakukan browser QA pada 320, 768, 1024, dan 1440 px; periksa Console/Network; klik seluruh navigasi; submit form valid dan invalid; uji login/logout; serta verifikasi RLS dan akses owner di Supabase. Arsip tidak menyertakan `package-lock.json`, jadi buat dan commit lockfile hasil instalasi terkontrol sebelum deploy produksi.

## Catatan keamanan

Kunci yang tampak pada dua HTML adalah Supabase **publishable** key (`sb_publishable_...`), bukan `service_role` key. Publishable key memang dapat berada di browser, tetapi keamanan data tetap wajib ditegakkan dengan RLS dan policy database. Jangan pernah menggantinya dengan `service_role` key. Tidak ditemukan service-role key atau kredensial Midtrans privat dalam HTML yang diperiksa.

## Catatan uji fungsional

- Server HTTP lokal dapat menyajikan `index-v1.html`, `admin-v1.html`, `public/logo.svg`, dan `public/loket-store-logo.webp` dengan status HTTP 200.
- Browser automation dicoba melalui Chromium, tetapi navigasi ditolak oleh kebijakan lingkungan dengan `ERR_BLOCKED_BY_ADMINISTRATOR`; akibatnya console runtime, klik navigasi, submit form, dan overflow horizontal belum dapat dikonfirmasi.
- `npm run build` tidak dijalankan: arsip tidak menyertakan `node_modules` atau `package-lock.json`. Ini perlu diselesaikan pada lingkungan build yang memiliki akses dependency.
