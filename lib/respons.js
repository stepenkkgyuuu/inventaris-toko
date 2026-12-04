/**
 * Respons galat berbentuk { pesan, galat? }.
 * @param {number} status Kode status HTTP (400, 401, 404, 409, ...)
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