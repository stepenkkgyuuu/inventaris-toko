// lib/repo-kategori.js — akses data kategori di MySQL (Pertemuan 15). HANYA untuk kode server.
import { pool } from "./db.js";

/**
 * @typedef {object} Kategori
 * @property {number} id
 * @property {string} kode 3 huruf besar, mis. "ATK"
 * @property {string} nama
 * @property {string | null} keterangan
 * @property {number} jumlah_barang Banyaknya jenis barang di kategori ini
 * @property {number} total_stok Jumlah sisa stok seluruh barang di kategori ini
 * @property {number} total_harga Total nilai harga seluruh stok barang di kategori ini (harga * stok)
 */

/**
 * Semua kategori beserta jumlah barang, total sisa stok, dan total harganya
 * (LEFT JOIN + COALESCE: kategori kosong tetap muncul, dihitung 0).
 * @returns {Promise<Kategori[]>} Daftar kategori urut nama
 */
export async function ambilSemuaKategori() {
  const [baris] = await pool.query(
    `SELECT k.id, k.kode, k.nama, k.keterangan,
            COUNT(b.id) AS jumlah_barang,
            CAST(COALESCE(SUM(b.stok), 0) AS UNSIGNED) AS total_stok,
            CAST(COALESCE(SUM(b.harga * b.stok), 0) AS UNSIGNED) AS total_harga
     FROM kategori k LEFT JOIN barang b ON b.kategori_id = k.id
     GROUP BY k.id, k.kode, k.nama, k.keterangan
     ORDER BY k.nama`,
  );
  return baris;
}

/**
 * Satu kategori menurut id.
 * @param {unknown} id Id kategori
 * @returns {Promise<Kategori | null>} Kategori, atau null
 */
export async function ambilKategori(id) {
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) return null;
  const [baris] = await pool.execute(
    `SELECT k.id, k.kode, k.nama, k.keterangan,
            COUNT(b.id) AS jumlah_barang,
            CAST(COALESCE(SUM(b.stok), 0) AS UNSIGNED) AS total_stok,
            CAST(COALESCE(SUM(b.harga * b.stok), 0) AS UNSIGNED) AS total_harga
     FROM kategori k LEFT JOIN barang b ON b.kategori_id = k.id
     WHERE k.id = ?
     GROUP BY k.id, k.kode, k.nama, k.keterangan`,
    [n],
  );
  return baris[0] ?? null;
}

/**
 * Simpan kategori baru. Kode atau nama ganda ditolak database (ER_DUP_ENTRY).
 * @param {{kode: string, nama: string, keterangan: string}} data Data tervalidasi
 * @returns {Promise<Kategori>} Kategori baru
 */
export async function simpanKategoriBaru(data) {
  const [hasil] = await pool.execute(
    `INSERT INTO kategori (kode, nama, keterangan) VALUES (?, ?, ?)`,
    [
      data.kode,
      data.nama,
      data.keterangan || null, // teks kosong disimpan sebagai NULL
    ],
  );
  return ambilKategori(hasil.insertId);
}

/**
 * Ubah kategori. Mengganti nama tidak mengubah barang: barang menyimpan kategori_id, bukan nama.
 * @param {unknown} id Id kategori
 * @param {{kode: string, nama: string, keterangan: string}} data Data tervalidasi
 * @returns {Promise<Kategori | null>} Kategori setelah diubah, atau null bila id tidak ada
 */
export async function perbaruiKategori(id, data) {
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) return null;
  const [hasil] = await pool.execute(
    `UPDATE kategori SET kode = ?, nama = ?, keterangan = ? WHERE id = ?`,
    [data.kode, data.nama, data.keterangan || null, n],
  );
  return hasil.affectedRows === 0 ? null : ambilKategori(n);
}

/**
 * Hapus kategori. Kategori yang masih punya barang ditolak database (ER_ROW_IS_REFERENCED_2).
 * @param {unknown} id Id kategori
 * @returns {Promise<boolean>} true bila terhapus
 */
export async function hapusKategoriById(id) {
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) return false;
  const [hasil] = await pool.execute(`DELETE FROM kategori WHERE id = ?`, [n]);
  return hasil.affectedRows > 0;
}