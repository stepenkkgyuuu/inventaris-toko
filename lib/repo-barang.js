import { readFile, writeFile, copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

/**
 * Lokasi folder data: <akar proyek>/data.
 * @returns {string} Path folder data
 */
export function folderData() {
  return path.join(process.cwd(), "data");
}

/**
 * Baca semua barang dari data/barang.json. Bila belum ada, salin dari barang-awal.json.
 * @returns {Promise<import("./data-barang.js").Barang[]>} Daftar barang
 */
export async function ambilSemuaBarang() {
  const berkas = path.join(folderData(), "barang.json");
  try {
    return JSON.parse(await readFile(berkas, "utf8"));
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
    await mkdir(folderData(), { recursive: true });
    await copyFile(path.join(folderData(), "barang-awal.json"), berkas);
    return JSON.parse(await readFile(berkas, "utf8"));
  }
}

/**
 * Tulis seluruh daftar barang ke data/barang.json.
 * @param {import("./data-barang.js").Barang[]} daftar Daftar baru
 * @returns {Promise<void>}
 */
export async function simpanSemuaBarang(daftar) {
  await writeFile(path.join(folderData(), "barang.json"), JSON.stringify(daftar, null, 2) + "\n", "utf8");
}