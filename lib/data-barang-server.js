// lib/data-barang-server.js — data barang untuk Server Component, disimpan di cache Next.js.
import { cacheLife, cacheTag } from "next/cache";
import { ambilSemuaBarang, ambilBarang } from "./repo-barang.js";

/** Tag cache untuk semua data barang. Setelah data berubah: updateTag/revalidateTag(TAG_BARANG). */
export const TAG_BARANG = "barang";

/**
 * Daftar barang yang di-cache. Dipakai Beranda, Katalog, dan halaman admin.
 * @returns {Promise<import("./data-barang.js").Barang[]>} Daftar barang
 */
export async function ambilBarangTercache() {
  "use cache";
  cacheTag(TAG_BARANG);
  cacheLife("hours");
  return ambilSemuaBarang();
}

/**
 * Satu barang yang di-cache. Argumen (id) ikut menjadi kunci cache: setiap id punya entri sendiri.
 * @param {string} id Id barang dari URL
 * @returns {Promise<import("./data-barang.js").Barang|null>} Barang, atau null
 */
export async function ambilBarangTercacheById(id) {
  "use cache";
  cacheTag(TAG_BARANG);
  cacheLife("hours");
  return ambilBarang(id);
}