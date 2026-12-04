-- =====================================================================
-- objek.sql — VIEW dan INDEX (Pertemuan 13, Sesi 2)
-- Jalankan SETELAH inventaris.sql
-- =====================================================================
USE inventaris_toko;

-- VIEW = query yang disimpan dengan nama dan dipakai seperti tabel.
-- v_barang_lengkap dipakai halaman admin di P15 agar JOIN tidak ditulis berulang.
CREATE OR REPLACE VIEW v_barang_lengkap AS
SELECT b.id, b.kode, b.nama, b.kategori_id, k.nama AS kategori,
       b.harga, b.stok, b.satuan, b.harga * b.stok AS nilai_persediaan
FROM barang b
INNER JOIN kategori k ON k.id = b.kategori_id;

-- v_penjualan_harian dipakai halaman laporan di P16.
CREATE OR REPLACE VIEW v_penjualan_harian AS
SELECT DATE(waktu) AS tanggal, COUNT(*) AS transaksi, SUM(total) AS penjualan
FROM transaksi
GROUP BY DATE(waktu);

SELECT kode, nama, kategori, stok FROM v_barang_lengkap WHERE stok < 10 ORDER BY stok, nama;
SELECT * FROM v_penjualan_harian WHERE penjualan >= 90000 ORDER BY tanggal;

-- INDEX = struktur bantu agar pencarian pada kolom tertentu tidak membaca seluruh tabel.
-- PRIMARY KEY, UNIQUE, dan FOREIGN KEY sudah otomatis punya index.
CREATE INDEX idx_barang_nama ON barang (nama);
CREATE INDEX idx_transaksi_waktu ON transaksi (waktu);
SHOW INDEX FROM barang;

-- EXPLAIN menunjukkan rencana MySQL: kolom "key" = index yang dipakai,
-- "rows" = perkiraan baris dibaca.
EXPLAIN SELECT kode, nama FROM barang WHERE kode = 'KBR-002';
EXPLAIN SELECT kode, nama FROM barang WHERE nama LIKE 'Sabun%';
EXPLAIN SELECT kode, nama FROM barang WHERE nama LIKE '%sabun%';