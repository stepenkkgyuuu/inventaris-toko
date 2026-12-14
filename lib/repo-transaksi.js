// lib/repo-transaksi.js — menyimpan penjualan kasir dalam SATU transaksi database (Pertemuan 16).
// Semua langkah (kepala struk, rincian, pengurangan stok) berhasil bersama atau batal bersama.
import { randomUUID } from "node:crypto";
import { pool } from "./db.js";
import { hitungRingkasan } from "./keranjang.js";
import { buatSkemaPembayaran, galatPerKolom } from "./skema.js";
import { terjemahkanGalatDb } from "./galat-db.js";

/** Galat penjualan yang boleh ditampilkan ke kasir, lengkap dengan kode status HTTP. */
export class GalatPenjualan extends Error {
  /**
   * Buat galat penjualan.
   * @param {number} status Kode status HTTP (400, 404, 409)
   * @param {string} pesan Pesan untuk kasir
   * @param {Record<string, string>} [galat] Galat per kolom
   */
  constructor(status, pesan, galat) {
    super(pesan);
    this.status = status;
    this.galat = galat;
  }
}

/**
 * Gabungkan item dengan id yang sama dan periksa jumlahnya.
 * @param {unknown} item Isi keranjang dari permintaan
 * @returns {{id: number, jumlah: number}[]} Item yang sudah dirapikan
 */
function rapikanItem(item) {
  if (!Array.isArray(item) || item.length === 0) {
    throw new GalatPenjualan(400, "Keranjang kosong atau format tidak sah.");
  }
  const peta = new Map();
  for (const { id, jumlah } of item) {
    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      throw new GalatPenjualan(400, `Jumlah barang id ${id} tidak valid.`);
    }
    peta.set(Number(id), (peta.get(Number(id)) ?? 0) + jumlah);
  }
  return [...peta].map(([id, jumlah]) => ({ id, jumlah }));
}

/**
 * Simpan satu penjualan: kepala transaksi, rincian, dan pengurangan stok, dalam satu transaksi database.
 * @param {{item: {id: number, jumlah: number}[], pelanggan_id?: unknown, metode?: unknown, bayar?: unknown}} isian Body dari kasir
 * @returns {Promise<object>} Data struk (nomor, waktu, pelanggan, item, ringkasan, bayar, kembalian)
 * @throws {GalatPenjualan} Untuk kesalahan yang perlu ditampilkan ke kasir (400/404/409)
 */
export async function simpanPenjualan(isian) {
  const item = rapikanItem(isian?.item);
  const koneksi = await pool.getConnection(); // SATU koneksi untuk seluruh transaksi
  try {
    await koneksi.beginTransaction();

    // 1. Baca barang sekaligus KUNCI barisnya (FOR UPDATE)
    const ids = item.map((i) => i.id);
    const [barang] = await koneksi.query(
      `SELECT id, kode, nama, harga, stok FROM barang WHERE id IN (${ids.map(() => "?").join(", ")}) FOR UPDATE`,
      ids,
    );
    const rinci = item.map(({ id, jumlah }) => {
      const b = barang.find((x) => x.id === id);
      if (!b) throw new GalatPenjualan(404, `Barang dengan id ${id} tidak ditemukan.`);
      return { id, kode: b.kode, nama: b.nama, harga: b.harga, jumlah, stok: b.stok }; // harga dari SERVER
    });

    // 2. Hitung total dari harga server, lalu periksa pembayaran
    const ringkasan = hitungRingkasan(rinci);
    const bayar = buatSkemaPembayaran(ringkasan.total).safeParse(isian);
    if (!bayar.success) {
      throw new GalatPenjualan(400, "Data pembayaran tidak valid.", galatPerKolom(bayar));
    }
    const { pelanggan_id, metode } = bayar.data;
    const dibayar = metode === "tunai" ? bayar.data.bayar : ringkasan.total;

    // 3. Kepala struk. Nomor dibentuk dari id (AUTO_INCREMENT) setelah baris disisipkan
    const [hasil] = await koneksi.execute(
      `INSERT INTO transaksi (nomor, pelanggan_id, metode, subtotal, persen_diskon, diskon, total, bayar, kembalian)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `SEMENTARA-${randomUUID().slice(0, 8)}`,
        pelanggan_id,
        metode,
        ringkasan.subtotal,
        ringkasan.persen,
        ringkasan.diskon,
        ringkasan.total,
        dibayar,
        dibayar - ringkasan.total,
      ],
    );
    const transaksiId = hasil.insertId;
    await koneksi.execute(
      `UPDATE transaksi SET nomor = CONCAT('TRX-', DATE_FORMAT(waktu, '%Y%m%d'), '-', LPAD(id, 3, '0')) WHERE id = ?`,
      [transaksiId],
    );

    // 4. Rincian dan stok, barang demi barang. Bila satu barang gagal, semua langkah dibatalkan.
    for (const r of rinci) {
      await koneksi.execute(
        `INSERT INTO detail_transaksi (transaksi_id, barang_id, jumlah, harga, subtotal) VALUES (?, ?, ?, ?, ?)`,
        [transaksiId, r.id, r.jumlah, r.harga, r.harga * r.jumlah],
      );
      const [ubah] = await koneksi.execute(
        `UPDATE barang SET stok = stok - ? WHERE id = ? AND stok >= ?`,
        [r.jumlah, r.id, r.jumlah],
      );
      if (ubah.affectedRows !== 1) {
        throw new GalatPenjualan(409, `Stok ${r.nama} tidak cukup (sisa ${r.stok}).`);
      }
    }

    // 5. Data struk dibaca ulang dari database
    const [[kepala]] = await koneksi.execute(
      `SELECT t.nomor, t.waktu, COALESCE(p.nama, 'Umum') AS pelanggan
       FROM transaksi t LEFT JOIN pelanggan p ON p.id = t.pelanggan_id WHERE t.id = ?`,
      [transaksiId],
    );
    await koneksi.commit();
    return {
      ...kepala,
      metode,
      item: rinci.map((r) => ({ id: r.id, kode: r.kode, nama: r.nama, harga: r.harga, jumlah: r.jumlah })),
      ...ringkasan,
      bayar: dibayar,
      kembalian: dibayar - ringkasan.total,
    };
  } catch (err) {
    await koneksi.rollback();
    if (terjemahkanGalatDb(err)?.jenis === "rujukan-hilang") {
      throw new GalatPenjualan(400, "Pelanggan tidak ada.", { pelanggan_id: "Pelanggan tidak ada." });
    }
    throw err;
  } finally {
    koneksi.release();
  }
}