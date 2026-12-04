-- =====================================================================
-- transaksi-penjualan.sql — Transaksi database pada kasus penjualan (Pertemuan 13)
-- Jalankan: mysql -u root -t --force < database\transaksi-penjualan.sql
-- (--force: lanjut walau ada perintah yang gagal, agar ROLLBACK di skenario 2 ikut jalan)
-- =====================================================================
USE inventaris_toko;

-- Skenario 1: penjualan berhasil, semua langkah tersimpan bersama (COMMIT)
-- Maya Sari membeli 2 Teh Botol (stok 5) dan 3 Kopi Sachet (stok 90), bayar QRIS.
START TRANSACTION;
INSERT INTO transaksi (nomor, waktu, pelanggan_id, metode, subtotal, persen_diskon, diskon, total, bayar, kembalian)
VALUES ('TRX-20261118-001', '2026-11-18 10:00:00', 7, 'qris', 18000, 0, 0, 18000, 18000, 0);
SET @trx = LAST_INSERT_ID();
INSERT INTO detail_transaksi (transaksi_id, barang_id, jumlah, harga, subtotal) VALUES
  (@trx, 8, 2, 6000, 12000),
  (@trx, 9, 3, 2000, 6000);
UPDATE barang SET stok = stok - 2 WHERE id = 8;
UPDATE barang SET stok = stok - 3 WHERE id = 9;
COMMIT;
SELECT id, nama, stok FROM barang WHERE id IN (8, 9);

-- Skenario 2: stok tidak cukup, CHECK menolak, semua langkah dibatalkan (ROLLBACK)
-- Pembeli umum ingin 10 Pasta Gigi, padahal stoknya 3.
START TRANSACTION;
INSERT INTO transaksi (nomor, waktu, pelanggan_id, metode, subtotal, persen_diskon, diskon, total, bayar, kembalian)
VALUES ('TRX-20261118-002', '2026-11-18 10:05:00', NULL, 'tunai', 120000, 10, 12000, 108000, 110000, 2000);
SET @trx = LAST_INSERT_ID();
INSERT INTO detail_transaksi (transaksi_id, barang_id, jumlah, harga, subtotal)
VALUES (@trx, 11, 10, 12000, 120000);
UPDATE barang SET stok = stok - 10 WHERE id = 11;       -- gagal: stok menjadi -7
ROLLBACK;
SELECT nomor FROM transaksi WHERE nomor LIKE 'TRX-20261118%';
SELECT id, nama, stok FROM barang WHERE id = 11;

-- Skenario 3: TANPA transaksi (autocommit), struk tersimpan walau stok gagal dikurangi
INSERT INTO transaksi (nomor, waktu, pelanggan_id, metode, subtotal, persen_diskon, diskon, total, bayar, kembalian)
VALUES ('TRX-20261118-003', '2026-11-18 10:10:00', NULL, 'tunai', 120000, 10, 12000, 108000, 110000, 2000);
UPDATE barang SET stok = stok - 10 WHERE id = 11;       -- gagal, tetapi INSERT di atas sudah permanen
SELECT nomor, total FROM transaksi WHERE nomor LIKE 'TRX-20261118%';

-- Skenario 4: penjaga tanpa mengandalkan galat: WHERE stok >= jumlah, lalu periksa baris yang berubah
START TRANSACTION;
UPDATE barang SET stok = stok - 10 WHERE id = 11 AND stok >= 10;
SELECT ROW_COUNT() AS baris_berubah;                    -- 0 -> aplikasi memanggil ROLLBACK
ROLLBACK;

-- Bersihkan struk yatim dari skenario 3
DELETE FROM transaksi WHERE nomor = 'TRX-20261118-003';