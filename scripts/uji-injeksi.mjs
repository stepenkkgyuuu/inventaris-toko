// scripts/uji-injeksi.mjs — SEMENTARA: demonstrasi SQL injection. Hapus setelah selesai.
import mysql from "mysql2/promise";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const koneksi = await mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

/** RAWAN: masukan pengguna ditempel ke teks SQL. JANGAN ditiru. */
async function cariRawan(kode) {
  const [baris] = await koneksi.query(
    `SELECT kode, nama, harga FROM barang WHERE kode = '${kode}'`,
  );
  return baris;
}

/** AMAN: nilai dikirim terpisah lewat tanda tanya. */
async function cariAman(kode) {
  const [baris] = await koneksi.execute(
    "SELECT kode, nama, harga FROM barang WHERE kode = ?",
    [kode],
  );
  return baris;
}

const masukan = [
  "MNM-001", // 1. masukan normal
  "' OR '1'='1", // 2. selalu benar -> semua baris
  "' UNION SELECT table_name, table_schema, 0 FROM information_schema.tables WHERE table_schema = 'inventaris_toko' -- ", // 3. membocorkan nama tabel
  "x'; DROP TABLE barang; -- ", // 4. perintah tambahan
];

for (const [i, kode] of masukan.entries()) {
  console.log(`\n=== Masukan ${i + 1}: ${kode}`);
  try {
    const rawan = await cariRawan(kode);
    console.log(`RAWAN: ${rawan.length} baris`, rawan.length <= 8 ? rawan.map((b) => b.kode) : "");
  } catch (e) {
    console.log("RAWAN: galat ->", e.code);
  }
  const aman = await cariAman(kode);
  console.log(`AMAN : ${aman.length} baris`);
}

await koneksi.end();