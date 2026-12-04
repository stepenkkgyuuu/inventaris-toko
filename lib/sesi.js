import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { buatToken, bacaToken, NAMA_COOKIE, LAMA_SESI } from "./token.js";

/**
 * Sesi yang sedang masuk, dibaca dari cookie.
 * @returns {Promise<{nama: string} | null>} null bila belum masuk
 */
export async function ambilSesi() {
  await connection(); // bergantung pada permintaan masuk, jadi boleh membaca waktu
  const cookieStore = await cookies();
  return bacaToken(cookieStore.get(NAMA_COOKIE)?.value);
}

/**
 * Simpan sesi baru di cookie httpOnly.
 * @param {string} nama Nama pengguna
 * @returns {Promise<void>}
 */
export async function simpanSesi(nama) {
  const cookieStore = await cookies();
  cookieStore.set(NAMA_COOKIE, await buatToken({ nama }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: LAMA_SESI,
  });
}

/**
 * Hapus cookie sesi (keluar).
 * @returns {Promise<void>}
 */
export async function hapusSesi() {
  const cookieStore = await cookies();
  cookieStore.delete(NAMA_COOKIE);
}

/**
 * Cocokkan kredensial dengan .env.local. Perbandingan waktu-tetap mencegah tebakan lewat lama respons.
 * @param {string} nama Nama pengguna dari form
 * @param {string} sandi Kata sandi dari form
 * @returns {boolean} true bila cocok
 */
export function cocokKredensial(nama, sandi) {
  const sama = (a, b) => {
    const x = Buffer.from(String(a));
    const y = Buffer.from(String(b ?? ""));
    return x.length === y.length && timingSafeEqual(x, y);
  };
  return sama(nama, process.env.ADMIN_USERNAME) && sama(sandi, process.env.ADMIN_PASSWORD);
}