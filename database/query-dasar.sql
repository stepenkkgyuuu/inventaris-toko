-- query-dasar.sql — Pertemuan 12: dari kalimat ke query
USE inventaris_toko;

-- Q1. Tampilkan kode, nama, dan harga semua barang.
SELECT kode, nama, harga FROM barang;

-- Q2. Tampilkan barang yang stoknya habis.
SELECT kode, nama, stok FROM barang WHERE stok = 0;

-- Q3. Tampilkan barang dengan stok kurang dari 10, termasuk yang habis,
--     urut dari stok paling sedikit.
SELECT kode, nama, stok FROM barang WHERE stok < 10 ORDER BY stok ASC, nama ASC;

-- Q4. Tampilkan barang kategori Minuman (kategori_id 3) yang harganya di atas 3.000.
SELECT kode, nama, harga FROM barang WHERE kategori_id = 3 AND harga > 3000;