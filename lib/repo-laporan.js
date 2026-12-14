// lib/repo-laporan.js — query laporan dari database/laporan.sql (Pertemuan 13) untuk halaman admin (Pertemuan 16).
import { pool } from "./db.js";

/**
 * Ringkasan persediaan (L05) dan penjualan keseluruhan.
 * @returns {Promise<{jenis_barang: number, total_unit: number, nilai_persediaan: number, habis: number, menipis: number, transaksi: number, penjualan: number}>} Angka ringkasan
 */
export async function ambilRingkasan() {
  const [[stok]] = await pool.query(
    `SELECT COUNT(*) AS jenis_barang, COALESCE(SUM(stok), 0) AS total_unit,
            COALESCE(SUM(harga * stok), 0) AS nilai_persediaan,
            SUM(stok = 0) AS habis, SUM(stok BETWEEN 1 AND 9) AS menipis
     FROM barang`,
  );
  const [[jual]] = await pool.query(
    `SELECT COUNT(*) AS transaksi, COALESCE(SUM(total), 0) AS penjualan FROM transaksi`,
  );
  return {
    ...stok,
    habis: Number(stok.habis ?? 0),
    menipis: Number(stok.menipis ?? 0),
    ...jual,
  };
}

/**
 * Barang habis dan hampir habis (L01 + stok 0), urut stok lalu nama.
 * @returns {Promise<{id: number, kode: string, nama: string, stok: number}[]>} Barang dengan stok di bawah 10
 */
export async function ambilStokMenipis() {
  const [baris] = await pool.query(`SELECT id, kode, nama, stok FROM barang WHERE stok < 10 ORDER BY stok, nama`);
  return baris;
}

/**
 * Penjualan per hari (L08, lewat VIEW v_penjualan_harian dari objek.sql).
 * @returns {Promise<{tanggal: string, transaksi: number, penjualan: number}[]>} Satu baris per tanggal
 */
export async function ambilPenjualanHarian() {
  const [baris] = await pool.query(`SELECT tanggal, transaksi, penjualan FROM v_penjualan_harian ORDER BY tanggal`);
  return baris;
}

/**
 * Penjualan per bulan dan metode (L09).
 * @returns {Promise<{bulan: string, metode: string, transaksi: number, penjualan: number}[]>} Satu baris per bulan dan metode
 */
export async function ambilPenjualanBulanan() {
  const [baris] = await pool.query(
    `SELECT DATE_FORMAT(waktu, '%Y-%m') AS bulan, metode, COUNT(*) AS transaksi, SUM(total) AS penjualan
     FROM transaksi GROUP BY bulan, metode ORDER BY bulan, metode`,
  );
  return baris;
}

/**
 * Lima barang terlaris menurut unit terjual (L14).
 * @returns {Promise<{kode: string, nama: string, unit_terjual: number, pendapatan: number}[]>} Lima baris teratas
 */
export async function ambilTerlaris() {
  const [baris] = await pool.query(
    `SELECT b.kode, b.nama, SUM(d.jumlah) AS unit_terjual, SUM(d.subtotal) AS pendapatan
     FROM detail_transaksi d INNER JOIN barang b ON b.id = d.barang_id
     GROUP BY b.id, b.kode, b.nama ORDER BY unit_terjual DESC, b.nama LIMIT 5`,
  );
  return baris;
}

/**
 * Pendapatan kotor per kategori (L15).
 * @returns {Promise<{kategori: string, unit: number, pendapatan_kotor: number}[]>} Satu baris per kategori yang pernah terjual
 */
export async function ambilPendapatanKategori() {
  const [baris] = await pool.query(
    `SELECT k.nama AS kategori, SUM(d.jumlah) AS unit, SUM(d.subtotal) AS pendapatan_kotor
     FROM detail_transaksi d
     INNER JOIN barang b ON b.id = d.barang_id
     INNER JOIN kategori k ON k.id = b.kategori_id
     GROUP BY k.id, k.nama ORDER BY pendapatan_kotor DESC`,
  );
  return baris;
}

/**
 * Riwayat transaksi terbaru dengan nama pelanggan (L13), berhalaman.
 * @param {{halaman?: number, ukuran?: number}} [opsi] Halaman dan ukuran halaman
 * @returns {Promise<{daftar: object[], total: number, halaman: number, jumlahHalaman: number}>} Satu halaman riwayat
 */
export async function ambilRiwayat({ halaman = 1, ukuran = 10 } = {}) {
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM transaksi`);
  const jumlahHalaman = Math.max(1, Math.ceil(total / ukuran));
  const hal = Math.min(Math.max(1, Math.trunc(halaman) || 1), jumlahHalaman);
  const [daftar] = await pool.execute(
    `SELECT t.id, t.nomor, t.waktu, COALESCE(p.nama, 'Umum') AS pelanggan, t.metode, t.total
     FROM transaksi t LEFT JOIN pelanggan p ON p.id = t.pelanggan_id
     ORDER BY t.waktu DESC, t.id DESC LIMIT ? OFFSET ?`,
    [ukuran, (hal - 1) * ukuran],
  );
  return { daftar, total, halaman: hal, jumlahHalaman };
}

/**
 * Struk lengkap satu transaksi (L12).
 * @param {string} nomor Nomor struk, mis. "TRX-20261103-001"
 * @returns {Promise<object|null>} Kepala struk beserta item, atau null
 */
export async function ambilStruk(nomor) {
  const [[kepala]] = await pool.execute(
    `SELECT t.id, t.nomor, t.waktu, COALESCE(p.nama, 'Umum') AS pelanggan, t.metode,
            t.subtotal, t.persen_diskon AS persen, t.diskon, t.total, t.bayar, t.kembalian
     FROM transaksi t LEFT JOIN pelanggan p ON p.id = t.pelanggan_id WHERE t.nomor = ?`,
    [String(nomor)],
  );
  if (!kepala) return null;
  const [item] = await pool.execute(
    `SELECT b.id, b.kode, b.nama, d.jumlah, d.harga, d.subtotal
     FROM detail_transaksi d INNER JOIN barang b ON b.id = d.barang_id
     WHERE d.transaksi_id = ? ORDER BY b.nama`,
    [kepala.id],
  );
  return { ...kepala, item };
}

/**
 * Daftar pelanggan terdaftar untuk pilihan di kasir.
 * @returns {Promise<{id: number, kode: string, nama: string}[]>} Pelanggan urut nama
 */
export async function ambilPelangganRingkas() {
  const [baris] = await pool.query(`SELECT id, kode, nama FROM pelanggan ORDER BY nama`);
  return baris;
}