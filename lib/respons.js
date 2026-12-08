// lib/respons.js — bantuan membuat respons JSON yang seragam untuk Route Handler.
import { terjemahkanGalatDb } from "./galat-db.js";

/**
 * Respons galat berbentuk { pesan, galat? }.
 * @param {number} status Kode status HTTP (400, 404, 409, ...)
 * @param {string} pesan Pesan yang bisa ditampilkan ke pengguna
 * @param {Record<string, string>} [galat] Galat per kolom (dari validasi)
 * @returns {Response} Respons JSON
 */
export function gagal(status, pesan, galat) {
  return Response.json(galat ? { pesan, galat } : { pesan }, { status });
}

/**
 * Pastikan permintaan berasal dari admin yang sudah masuk.
 * @param {() => Promise<object | null>} ambilSesi Fungsi pembaca sesi (dari lib/sesi.js)
 * @returns {Promise<Response | null>} Respons 401 bila belum masuk, atau null bila boleh lanjut
 */
export async function wajibAdmin(ambilSesi) {
  return (await ambilSesi()) ? null : gagal(401, "Harus masuk sebagai admin.");
}

/**
 * Baca body JSON dari request. Mengembalikan null bila body bukan JSON yang sah.
 * @param {Request} request Request masuk
 * @returns {Promise<any | null>} Isi body atau null
 */
export async function bacaJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/**
 * Ubah galat constraint database menjadi respons HTTP yang tepat. Galat lain dilempar ulang (→ 500).
 * @param {unknown} err Galat dari repo
 * @returns {Response} 409 (kode ganda / masih dipakai) atau 400 (kategori tidak ada / aturan dilanggar)
 */
export function gagalDariDb(err) {
  const g = terjemahkanGalatDb(err);
  if (g?.jenis === "duplikat") {
    return gagal(409, "Kode sudah dipakai barang lain.", { kode: "Kode sudah dipakai barang lain." });
  }
  if (g?.jenis === "rujukan-hilang") {
    return gagal(400, "Kategori tidak ada.", { kategori_id: "Kategori tidak ada." });
  }
  if (g?.jenis === "dipakai") {
    return gagal(409, "Data masih dipakai data lain (sudah pernah terjual).");
  }
  if (g?.jenis === "aturan") {
    return gagal(400, "Data melanggar aturan database (misalnya stok negatif).");
  }
  throw err;
}