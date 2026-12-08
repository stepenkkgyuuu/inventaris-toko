// lib/repo-barang.js — akses data barang di MySQL. HANYA untuk kode server
// (Server Component, Server Action, Route Handler).
// Semua nilai dari pengguna dikirim sebagai parameter (?), TIDAK PERNAH ditempel ke teks SQL.
import { pool } from "./db.js";

/** Kolom yang dikirim ke aplikasi: seperti data JSON lama (kategori berupa nama), ditambah kategori_id (P15). */
const KOLOM = `b.id, b.kode, b.nama, b.kategori_id, k.nama AS kategori, b.harga, b.stok, b.satuan`;
const SUMBER = `barang b INNER JOIN kategori k ON k.id = b.kategori_id`;

/**
 * Ubah id dari URL/form menjadi bilangan bulat positif.
 * @param {unknown} id Nilai mentah ("12", 12, "abc")
 * @returns {number | null} Id yang sah, atau null
 */
function idSah(id) {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * Semua barang, urut id.
 * @returns {Promise<import("./data-barang.js").Barang[]>} Daftar barang
 */
export async function ambilSemuaBarang() {
  const [baris] = await pool.query(`SELECT ${KOLOM} FROM ${SUMBER} ORDER BY b.id`);
  return baris;
}

/**
 * Satu barang menurut id.
 * @param {unknown} id Id barang
 * @returns {Promise<import("./data-barang.js").Barang | null>} Barang, atau null bila tidak ada
 */
export async function ambilBarang(id) {
  const n = idSah(id);
  if (n === null) return null;
  const [baris] = await pool.execute(`SELECT ${KOLOM} FROM ${SUMBER} WHERE b.id = ?`, [n]);
  return baris[0] ?? null;
}

/**
 * @typedef {{kode: string, nama: string, kategori_id: number, harga: number, stok: number, satuan: string}} DataBarang
 */

/**
 * Simpan barang baru. Kode ganda (ER_DUP_ENTRY) dan kategori yang tidak ada (ER_NO_REFERENCED_ROW_2)
 * ditolak DATABASE dan dilempar sebagai galat; pemanggil menerjemahkannya dengan terjemahkanGalatDb.
 * @param {DataBarang} data Data tervalidasi
 * @returns {Promise<import("./data-barang.js").Barang>} Barang yang baru disimpan (dengan id)
 */
export async function simpanBarangBaru(data) {
  const [hasil] = await pool.execute(
    `INSERT INTO barang (kode, nama, kategori_id, harga, stok, satuan) VALUES (?, ?, ?, ?, ?, ?)`,
    [data.kode, data.nama, data.kategori_id, data.harga, data.stok, data.satuan],
  );
  return ambilBarang(hasil.insertId);
}

/**
 * Ubah data barang.
 * @param {unknown} id Id barang
 * @param {DataBarang} data Data tervalidasi
 * @returns {Promise<import("./data-barang.js").Barang | null>} Barang setelah diubah, atau null bila id tidak ada
 */
export async function perbaruiBarang(id, data) {
  const n = idSah(id);
  if (n === null) return null;
  const [hasil] = await pool.execute(
    `UPDATE barang SET kode = ?, nama = ?, kategori_id = ?, harga = ?, stok = ?, satuan = ? WHERE id = ?`,
    [data.kode, data.nama, data.kategori_id, data.harga, data.stok, data.satuan, n],
  );
  return hasil.affectedRows === 0 ? null : ambilBarang(n);
}

/**
 * Hapus barang. Barang yang pernah terjual ditolak database (ER_ROW_IS_REFERENCED_2, 1451).
 * @param {unknown} id Id barang
 * @returns {Promise<boolean>} true bila ada baris yang terhapus
 */
export async function hapusBarangById(id) {
  const n = idSah(id);
  if (n === null) return false;
  const [hasil] = await pool.execute(`DELETE FROM barang WHERE id = ?`, [n]);
  return hasil.affectedRows > 0;
}

/** Jumlah baris per halaman di /admin/barang. */
export const UKURAN_HALAMAN = 5;

/**
 * Cari barang untuk halaman admin: pencarian, filter kategori, dan pagination DI DATABASE.
 * Syarat WHERE disusun dari potongan tetap; nilai dari pengguna tetap lewat parameter ?.
 * @param {{kata?: string, kategoriId?: number, halaman?: number, ukuran?: number}} kueri Kriteria pencarian
 * @returns {Promise<{daftar: import("./data-barang.js").Barang[], total: number, halaman: number, jumlahHalaman: number}>}
 */
export async function cariBarangAdmin({ kata = "", kategoriId = 0, halaman = 1, ukuran = UKURAN_HALAMAN } = {}) {
  const syarat = [];
  const nilai = [];
  if (kata.trim()) {
    syarat.push("(b.nama LIKE ? OR b.kode LIKE ?)");
    nilai.push(`%${kata.trim()}%`, `%${kata.trim()}%`); // % ada di NILAI, bukan di teks SQL
  }
  if (kategoriId > 0) {
    syarat.push("b.kategori_id = ?");
    nilai.push(kategoriId);
  }
  const where = syarat.length ? `WHERE ${syarat.join(" AND ")}` : "";
  const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM ${SUMBER} ${where}`, nilai);
  const jumlahHalaman = Math.max(1, Math.ceil(total / ukuran));
  const hal = Math.min(Math.max(1, Math.trunc(halaman) || 1), jumlahHalaman);
  const [daftar] = await pool.execute(
    `SELECT ${KOLOM} FROM ${SUMBER} ${where} ORDER BY b.kode LIMIT ? OFFSET ?`,
    [...nilai, ukuran, (hal - 1) * ukuran],
  );
  return { daftar, total, halaman: hal, jumlahHalaman };
}

/**
 * Kurangi stok setiap barang yang dibeli.
 * @param {{id: number, jumlah: number}[]} item Isi keranjang
 * @returns {Promise<void>}
 */
export async function kurangiStokBarang(item) {
  for (const { id, jumlah } of item) {
    await pool.execute(
      `UPDATE barang SET stok = stok - ? WHERE id = ? AND stok >= ?`,
      [jumlah, id, jumlah],
    );
  }
}