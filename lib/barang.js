// lib/barang.js — fungsi murni untuk data barang
import { BATAS_MENIPIS } from "./data-barang.js";

/**
 * Tentukan status stok sebuah barang.
 * @param {number} stok Jumlah persediaan
 * @param {number} [batas=BATAS_MENIPIS] Di bawah angka ini stok dianggap menipis
 * @returns {"habis" | "menipis" | "tersedia"} Status stok
 * @example statusStok(0); // "habis"
 */
export function statusStok(stok, batas = BATAS_MENIPIS) {
  if (stok === 0) return "habis";
  if (stok < batas) return "menipis";
  return "tersedia";
}

/**
 * Kelompokkan barang per kategori.
 * @param {import("./data-barang.js").Barang[]} daftar Daftar barang
 * @returns {Record<string, import("./data-barang.js").Barang[]>} Contoh: { "Alat Tulis": [...], ... }
 */
export function kelompokkanPerKategori(daftar) {
  return daftar.reduce((hasil, b) => {
    hasil[b.kategori] = [...(hasil[b.kategori] ?? []), b];
    return hasil;
  }, {});
}

/**
 * Hitung ringkasan untuk kartu statistik.
 * @param {import("./data-barang.js").Barang[]} daftar Daftar barang
 * @returns {{jumlahJenis:number, totalUnit:number, nilaiPersediaan:number, habis:number, menipis:number}} Statistik persediaan
 */
export function ringkasanStok(daftar) {
  return {
    jumlahJenis: daftar.length,
    totalUnit: daftar.reduce((t, b) => t + b.stok, 0),
    nilaiPersediaan: daftar.reduce((t, b) => t + b.harga * b.stok, 0),
    habis: daftar.filter((b) => statusStok(b.stok) === "habis").length,
    menipis: daftar.filter((b) => statusStok(b.stok) === "menipis").length,
  };
}

/**
 * Hitung jumlah barang dan total nilai persediaan untuk tiap kategori.
 * @param {import("./data-barang.js").Barang[]} daftar Daftar barang
 * @param {string[]} urutanKategori Urutan kategori yang ditampilkan
 * @returns {{kategori:string, jumlah:number, nilai:number}[]} Satu baris ringkasan per kategori
 */
export function ringkasanPerKategori(daftar, urutanKategori) {
  const kelompok = kelompokkanPerKategori(daftar);
  return urutanKategori.map((kategori) => {
    const isi = kelompok[kategori] ?? [];
    return {
      kategori,
      jumlah: isi.length,
      nilai: isi.reduce((t, b) => t + b.harga * b.stok, 0),
    };
  });
}

/**
 * Ubah data form (semua teks) menjadi objek barang dengan tipe yang benar.
 * @param {{kode:string, nama:string, kategori:string, harga:string|number, stok:string|number, satuan:string}} data Isian form
 * @returns {Omit<import("./data-barang.js").Barang, "id">} Barang tanpa id
 */
export function rapikanBarang(data) {
  return {
    kode: data.kode.trim(),
    nama: data.nama.trim(),
    kategori: data.kategori,
    harga: Number(data.harga),
    stok: Number(data.stok),
    satuan: data.satuan.trim(),
  };
}

/**
 * Tambah barang baru dengan id berikutnya (id terbesar + 1).
 * @param {import("./data-barang.js").Barang[]} daftar Daftar lama (tidak diubah)
 * @param {object} data Isian form, lihat rapikanBarang
 * @returns {import("./data-barang.js").Barang[]} Array baru
 */
export function tambahBarang(daftar, data) {
  const idBaru =
    daftar.length === 0 ? 1 : Math.max(...daftar.map((b) => b.id)) + 1;
  return [...daftar, { id: idBaru, ...rapikanBarang(data) }];
}

/**
 * Ganti data barang dengan id tertentu.
 * @param {import("./data-barang.js").Barang[]} daftar Daftar lama (tidak diubah)
 * @param {number} id Id barang yang diedit
 * @param {object} data Isian form, lihat rapikanBarang
 * @returns {import("./data-barang.js").Barang[]} Array baru
 */
export function ubahBarang(daftar, id, data) {
  return daftar.map((b) =>
    b.id === id ? { ...b, ...rapikanBarang(data) } : b,
  );
}

/**
 * Hapus barang dengan id tertentu.
 * @param {import("./data-barang.js").Barang[]} daftar Daftar lama (tidak diubah)
 * @param {number} id Id barang yang dihapus
 * @returns {import("./data-barang.js").Barang[]} Array baru
 */
export function hapusBarang(daftar, id) {
  return daftar.filter((b) => b.id !== id);
}

/**
 * Tambah atau kurangi stok satu barang; stok tidak pernah di bawah 0.
 * @param {import("./data-barang.js").Barang[]} daftar Daftar lama (tidak diubah)
 * @param {number} id Id barang yang stoknya diubah
 * @param {number} selisih Perubahan stok, misalnya 1 atau -1
 * @returns {import("./data-barang.js").Barang[]} Array baru
 */
export function ubahStokBarang(daftar, id, selisih) {
  return daftar.map((b) =>
    b.id === id ? { ...b, stok: Math.max(0, b.stok + selisih) } : b,
  );
}

/**
 * Cari satu barang berdasarkan id. Id dari URL berupa teks, jadi diubah ke angka dulu.
 * @param {import("./data-barang.js").Barang[]} daftar Daftar barang
 * @param {string|number} id Id dari URL, misalnya "12"
 * @returns {import("./data-barang.js").Barang | undefined} undefined jika tidak ada atau id tidak valid
 * @example cariBarang(daftarBarang, "12"); // Sabun Cuci Piring
 */
export function cariBarang(daftar, id) {
  const angka = Number(id);
  if (!Number.isInteger(angka)) return undefined;
  return daftar.find((b) => b.id === angka);
}

/**
 * Barang lain di kategori yang sama, diurutkan menurut nama.
 * @param {import("./data-barang.js").Barang[]} daftar Daftar barang
 * @param {import("./data-barang.js").Barang} barang Barang acuan (tidak ikut dalam hasil)
 * @returns {import("./data-barang.js").Barang[]} Array baru
 */
export function barangSekategori(daftar, barang) {
  return daftar
    .filter((b) => b.kategori === barang.kategori && b.id !== barang.id)
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}
