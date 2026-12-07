-- =====================================================================
-- debug-query.sql — 10 query bermasalah dan perbaikannya (Pertemuan 13, Sesi 4)
-- Setiap nomor: SALAH lalu BENAR. Jalankan dengan --force.
-- =====================================================================
USE inventaris_toko;

-- D01. Jumlah barang per kategori beserta nama barangnya
SELECT kategori_id, nama, COUNT(*) AS jumlah FROM barang GROUP BY kategori_id;   -- SALAH
SELECT kategori_id, COUNT(*) AS jumlah FROM barang GROUP BY kategori_id;         -- BENAR

-- D02. Kategori dengan total stok di atas 100
SELECT kategori_id, SUM(stok) AS total FROM barang WHERE SUM(stok) > 100 GROUP BY kategori_id;   -- SALAH
SELECT kategori_id, SUM(stok) AS total FROM barang GROUP BY kategori_id HAVING SUM(stok) > 100; -- BENAR

-- D03. Pelanggan yang belum pernah bertransaksi
SELECT kode, nama FROM pelanggan WHERE id NOT IN (SELECT pelanggan_id FROM transaksi);   -- SALAH
SELECT p.kode, p.nama FROM pelanggan p
WHERE NOT EXISTS (SELECT 1 FROM transaksi t WHERE t.pelanggan_id = p.id);               -- BENAR

-- D04. Semua kategori beserta barang yang stoknya masih ada (kategori kosong tetap tampil)
SELECT k.nama AS kategori, b.nama AS barang FROM kategori k
LEFT JOIN barang b ON b.kategori_id = k.id WHERE b.stok > 0 ORDER BY k.nama, b.nama;     -- SALAH
SELECT k.nama AS kategori, b.nama AS barang FROM kategori k
LEFT JOIN barang b ON b.kategori_id = k.id AND b.stok > 0 ORDER BY k.nama, b.nama;       -- BENAR

-- D05. Daftar barang dengan nama kategori
SELECT id, nama, nama FROM barang b INNER JOIN kategori k ON k.id = b.kategori_id;       -- SALAH
SELECT b.id, b.nama, k.nama AS kategori FROM barang b
INNER JOIN kategori k ON k.id = b.kategori_id ORDER BY b.id;                             -- BENAR

-- D06. Jumlah barang di setiap kategori, termasuk yang kosong
SELECT k.nama, COUNT(*) AS jumlah FROM kategori k
LEFT JOIN barang b ON b.kategori_id = k.id GROUP BY k.id, k.nama ORDER BY k.id;          -- SALAH
SELECT k.nama, COUNT(b.id) AS jumlah FROM kategori k
LEFT JOIN barang b ON b.kategori_id = k.id GROUP BY k.id, k.nama ORDER BY k.id;          -- BENAR

-- D07. Barang yang namanya mengandung "sabun"
SELECT kode, nama FROM barang WHERE nama LIKE 'sabun';       -- SALAH
SELECT kode, nama FROM barang WHERE nama LIKE '%sabun%';     -- BENAR

-- D08. Barang Makanan atau Minuman yang stoknya di bawah 10
SELECT kode, nama, stok FROM barang WHERE kategori_id = 2 OR kategori_id = 3 AND stok < 10;     -- SALAH
SELECT kode, nama, stok FROM barang WHERE (kategori_id = 2 OR kategori_id = 3) AND stok < 10;   -- BENAR

-- D09. Transaksi tanggal 2 November 2026
SELECT nomor, total FROM transaksi WHERE waktu = '2026-11-02';                                   -- SALAH
SELECT nomor, total FROM transaksi WHERE waktu >= '2026-11-02' AND waktu < '2026-11-03';         -- BENAR

-- D10. Total penjualan ke pelanggan umum
SELECT SUM(total) AS penjualan_umum FROM transaksi WHERE pelanggan_id = NULL;     -- SALAH
SELECT SUM(total) AS penjualan_umum FROM transaksi WHERE pelanggan_id IS NULL;    -- BENAR