-- =====================================================================
-- laporan.sql — 20 query laporan Toko Maju Jaya (Pertemuan 13)
-- Database: inventaris_toko (jalankan inventaris.sql dulu)
-- Setiap query: pertanyaan, penjelasan singkat, dan halaman yang memakainya.
-- =====================================================================
USE inventaris_toko;

-- ---------------------------------------------------------------------
-- A. Penyaringan dan pengurutan
-- ---------------------------------------------------------------------

-- L01. Barang hampir habis: stok 1 sampai 9 (yang 0 sudah masuk laporan "habis").
--      BETWEEN mencakup kedua batas. Dipakai: dasbor admin (P16).
SELECT kode, nama, stok
FROM barang
WHERE stok BETWEEN 1 AND 9
ORDER BY stok, nama;

-- L02. Barang yang namanya mengandung kata "sabun", tanpa peduli huruf besar/kecil.
--      % = nol atau lebih karakter. Collation utf8mb4_unicode_ci tidak membedakan
--      huruf besar/kecil. Dipakai: pencarian katalog dan admin (P15).
SELECT kode, nama, harga
FROM barang
WHERE nama LIKE '%sabun%'
ORDER BY nama;

-- L03. Barang berharga 3.000 sampai 8.000 dari kategori Makanan atau Minuman.
--      IN menggantikan OR berulang. Tanda kurung penting bila mencampur AND dan OR.
SELECT kode, nama, kategori_id, harga
FROM barang
WHERE harga BETWEEN 3000 AND 8000
  AND kategori_id IN (2, 3)
ORDER BY harga DESC, nama;

-- L04. Halaman 2 daftar barang, 5 barang per halaman, urut nama.
--      OFFSET = (halaman - 1) * ukuran. Dipakai: pagination server di P15.
SELECT id, kode, nama
FROM barang
ORDER BY nama
LIMIT 5 OFFSET 5;

-- ---------------------------------------------------------------------
-- B. Agregasi dan pengelompokan
-- ---------------------------------------------------------------------

-- L05. Ringkasan persediaan: jumlah jenis barang, total unit, nilai persediaan,
--      harga termurah, termahal, dan rata-rata. Dipakai: dasbor admin.
SELECT COUNT(*)              AS jenis_barang,
       SUM(stok)             AS total_unit,
       SUM(harga * stok)     AS nilai_persediaan,
       MIN(harga)            AS termurah,
       MAX(harga)            AS termahal,
       ROUND(AVG(harga), 2)  AS rata_rata_harga
FROM barang;

-- L06. Stok dan nilai persediaan per kategori, termasuk kategori yang belum punya barang.
--      LEFT JOIN mempertahankan semua kategori; COUNT(b.id) menghitung 0 untuk
--      Bumbu Dapur, COALESCE mengganti NULL dengan 0. Dipakai: halaman laporan (P16).
SELECT k.nama                             AS kategori,
       COUNT(b.id)                        AS jenis_barang,
       COALESCE(SUM(b.stok), 0)           AS total_stok,
       COALESCE(SUM(b.harga * b.stok), 0) AS nilai_persediaan
FROM kategori k
LEFT JOIN barang b ON b.kategori_id = k.id
GROUP BY k.id, k.nama
ORDER BY nilai_persediaan DESC;

-- L07. Kategori yang punya lebih dari 2 barang dengan stok di bawah 50.
--      WHERE menyaring BARIS sebelum dikelompokkan; HAVING menyaring KELOMPOK sesudahnya.
SELECT kategori_id, COUNT(*) AS barang_stok_rendah
FROM barang
WHERE stok < 50
GROUP BY kategori_id
HAVING COUNT(*) > 2;

-- L08. Penjualan per hari: jumlah transaksi, total penjualan, rata-rata per transaksi.
--      DATE() memotong jam dari DATETIME. Dipakai: halaman laporan (P16).
SELECT DATE(waktu)           AS tanggal,
       COUNT(*)              AS transaksi,
       SUM(total)            AS penjualan,
       ROUND(AVG(total), 2)  AS rata_rata
FROM transaksi
GROUP BY DATE(waktu)
ORDER BY tanggal;

-- L09. Penjualan per bulan dan metode pembayaran.
--      ORDER BY kolom ENUM mengikuti urutan definisi ('tunai','qris'), bukan abjad.
--      DATE_FORMAT(waktu, '%Y-%m') menghasilkan '2026-11'.
SELECT DATE_FORMAT(waktu, '%Y-%m') AS bulan,
       metode,
       COUNT(*)                    AS transaksi,
       SUM(total)                  AS penjualan
FROM transaksi
GROUP BY bulan, metode
ORDER BY bulan, metode;

-- ---------------------------------------------------------------------
-- C. JOIN
-- ---------------------------------------------------------------------

-- L10. Daftar barang dengan nama kategorinya.
--      INNER JOIN: hanya pasangan yang cocok. Dipakai: tabel /admin/barang (P15).
SELECT b.kode, b.nama, k.nama AS kategori, b.harga, b.stok
FROM barang b
INNER JOIN kategori k ON k.id = b.kategori_id
ORDER BY k.nama, b.nama;

-- L11. Kategori yang belum punya barang.
--      Pola "anti-join": LEFT JOIN lalu ambil baris yang pasangannya NULL.
SELECT k.kode, k.nama
FROM kategori k
LEFT JOIN barang b ON b.kategori_id = k.id
WHERE b.id IS NULL;

