import mysql from "mysql2/promise";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const koneksi = await mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});
const [baris] = await koneksi.query("SELECT COUNT(*) AS jumlah FROM barang");
console.log(baris);
await koneksi.end();