// lib/galat-db.js — terjemahkan galat MySQL/MariaDB menjadi jenis yang dipahami aplikasi.
// Kode diambil dari errno (angka), karena nama `code` dari mysql2 bisa menyesatkan:
// errno 4025 di MariaDB (CHECK gagal) diberi nama ER_INNODB_AUTOEXTEND_SIZE_OUT_OF_RANGE, milik MySQL.

/**
 * @typedef {object} GalatDb
 * @property {"duplikat"|"dipakai"|"rujukan-hilang"|"aturan"} jenis Jenis pelanggaran
 * @property {string|null} kunci Nama UNIQUE KEY yang dilanggar (hanya untuk "duplikat"), mis. "uk_barang_kode"
 */

/**
 * Kenali galat constraint database.
 * @param {unknown} err Galat yang ditangkap dari pool.execute
 * @returns {GalatDb|null} Jenis galat, atau null bila bukan galat constraint yang dikenal
 */
export function terjemahkanGalatDb(err) {
  const errno = /** @type {{errno?: number}} */ (err)?.errno;
  const pesan = String(/** @type {{sqlMessage?: string}} */ (err)?.sqlMessage ?? "");
  switch (errno) {
    case 1062: // ER_DUP_ENTRY: "… for key 'barang.uk_barang_kode'" (MySQL) / "'uk_barang_kode'" (MariaDB)
      return { jenis: "duplikat", kunci: /for key '(?:\w+\.)?(\w+)'/.exec(pesan)?.[1] ?? null };
    case 1451: // ER_ROW_IS_REFERENCED_2: baris induk masih dirujuk (ON DELETE RESTRICT)
      return { jenis: "dipakai", kunci: null };
    case 1452: // ER_NO_REFERENCED_ROW_2: rujukan ke baris induk yang tidak ada
      return { jenis: "rujukan-hilang", kunci: null };
    case 3819: // MySQL: Check constraint '…' is violated.
      return { jenis: "aturan", kunci: null };
    case 4025: // MariaDB: CONSTRAINT `…` failed for …
      return /CONSTRAINT .* failed/.test(pesan) ? { jenis: "aturan", kunci: null } : null;
    default:
      return null;
  }
}