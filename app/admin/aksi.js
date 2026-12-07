"use server";
// Server Action: fungsi yang dijalankan di server tetapi bisa dipanggil langsung dari form.
// PENTING: setiap Server Action adalah pintu masuk publik. Periksa sesi dan validasi ulang di sini.

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { ambilSesi, simpanSesi, hapusSesi, cocokKredensial } from "@/lib/sesi";
import {
  ambilBarang,
  kodeDipakai,
  simpanBarangBaru,
  perbaruiBarang,
  hapusBarangById,
} from "@/lib/repo-barang";
import { TAG_BARANG } from "@/lib/data-barang-server";
import { skemaBarang, skemaMasuk, galatPerKolom } from "@/lib/skema";

/** Ambil isian form sebagai objek teks biasa (untuk dikembalikan ke form bila gagal). */
function isianDari(formData, kolom) {
  return Object.fromEntries(kolom.map((k) => [k, String(formData.get(k) ?? "")]));
}

const KOLOM_BARANG = ["kode", "nama", "kategori", "harga", "stok", "satuan"];

/**
 * Tambah atau ubah barang. Dipakai lewat useActionState(simpanBarang, keadaanAwal).
 * @param {{pesan?: string, galat?: object, isian?: object}} keadaanLama Keadaan sebelumnya (tidak dipakai)
 * @param {FormData} formData Isian form; field "id" kosong berarti tambah
 * @returns {Promise<{pesan: string, galat: object, isian: object}>} Keadaan baru bila gagal; bila berhasil, redirect
 */
export async function simpanBarang(keadaanLama, formData) {
  if (!(await ambilSesi())) redirect("/login");

  const isian = isianDari(formData, KOLOM_BARANG);
  const id = formData.get("id") ? Number(formData.get("id")) : null;

  const hasil = skemaBarang.safeParse(isian);
  if (!hasil.success) {
    return { pesan: "Periksa kembali isian yang ditandai.", galat: galatPerKolom(hasil), isian };
  }

  if (id !== null && !(await ambilBarang(id))) {
    return { pesan: "Barang sudah tidak ada.", galat: {}, isian };
  }
  if (await kodeDipakai(hasil.data.kode, id)) {
    return {
      pesan: "Periksa kembali isian yang ditandai.",
      galat: { kode: "Kode sudah dipakai barang lain." },
      isian,
    };
  }

  if (id === null) await simpanBarangBaru(hasil.data);
  else await perbaruiBarang(id, hasil.data);
  updateTag(TAG_BARANG); // admin langsung melihat perubahannya sendiri
  redirect("/admin/barang");
}

/**
 * Hapus barang. Dipanggil dari form dengan field tersembunyi "id".
 * @param {FormData} formData Berisi id barang
 * @returns {Promise<void>}
 */
export async function hapusBarangAksi(formData) {
  if (!(await ambilSesi())) redirect("/login");
  if (await hapusBarangById(formData.get("id"))) updateTag(TAG_BARANG);
  redirect("/admin/barang");
}

/**
 * Masuk sebagai admin. Dipakai lewat useActionState(masuk, keadaanAwal).
 * @param {{pesan?: string}} keadaanLama Keadaan sebelumnya (tidak dipakai)
 * @param {FormData} formData Berisi nama, sandi, dan dari (halaman tujuan)
 * @returns {Promise<{pesan: string, galat: object, nama: string}>} Keadaan galat; bila berhasil, redirect
 */
export async function masuk(keadaanLama, formData) {
  const isian = isianDari(formData, ["nama", "sandi"]);
  const hasil = skemaMasuk.safeParse(isian);
  if (!hasil.success) return { pesan: "", galat: galatPerKolom(hasil), nama: isian.nama };

  if (!cocokKredensial(hasil.data.nama, hasil.data.sandi)) {
    // Pesan sengaja umum: jangan beri tahu bagian mana yang salah
    return { pesan: "Nama pengguna atau kata sandi salah.", galat: {}, nama: isian.nama };
  }

  await simpanSesi(hasil.data.nama);
  const dari = String(formData.get("dari") ?? "");
  redirect(dari.startsWith("/admin") ? dari : "/admin"); // hanya ke halaman di dalam situs sendiri
}

/**
 * Keluar: hapus cookie sesi lalu kembali ke halaman login.
 * @returns {Promise<void>}
 */
export async function keluar() {
  await hapusSesi();
  redirect("/login");
}