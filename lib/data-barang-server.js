import { cacheLife, cacheTag } from "next/cache";
import { ambilSemuaBarang } from "./repo-barang.js";

/** Tag cache untuk semua data barang. Route Handler dan Server Action memanggil revalidateTag/updateTag dengan tag ini. */
export const TAG_BARANG = "barang";

/**
 * Daftar barang yang di-cache. Dipakai Beranda, Detail, dan halaman admin.
 * @returns {Promise<import("./data-barang.js").Barang[]>} Daftar barang
 */
export async function ambilBarangTercache() {
  "use cache";
  cacheTag(TAG_BARANG);
  cacheLife("hours");
  return ambilSemuaBarang();
}