-- L12. Struk lengkap TRX-20261103-001: kepala, pelanggan, dan rincian barang.
--      Empat tabel digabung. Dipakai: halaman detail transaksi (P16).
SELECT t.nomor, t.waktu, p.nama AS pelanggan, b.kode, b.nama AS barang,
       d.jumlah, d.harga, d.subtotal
FROM transaksi t
LEFT JOIN pelanggan p ON p.id = t.pelanggan_id
INNER JOIN detail_transaksi d ON d.transaksi_id = t.id
INNER JOIN barang b ON b.id = d.barang_id
WHERE t.nomor = 'TRX-20261103-001'
ORDER BY b.nama;

-- L13. Riwayat transaksi terbaru dengan nama pelanggan; pembeli tanpa data tampil "Umum".
--      LEFT JOIN agar transaksi pelanggan umum (pelanggan_id NULL) tidak hilang.
--      Dipakai: halaman riwayat (P16).
SELECT t.nomor, t.waktu, COALESCE(p.nama, 'Umum') AS pelanggan, t.metode, t.total
FROM transaksi t
LEFT JOIN pelanggan p ON p.id = t.pelanggan_id
ORDER BY t.waktu DESC
LIMIT 5;

-- L14. Lima barang terlaris menurut jumlah unit terjual.
SELECT b.kode, b.nama, SUM(d.jumlah) AS unit_terjual, SUM(d.subtotal) AS pendapatan
FROM detail_transaksi d
INNER JOIN barang b ON b.id = d.barang_id
GROUP BY b.id, b.kode, b.nama
ORDER BY unit_terjual DESC, b.nama
LIMIT 5;

-- L15. Pendapatan kotor per kategori (sebelum diskon), dari rincian transaksi.
SELECT k.nama AS kategori, SUM(d.jumlah) AS unit, SUM(d.subtotal) AS pendapatan_kotor
FROM detail_transaksi d
INNER JOIN barang b   ON b.id = d.barang_id
INNER JOIN kategori k ON k.id = b.kategori_id
GROUP BY k.id, k.nama
ORDER BY pendapatan_kotor DESC;

-- L16. Pelanggan dengan pembelian terbanyak: jumlah transaksi dan total belanja,
--      hanya yang belanjanya minimal 100.000.
SELECT p.kode, p.nama, COUNT(t.id) AS transaksi, SUM(t.total) AS total_belanja
FROM pelanggan p
INNER JOIN transaksi t ON t.pelanggan_id = p.id
GROUP BY p.id, p.kode, p.nama
HAVING SUM(t.total) >= 100000
ORDER BY total_belanja DESC;

-- ---------------------------------------------------------------------
-- D. Subquery
-- ---------------------------------------------------------------------

-- L17. Barang yang harganya di atas rata-rata harga semua barang.
--      Subquery skalar: menghasilkan satu nilai.
SELECT kode, nama, harga
FROM barang
WHERE harga > (SELECT AVG(harga) FROM barang)
ORDER BY harga DESC;

-- L18. Barang yang tidak terjual sama sekali sejak 8 November 2026 (bahan keputusan promosi).
--      NOT EXISTS dengan subquery berkorelasi: untuk setiap barang, cari penjualan
--      sejak tanggal itu.
SELECT b.kode, b.nama, b.stok
FROM barang b
WHERE NOT EXISTS (
  SELECT 1
  FROM detail_transaksi d
  INNER JOIN transaksi t ON t.id = d.transaksi_id
  WHERE d.barang_id = b.id
    AND t.waktu >= '2026-11-08'
);

-- L19. Pelanggan yang belum pernah bertransaksi.
--      PERHATIAN: "id NOT IN (SELECT pelanggan_id FROM transaksi)" menghasilkan KOSONG,
--      karena subquery berisi NULL (pelanggan umum). Saring NULL-nya, atau pakai NOT EXISTS.
SELECT kode, nama, tanggal_daftar
FROM pelanggan
WHERE id NOT IN (SELECT pelanggan_id FROM transaksi WHERE pelanggan_id IS NOT NULL)
ORDER BY kode;

-- L20. Transaksi dengan total terbesar untuk setiap metode pembayaran.
--      Subquery berkorelasi: subquery dihitung ulang untuk setiap baris luar.
SELECT t.metode, t.nomor, t.total
FROM transaksi t
WHERE t.total = (SELECT MAX(t2.total) FROM transaksi t2 WHERE t2.metode = t.metode)
ORDER BY t.metode;

-- L21. Penjualan per pelanggan per minggu (YEARWEEK mode 1: minggu mulai Senin).
SELECT YEARWEEK(t.waktu, 1) AS minggu,
       p.nama               AS pelanggan,
       COUNT(*)             AS transaksi,
       SUM(t.total)         AS total_belanja
FROM transaksi t
INNER JOIN pelanggan p ON p.id = t.pelanggan_id
GROUP BY YEARWEEK(t.waktu, 1), p.id, p.nama
ORDER BY minggu, p.nama;

-- L22. Persentase kontribusi tiap kategori terhadap pendapatan kotor.
--      Subquery skalar menghitung total keseluruhan sekali, dipakai di setiap baris.
SELECT k.nama AS kategori,
       SUM(d.subtotal) AS pendapatan_kotor,
       ROUND(SUM(d.subtotal) * 100 / (SELECT SUM(subtotal) FROM detail_transaksi), 2) AS persen
FROM detail_transaksi d
INNER JOIN barang b   ON b.id = d.barang_id
INNER JOIN kategori k ON k.id = b.kategori_id
GROUP BY k.id, k.nama
ORDER BY pendapatan_kotor DESC;