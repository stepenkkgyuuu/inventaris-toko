USE inventaris_toko;

-- 1. DDL: tambah kolom (semua baris otomatis berisi 5)
ALTER TABLE barang ADD COLUMN stok_minimum INT NOT NULL DEFAULT 5;
SELECT kode, nama, stok_minimum FROM barang;

-- 2-4. Lihat dulu, ubah, lalu lihat lagi (barang kategori Makanan, id 2)
SELECT kode, nama, stok_minimum FROM barang WHERE kategori_id = 2;
UPDATE barang SET stok_minimum = 10 WHERE kategori_id = 2;
SELECT kode, nama, stok_minimum FROM barang WHERE kategori_id = 2;

-- 5-6. Ganti nama kolom lalu kembalikan
ALTER TABLE barang RENAME COLUMN satuan TO unit;
DESCRIBE barang;
ALTER TABLE barang RENAME COLUMN unit TO satuan;
DESCRIBE barang;

-- 7-8. Tambah barang baru dan ambil id-nya
INSERT INTO barang (kode, nama, kategori_id, harga, stok, satuan)
VALUES ('ATK-004', 'Penggaris 30 cm', 1, 6000, 10, 'pcs');
SELECT LAST_INSERT_ID() AS id_baru;

-- 9-11. Ubah harga, tambah stok Pensil 2B, cek hasilnya
UPDATE barang SET harga = 7500 WHERE kode = 'ATK-004';
UPDATE barang SET stok = stok + 24 WHERE nama = 'Pensil 2B';
SELECT kode, nama, harga, stok FROM barang WHERE nama IN ('Pensil 2B', 'Penggaris 30 cm');

-- 12. Hapus barang latihan
DELETE FROM barang WHERE kode = 'ATK-004';
SELECT COUNT(*) AS jumlah_barang FROM barang;

-- 13. Safe update mode
SET SQL_SAFE_UPDATES = 1;
UPDATE barang SET satuan = 'pcs';
SET SQL_SAFE_UPDATES = 0;

-- 14. Buang kolom latihan
ALTER TABLE barang DROP COLUMN stok_minimum;
DESCRIBE barang;