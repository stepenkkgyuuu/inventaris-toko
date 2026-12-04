-- cek-inventaris.sql — Semua bagian "HARUS KOSONG" tidak boleh menampilkan baris.
USE inventaris_toko;

-- 1. Jumlah baris per tabel
SELECT 'kategori' AS tabel, COUNT(*) AS baris FROM kategori
UNION ALL SELECT 'barang', COUNT(*) FROM barang
UNION ALL SELECT 'pelanggan', COUNT(*) FROM pelanggan
UNION ALL SELECT 'transaksi', COUNT(*) FROM transaksi
UNION ALL SELECT 'detail_transaksi', COUNT(*) FROM detail_transaksi;

-- 2. HARUS KOSONG: subtotal rincian tidak sama dengan harga x jumlah
SELECT id, harga, jumlah, subtotal FROM detail_transaksi
WHERE subtotal <> harga * jumlah;

-- 3. HARUS KOSONG: total atau kembalian struk salah hitung
SELECT nomor, subtotal, diskon, total, bayar, kembalian FROM transaksi
WHERE total <> subtotal - diskon OR kembalian <> bayar - total;

-- 4. HARUS KOSONG: subtotal struk tidak sama dengan jumlah rinciannya
SELECT t.nomor, t.subtotal, SUM(d.subtotal) AS jumlah_rincian
FROM transaksi t JOIN detail_transaksi d ON d.transaksi_id = t.id
GROUP BY t.id, t.nomor, t.subtotal
HAVING t.subtotal <> jumlah_rincian;

-- 5. Daftar constraint yang terpasang
SELECT TABLE_NAME AS tabel, CONSTRAINT_NAME AS nama, CONSTRAINT_TYPE AS jenis
FROM information_schema.TABLE_CONSTRAINTS
WHERE TABLE_SCHEMA = 'inventaris_toko'
ORDER BY TABLE_NAME, CONSTRAINT_TYPE, CONSTRAINT_NAME;