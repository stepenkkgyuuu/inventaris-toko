"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { ambilSesi, simpanSesi, hapusSesi, cocokKredensial } from "@/lib/sesi";
import { ambilSemuaBarang, simpanSemuaBarang } from "@/lib/repo-barang";
import { TAG_BARANG } from "@/lib/data-barang-server";
import {
  tambahBarang,
  ubahBarang,
  hapusBarang,
  cariBarang,
} from "@/lib/barang";
import { skemaBarang, skemaMasuk, galatPerKolom } from "@/lib/skema";

function isianDari(formData, kolom) {
  return Object.fromEntries(
    kolom.map((k) => [k, String(formData.get(k) ?? "")]),
  );
}

const KOLOM_BARANG = ["kode", "nama", "kategori", "harga", "stok", "satuan"];

export async function simpanBarang(keadaanLama, formData) {
  if (!(await ambilSesi())) redirect("/login");

  const isian = isianDari(formData, KOLOM_BARANG);
  const id = formData.get("id") ? Number(formData.get("id")) : null;

  const hasil = skemaBarang.safeParse(isian);
  if (!hasil.success) {
    return {
      pesan: "Periksa kembali isian yang ditandai.",
      galat: galatPerKolom(hasil),
      isian,
    };
  }

  const daftar = await ambilSemuaBarang();
  if (id !== null && !cariBarang(daftar, id))
    return { pesan: "Barang sudah tidak ada.", galat: {}, isian };
  if (daftar.some((b) => b.kode === hasil.data.kode && b.id !== id)) {
    return {
      pesan: "Periksa kembali isian yang ditandai.",
      galat: { kode: "Kode sudah dipakai barang lain." },
      isian,
    };
  }

  await simpanSemuaBarang(
    id === null
      ? tambahBarang(daftar, hasil.data)
      : ubahBarang(daftar, id, hasil.data),
  );
  updateTag(TAG_BARANG);
  redirect("/admin/barang");
}

export async function hapusBarangAksi(formData) {
  if (!(await ambilSesi())) redirect("/login");
  const daftar = await ambilSemuaBarang();
  const barang = cariBarang(daftar, formData.get("id"));
  if (barang) {
    await simpanSemuaBarang(hapusBarang(daftar, barang.id));
    updateTag(TAG_BARANG);
  }
  redirect("/admin/barang");
}

export async function masuk(keadaanLama, formData) {
  const isian = isianDari(formData, ["nama", "sandi"]);
  const hasil = skemaMasuk.safeParse(isian);
  if (!hasil.success)
    return { pesan: "", galat: galatPerKolom(hasil), nama: isian.nama };

  if (!cocokKredensial(hasil.data.nama, hasil.data.sandi)) {
    return {
      pesan: "Nama pengguna atau kata sandi salah.",
      galat: {},
      nama: isian.nama,
    };
  }

  await simpanSesi(hasil.data.nama);
  const dari = String(formData.get("dari") ?? "");
  redirect(dari.startsWith("/admin") ? dari : "/admin");
}

export async function keluar() {
  await hapusSesi();
  redirect("/login");
}
