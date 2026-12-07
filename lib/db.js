// lib/db.js — satu connection pool MySQL untuk seluruh aplikasi. HANYA untuk kode server.
import "server-only"; // galat build bila tidak sengaja diimpor oleh Client Component
import mysql from "mysql2/promise";

/**
 * Buat pool dari variabel lingkungan di .env.local.
 * @returns {import("mysql2/promise").Pool} Pool koneksi
 */
function buatPool() {
  return mysql.createPool({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 10, // paling banyak 10 koneksi dibuka bersamaan
    waitForConnections: true, // permintaan ke-11 menunggu, bukan gagal
    decimalNumbers: true, // DECIMAL dikembalikan sebagai number (bawaan mysql2: string "5000.00")
    dateStrings: true, // DATE/DATETIME sebagai teks "2026-11-03 09:05:00", bukan objek Date
  });
}

// Saat `next dev`, berkas ini dimuat ulang setiap kali disimpan. Pool disimpan di globalThis
// agar tidak dibuat ulang terus-menerus (lama-lama: ERROR 1040 Too many connections).
const tempat = globalThis;

/** Pool bersama. Pakai pool.execute(sql, [nilai]) untuk query berparameter. */
export const pool = tempat.poolInventaris ?? buatPool();
if (process.env.NODE_ENV !== "production") tempat.poolInventaris = pool;