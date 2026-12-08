// lib/data-barang-server.js — data barang untuk Server Component, disimpan di cache Next.js.
import { cacheLife, cacheTag } from "next/cache";
import { ambilSemuaBarang, ambilBarang } from "./repo-barang.js";
import { ambilSemuaKategori } from "./repo-kategori.js";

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
 * @returns {Promise<import("./data-barang.js").Barang | null>} Barang, atau null
 */
export async function ambilBarangTercacheById(id) {
  "use cache";
  cacheTag(TAG_BARANG);
  cacheLife("hours");
  return ambilBarang(id);
}

/** Tag cache untuk data kategori (P15). Perubahan barang juga mengubah jumlah barang per kategori. */
export const TAG_KATEGORI = "kategori";

/**
 * Daftar kategori yang di-cache, untuk pilihan di form dan filter katalog.
 * @returns {Promise<import("./repo-kategori.js").Kategori[]>} Daftar kategori
 */
export async function ambilKategoriTercache() {
  "use cache";
  cacheTag(TAG_KATEGORI);
  cacheLife("hours");
  return ambilSemuaKategori();
}