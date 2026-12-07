// scripts/db-reset.mjs — buat ulang database dari database/inventaris.sql + database/objek.sql.
//   npm run db:reset        → database di .env.local (DB_NAME, biasanya inventaris_toko)
//   npm run db:reset:test   → database di .env.test.local (inventaris_toko_test)
// PERINGATAN: semua data di database itu DIHAPUS. Hanya untuk laptop latihan.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import mysql from "mysql2/promise";
import nextEnv from "@next/env";

/**
 * Jalankan skrip SQL proyek ke database bernama namaDb.
 * @param {string} namaDb Nama database tujuan (menggantikan "inventaris_toko" di skrip)
 * @returns {Promise<void>}
 */
export async function resetDatabase(namaDb = process.env.DB_NAME) {
  if (!/^[A-Za-z0-9_]+$/.test(namaDb ?? "")) throw new Error(`DB_NAME tidak sah: "${namaDb}"`);
  const folder = path.join(process.cwd(), "database");
  const sql = [
    await readFile(path.join(folder, "inventaris.sql"), "utf8"),
    await readFile(path.join(folder, "objek.sql"), "utf8"),
  ]
    .join("\n")
    .replaceAll("inventaris_toko", namaDb);

  const koneksi = await mysql.createConnection({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true, // HANYA di skrip ini: menjalankan banyak perintah dari berkas tepercaya
  });
  try {
    await koneksi.query(sql);
  } finally {
    await koneksi.end();
  }
}

// Dijalankan langsung dari terminal (bukan diimpor oleh test)
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes("--test")) process.env.NODE_ENV = "test";
  nextEnv.loadEnvConfig(process.cwd());
  await resetDatabase();
  console.log(`Database ${process.env.DB_NAME} dibuat ulang: 5 kategori, 12 barang, 8 pelanggan, 10 transaksi.`);
}