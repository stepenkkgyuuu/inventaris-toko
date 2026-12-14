// lib/repo-barang.js — akses data barang di MySQL. HANYA untuk kode server.
import { pool } from "./db.js";

const KOLOM = `b.id, b.kode, b.nama, b.kategori_id, k.nama AS kategori, b.harga, b.stok, b.satuan`;
const SUMBER = `barang b INNER JOIN kategori k ON k.id = b.kategori_id`;

function idSah(id) {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function ambilSemuaBarang() {
  const [baris] = await pool.query(`SELECT ${KOLOM} FROM ${SUMBER} ORDER BY b.id`);
  return baris;
}

export async function ambilBarang(id) {
  const n = idSah(id);
  if (n === null) return null;
  const [baris] = await pool.execute(`SELECT ${KOLOM} FROM ${SUMBER} WHERE b.id = ?`, [n]);
  return baris[0] ?? null;
}

export async function simpanBarangBaru(data) {
  const [hasil] = await pool.execute(
    `INSERT INTO barang (kode, nama, kategori_id, harga, stok, satuan) VALUES (?, ?, ?, ?, ?, ?)`,
    [data.kode, data.nama, data.kategori_id, data.harga, data.stok, data.satuan],
  );
  return ambilBarang(hasil.insertId);
}

export async function perbaruiBarang(id, data) {
  const n = idSah(id);
  if (n === null) return null;
  const [hasil] = await pool.execute(
    `UPDATE barang SET kode = ?, nama = ?, kategori_id = ?, harga = ?, stok = ?, satuan = ? WHERE id = ?`,
    [data.kode, data.nama, data.kategori_id, data.harga, data.stok, data.satuan, n],
  );
  return hasil.affectedRows === 0 ? null : ambilBarang(n);
}

export async function hapusBarangById(id) {
  const n = idSah(id);
  if (n === null) return false;
  const [hasil] = await pool.execute(`DELETE FROM barang WHERE id = ?`, [n]);
  return hasil.affectedRows > 0;
}

export const UKURAN_HALAMAN = 5;

export async function cariBarangAdmin({ kata = "", kategoriId = 0, halaman = 1, ukuran = UKURAN_HALAMAN } = {}) {
  const syarat = [];
  const nilai = [];
  if (kata.trim()) {
    syarat.push("(b.nama LIKE ? OR b.kode LIKE ?)");
    nilai.push(`%${kata.trim()}%`, `%${kata.trim()}%`);
  }
  if (kategoriId > 0) {
    syarat.push("b.kategori_id = ?");
    nilai.push(kategoriId);
  }
  const where = syarat.length ? `WHERE ${syarat.join(" AND ")}` : "";
  const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM ${SUMBER} ${where}`, nilai);
  const jumlahHalaman = Math.max(1, Math.ceil(total / ukuran));
  const hal = Math.min(Math.max(1, Math.trunc(halaman) || 1), jumlahHalaman);
  const [daftar] = await pool.execute(`SELECT ${KOLOM} FROM ${SUMBER} ${where} ORDER BY b.kode LIMIT ? OFFSET ?`, [
    ...nilai,
    ukuran,
    (hal - 1) * ukuran,
  ]);
  return { daftar, total, halaman: hal, jumlahHalaman };
}