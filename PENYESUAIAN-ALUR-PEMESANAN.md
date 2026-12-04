# Penyesuaian alur pemesanan ETA TIX

## Fitur checkout
- Detail event menampilkan poster, tanggal/waktu, tempat, alamat, deskripsi, dan syarat umum.
- Checkout bertahap: pilih tiket, isi data pemesan, lalu konfirmasi pembayaran.
- Pembeli dapat memilih beberapa kategori tiket dalam satu event sekaligus (misalnya 2 Festival + 1 Silver + 1 VIP).
- Semua kategori menjadi satu order, satu nomor pesanan, satu total tagihan, dan satu transaksi Midtrans.
- Batas total pemesanan saat ini 20 tiket per transaksi.
- Ketersediaan tiket dikunci dan diperiksa di PostgreSQL dalam satu transaksi untuk menghindari overselling.
- Setelah pembayaran dikonfirmasi webhook, sistem yang sudah ada menerbitkan tiket untuk setiap item kategori pada order tersebut.

## Database dan backend
- Migration baru: `supabase/migrations/202611300008_multi_category_checkout.sql`.
- RPC baru `etx_create_order_multi` menerima array item kategori dan menyimpan semuanya ke satu order.
- Edge Function `etx-create-order` sekarang menerima `items: [{ ticket_type_id, quantity }]`, menghitung total berdasarkan harga database melalui RPC, lalu membuat satu transaksi Midtrans.
- RPC lama `etx_create_order` tetap dipertahankan untuk kompatibilitas.
- Fungsi webhook dan penerbitan tiket yang sudah ada memproses seluruh `etx_order_items`, sehingga tiket per kategori diterbitkan setelah satu pembayaran berhasil.

## Batasan dan catatan
- Satu checkout hanya berlaku untuk beberapa kategori dari event yang sama; mencampur tiket dari event berbeda tidak diperbolehkan.
- Pilihan metode pembayaran ditampilkan oleh Midtrans setelah redirect; frontend tidak membuat pilihan metode pembayaran fiktif.
- Pembeli tetap harus login sesuai alur autentikasi proyek.
- Migration harus dijalankan di Supabase dan Edge Function harus di-deploy sebelum fitur multi-kategori bisa digunakan pada website live.
- Belum dilakukan transaksi nyata atau Sandbox karena memerlukan kredensial dan lingkungan Supabase/Midtrans pemilik proyek.
