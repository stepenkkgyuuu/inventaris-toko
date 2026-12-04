-- =====================================================================
-- inventaris.sql — Database Toko Maju Jaya (Pertemuan 12)
-- MySQL 8.0 / MariaDB 10.6 ke atas
-- Jalankan: mysql -u root < database\inventaris.sql
-- Skrip ini MENGHAPUS database inventaris_toko lalu membuatnya ulang.
-- =====================================================================

DROP DATABASE IF EXISTS inventaris_toko;
CREATE DATABASE inventaris_toko
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE inventaris_toko;

-- ---------------------------------------------------------------------
-- DDL: tabel induk dulu, baru tabel anak
-- ---------------------------------------------------------------------

CREATE TABLE kategori (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  kode       CHAR(3)      NOT NULL,
  nama       VARCHAR(50)  NOT NULL,
  keterangan TEXT         NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_kategori_kode (kode),
  UNIQUE KEY uk_kategori_nama (nama)
) ENGINE=InnoDB;

CREATE TABLE barang (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  kode        VARCHAR(10)   NOT NULL,
  nama        VARCHAR(100)  NOT NULL,
  kategori_id INT UNSIGNED  NOT NULL,
  harga       DECIMAL(12,2) NOT NULL,
  stok        INT           NOT NULL DEFAULT 0,
  satuan      VARCHAR(20)   NOT NULL DEFAULT 'pcs',
  dibuat_pada TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diubah_pada TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_barang_kode (kode),
  CONSTRAINT fk_barang_kategori FOREIGN KEY (kategori_id)
    REFERENCES kategori (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_barang_harga CHECK (harga > 0),
  CONSTRAINT ck_barang_stok CHECK (stok >= 0)
) ENGINE=InnoDB;

CREATE TABLE pelanggan (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  kode           VARCHAR(10)  NOT NULL,
  nama           VARCHAR(100) NOT NULL,
  telepon        VARCHAR(15)  NOT NULL,
  email          VARCHAR(100) NULL,
  alamat         VARCHAR(200) NULL,
  tanggal_daftar DATE         NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_pelanggan_kode (kode),
  UNIQUE KEY uk_pelanggan_telepon (telepon)
) ENGINE=InnoDB;

-- Kepala transaksi (satu baris per struk)
CREATE TABLE transaksi (
  id            INT UNSIGNED         NOT NULL AUTO_INCREMENT,
  nomor         VARCHAR(20)          NOT NULL,
  waktu         DATETIME             NOT NULL DEFAULT CURRENT_TIMESTAMP,
  pelanggan_id  INT UNSIGNED         NULL,          -- NULL = pelanggan umum
  metode        ENUM('tunai','qris') NOT NULL,
  subtotal      DECIMAL(12,2)        NOT NULL,
  persen_diskon TINYINT UNSIGNED     NOT NULL DEFAULT 0,
  diskon        DECIMAL(12,2)        NOT NULL DEFAULT 0,
  total         DECIMAL(12,2)        NOT NULL,
  bayar         DECIMAL(12,2)        NOT NULL,
  kembalian     DECIMAL(12,2)        NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_transaksi_nomor (nomor),
  CONSTRAINT fk_transaksi_pelanggan FOREIGN KEY (pelanggan_id)
    REFERENCES pelanggan (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT ck_transaksi_bayar CHECK (bayar >= total)
) ENGINE=InnoDB;

-- Rincian transaksi (satu baris per barang dalam struk)
CREATE TABLE detail_transaksi (
  id           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  transaksi_id INT UNSIGNED  NOT NULL,
  barang_id    INT UNSIGNED  NOT NULL,
  jumlah       INT           NOT NULL,
  harga        DECIMAL(12,2) NOT NULL,   -- harga SAAT transaksi
  subtotal     DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_detail_barang (transaksi_id, barang_id),
  CONSTRAINT fk_detail_transaksi FOREIGN KEY (transaksi_id)
    REFERENCES transaksi (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_detail_barang FOREIGN KEY (barang_id)
    REFERENCES barang (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_detail_jumlah CHECK (jumlah > 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- DML: data contoh (id ditulis eksplisit)
-- ---------------------------------------------------------------------

INSERT INTO kategori (id, kode, nama, keterangan) VALUES
  (1, 'ATK', 'Alat Tulis', 'Buku, pensil, spidol, dan perlengkapan sekolah'),
  (2, 'MKN', 'Makanan', 'Makanan kemasan siap saji'),
  (3, 'MNM', 'Minuman', 'Minuman kemasan dan sachet'),
  (4, 'KBR', 'Kebersihan', 'Sabun dan perlengkapan kebersihan'),
  (5, 'BMB', 'Bumbu Dapur', 'Belum ada barang; disiapkan untuk bulan depan');

INSERT INTO barang (id, kode, nama, kategori_id, harga, stok, satuan) VALUES
  (1, 'ATK-001', 'Buku Tulis 58 Lembar', 1, 5000, 120, 'pcs'),
  (2, 'ATK-002', 'Pensil 2B', 1, 3000, 0, 'pcs'),
  (3, 'ATK-003', 'Spidol Hitam', 1, 9000, 15, 'pcs'),
  (4, 'MKN-001', 'Mi Instan Goreng', 2, 3500, 200, 'bungkus'),
  (5, 'MKN-002', 'Roti Cokelat', 2, 8000, 0, 'pcs'),
  (6, 'MKN-003', 'Biskuit Kelapa', 2, 7500, 8, 'bungkus'),
  (7, 'MNM-001', 'Air Mineral 600 ml', 3, 4000, 48, 'botol'),
  (8, 'MNM-002', 'Teh Botol', 3, 6000, 5, 'botol'),
  (9, 'MNM-003', 'Kopi Sachet', 3, 2000, 90, 'sachet'),
  (10, 'KBR-001', 'Sabun Mandi', 4, 4500, 36, 'pcs'),
  (11, 'KBR-002', 'Pasta Gigi', 4, 12000, 3, 'tube'),
  (12, 'KBR-003', 'Sabun Cuci Piring', 4, 15000, 22, 'botol');

INSERT INTO pelanggan (id, kode, nama, telepon, email, alamat, tanggal_daftar) VALUES
  (1, 'PLG-001', 'Siti Rahmawati', '081234567801', 'siti.r@contoh.id', 'Jl. Melati No. 12, Bandung', '2026-01-10'),
  (2, 'PLG-002', 'Budi Santoso', '081234567802', NULL, 'Jl. Kenanga No. 3, Bandung', '2026-02-14'),
  (3, 'PLG-003', 'Dewi Lestari', '081234567803', 'dewi.l@contoh.id', 'Jl. Anggrek No. 7, Cimahi', '2026-03-01'),
  (4, 'PLG-004', 'Ahmad Fauzi', '081234567804', 'ahmad.f@contoh.id', 'Jl. Mawar No. 21, Bandung', '2026-04-18'),
  (5, 'PLG-005', 'Rina Wulandari', '081234567805', NULL, 'Jl. Dahlia No. 5, Cimahi', '2026-06-02'),
  (6, 'PLG-006', 'Joko Prasetyo', '081234567806', 'joko.p@contoh.id', 'Jl. Cempaka No. 9, Bandung', '2026-07-23'),
  (7, 'PLG-007', 'Maya Sari', '081234567807', NULL, 'Jl. Teratai No. 14, Sumedang', '2026-09-11'),
  (8, 'PLG-008', 'Hendra Gunawan', '081234567808', 'hendra.g@contoh.id', 'Jl. Flamboyan No. 2, Bandung', '2026-10-30');

INSERT INTO transaksi (id, nomor, waktu, pelanggan_id, metode, subtotal, persen_diskon, diskon, total, bayar, kembalian) VALUES
  (1, 'TRX-20261102-001', '2026-11-02 08:15:00', 1, 'tunai', 39000, 0, 0, 39000, 50000, 11000),
  (2, 'TRX-20261102-002', '2026-11-02 10:40:00', NULL, 'tunai', 14000, 0, 0, 14000, 20000, 6000),
  (3, 'TRX-20261103-001', '2026-11-03 09:05:00', 2, 'qris', 111000, 10, 11100, 99900, 99900, 0),
  (4, 'TRX-20261104-001', '2026-11-04 13:30:00', 3, 'tunai', 75500, 5, 3775, 71725, 100000, 28275),
  (5, 'TRX-20261105-001', '2026-11-05 16:20:00', NULL, 'qris', 34000, 0, 0, 34000, 34000, 0),
  (6, 'TRX-20261106-001', '2026-11-06 11:00:00', 1, 'tunai', 228000, 15, 34200, 193800, 250000, 56200),
  (7, 'TRX-20261109-001', '2026-11-09 08:50:00', 4, 'qris', 93000, 5, 4650, 88350, 88350, 0),
  (8, 'TRX-20261110-001', '2026-11-10 15:45:00', NULL, 'tunai', 8000, 0, 0, 8000, 10000, 2000),
  (9, 'TRX-20261112-001', '2026-11-12 09:30:00', 5, 'tunai', 115000, 10, 11500, 103500, 150000, 46500),
  (10, 'TRX-20261114-001', '2026-11-14 17:10:00', 2, 'qris', 102000, 10, 10200, 91800, 91800, 0);

INSERT INTO detail_transaksi (transaksi_id, barang_id, jumlah, harga, subtotal) VALUES
  (1, 1, 5, 5000, 25000),
  (1, 4, 4, 3500, 14000),
  (2, 7, 2, 4000, 8000),
  (2, 9, 3, 2000, 6000),
  (3, 12, 4, 15000, 60000),
  (3, 10, 6, 4500, 27000),
  (3, 11, 2, 12000, 24000),
  (4, 1, 10, 5000, 50000),
  (4, 3, 2, 9000, 18000),
  (4, 6, 1, 7500, 7500),
  (5, 8, 3, 6000, 18000),
  (5, 5, 2, 8000, 16000),
  (6, 4, 40, 3500, 140000),
  (6, 9, 20, 2000, 40000),
  (6, 7, 12, 4000, 48000),
  (7, 11, 3, 12000, 36000),
  (7, 10, 4, 4500, 18000),
  (7, 12, 2, 15000, 30000),
  (7, 3, 1, 9000, 9000),
  (8, 2, 2, 3000, 6000),
  (8, 9, 1, 2000, 2000),
  (9, 6, 6, 7500, 45000),
  (9, 7, 10, 4000, 40000),
  (9, 8, 5, 6000, 30000),
  (10, 1, 8, 5000, 40000),
  (10, 3, 3, 9000, 27000),
  (10, 4, 10, 3500, 35000);

-- Pemeriksaan cepat: jumlah baris per tabel
SELECT 'kategori' AS tabel, COUNT(*) AS baris FROM kategori
UNION ALL SELECT 'barang', COUNT(*) FROM barang
UNION ALL SELECT 'pelanggan', COUNT(*) FROM pelanggan
UNION ALL SELECT 'transaksi', COUNT(*) FROM transaksi
UNION ALL SELECT 'detail_transaksi', COUNT(*) FROM detail_transaksi;