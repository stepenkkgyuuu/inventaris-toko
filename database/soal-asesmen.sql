-- =====================================================================
-- soal-asesmen.sql — Soal SQL gaya asesmen (Pertemuan 13, Sesi 4)
-- Jalankan setelah inventaris.sql dan objek.sql.
-- =====================================================================
USE inventaris_toko;

-- S1. Nama kategori dan jumlah barang yang stoknya habis, hanya kategori yang punya barang habis.
SELECT k.nama AS kategori, COUNT(*) AS barang_habis
FROM barang b
INNER JOIN kategori k ON k.id = b.kategori_id
WHERE b.stok = 0
GROUP BY k.id, k.nama
ORDER BY k.nama;

-- S2. Tiga pelanggan dengan rata-rata belanja per transaksi tertinggi.
SELECT p.nama, COUNT(t.id) AS transaksi, ROUND(AVG(t.total), 2) AS rata_rata_belanja
FROM pelanggan p
INNER JOIN transaksi t ON t.pelanggan_id = p.id
GROUP BY p.id, p.nama
ORDER BY rata_rata_belanja DESC
LIMIT 3;

-- S3. Transaksi yang berisi lebih dari 2 jenis barang: nomor, pelanggan ("Umum" bila kosong),
--     jumlah jenis barang, dan total.
SELECT t.nomor, COALESCE(p.nama, 'Umum') AS pelanggan, COUNT(d.id) AS jenis_barang, t.total
FROM transaksi t
LEFT JOIN pelanggan p ON p.id = t.pelanggan_id
INNER JOIN detail_transaksi d ON d.transaksi_id = t.id
GROUP BY t.id, t.nomor, p.nama, t.total
HAVING COUNT(d.id) > 2
ORDER BY t.nomor;

-- S4. VIEW v_stok_menipis: kode, nama, nama kategori, stok, untuk stok di bawah 10.
CREATE OR REPLACE VIEW v_stok_menipis AS
SELECT b.kode, b.nama, k.nama AS kategori, b.stok
FROM barang b
INNER JOIN kategori k ON k.id = b.kategori_id
WHERE b.stok < 10;
SELECT * FROM v_stok_menipis ORDER BY stok, nama;

-- S5. Jumlah transaksi dan total diskon per metode pembayaran.
SELECT metode, COUNT(*) AS transaksi, SUM(diskon) AS total_diskon
FROM transaksi
GROUP BY metode;

-- S6. Penjualan Dewi Lestari (id 3): 1 Spidol Hitam (id 3) dan 2 Buku Tulis (id 1), tunai, bayar 30.000.
--     Subtotal 9.000 + 10.000 = 19.000, tanpa diskon, kembalian 11.000. Stok dijaga dengan WHERE.
START TRANSACTION;
INSERT INTO transaksi (nomor, waktu, pelanggan_id, metode, subtotal, persen_diskon, diskon, total, bayar, kembalian)
VALUES ('TRX-20261118-010', '2026-11-18 14:00:00', 3, 'tunai', 19000, 0, 0, 19000, 30000, 11000);
SET @trx = LAST_INSERT_ID();
INSERT INTO detail_transaksi (transaksi_id, barang_id, jumlah, harga, subtotal) VALUES
  (@trx, 3, 1, 9000, 9000),
  (@trx, 1, 2, 5000, 10000);
UPDATE barang SET stok = stok - 1 WHERE id = 3 AND stok >= 1;
SELECT ROW_COUNT() AS spidol_berubah;      -- harus 1
UPDATE barang SET stok = stok - 2 WHERE id = 1 AND stok >= 2;
SELECT ROW_COUNT() AS buku_berubah;        -- harus 1
COMMIT;
SELECT id, nama, stok FROM barang WHERE id IN (1, 3);