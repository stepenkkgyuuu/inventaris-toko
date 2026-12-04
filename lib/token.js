import { SignJWT, jwtVerify } from "jose";

/** Lama sesi berlaku, dalam detik (8 jam). */
export const LAMA_SESI = 8 * 60 * 60;

/** Nama cookie sesi. */
export const NAMA_COOKIE = "sesi";

/**
 * Kunci rahasia dari .env.local sebagai byte.
 * @returns {Uint8Array} Kunci untuk HS256
 * @throws {Error} Bila SESSION_SECRET belum diisi atau terlalu pendek
 */
function kunciRahasia() {
  const rahasia = process.env.SESSION_SECRET;
  if (!rahasia || rahasia.length < 32)
    throw new Error("SESSION_SECRET di .env.local belum diisi (minimal 32 karakter).");
  return new TextEncoder().encode(rahasia);
}

/**
 * Buat token sesi bertanda tangan.
 * @param {{nama: string}} isi Data yang disimpan di token (jangan simpan kata sandi)
 * @returns {Promise<string>} Token JWT
 */
export async function buatToken(isi) {
  return new SignJWT(isi)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${LAMA_SESI}s`)
    .sign(kunciRahasia());
}

/**
 * Periksa token. Token yang diubah, kedaluwarsa, atau kosong ditolak.
 * @param {string | undefined} token Isi cookie sesi
 * @returns {Promise<{nama: string} | null>} Isi token, atau null bila tidak sah
 */
export async function bacaToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, kunciRahasia(), { algorithms: ["HS256"] });
    return { nama: payload.nama };
  } catch {
    return null;
  }
}