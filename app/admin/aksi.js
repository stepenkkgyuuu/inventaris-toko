"use server";
// Server Action: fungsi yang dijalankan di server tetapi bisa dipanggil langsung dari form.
// PENTING: setiap Server Action adalah pintu masuk publik. Periksa sesi dan validasi ulang di sini.
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { ambilSesi, simpanSesi, hapusSesi, cocokKredensial } from "@/lib/sesi";
import { ambilBarang, simpanBarangBaru, perbaruiBarang, hapusBarangById } from "@/lib/repo-barang";
import { ambilKategori, simpanKategoriBaru, perbaruiKategori, hapusKategoriById } from "@/lib/repo-kategori";
import { TAG_BARANG, TAG_KATEGORI } from "@/lib/data-barang-server";
import { skemaBarang, skemaKategori, skemaMasuk, galatPerKolom } from "@/lib/skema";
import { terjemahkanGalatDb } from "@/lib/galat-db";

/** Ambil isian form sebagai objek teks biasa (untuk dikembalikan ke form bila gagal). */
function isianDari(formData, kolom) {
  return Object.fromEntries(kolom.map((k) => [k, String(formData.get(k) ?? "")]));
}

/** Segarkan semua halaman yang menampilkan barang atau kategori (jumlah barang per kategori ikut berubah). */
function segarkan() {
  updateTag(TAG_BARANG);
  updateTag(TAG_KATEGORI);
}

const KOLOM_BARANG = ["kode", "nama", "kategori_id", "harga", "stok", "satuan"];
const PERIKSA = "Periksa kembali isian yang ditandai.";

/**
 * Tambah atau ubah barang. Dipakai lewat useActionState (simpanBarang, keadaanAwal).
 * Kode ganda dan kategori yang hilang kini DITOLAK DATABASE (UNIQUE dan FOREIGN KEY), lalu diterjemahkan.
 */
export async function simpanBarang(keadaanLama, formData) {
  if (!(await ambilSesi())) redirect("/login");
  const isian = isianDari(formData, KOLOM_BARANG);
  const id = formData.get("id") ? Number(formData.get("id")) : null;
  const hasil = skemaBarang.safeParse(isian);
  if (!hasil.success) return { pesan: PERIKSA, galat: galatPerKolom(hasil), isian };

  let barang;
  try {
    barang = id === null ? await simpanBarangBaru(hasil.data) : await perbaruiBarang(id, hasil.data);
  } catch (err) {
    const g = terjemahkanGalatDb(err);
    if (g?.jenis === "duplikat") {
      return { pesan: PERIKSA, galat: { kode: "Kode sudah dipakai barang lain." }, isian };
    }
    if (g?.jenis === "rujukan-hilang") {
      return { pesan: PERIKSA, galat: { kategori_id: "Kategori tidak ada." }, isian };
    }
    throw err;
  }
  if (!barang) return { pesan: "Barang sudah tidak ada.", galat: {}, isian };
  segarkan();
  redirect(`/admin/barang?status=${id === null ? "ditambah" : "diubah"}&kode=${encodeURIComponent(barang.kode)}`);
}

/**
 * Hapus barang. Dipanggil dari form dengan field tersembunyi "id".
 * Barang yang pernah terjual ditolak foreign key: tampilkan pesan, bukan halaman galat.
 */
export async function hapusBarangAksi(formData) {
  if (!(await ambilSesi())) redirect("/login");
  const barang = await ambilBarang(formData.get("id"));
  if (!barang) redirect("/admin/barang?status=tidak-ada");

  let status = "dihapus";
  try {
    await hapusBarangById(barang.id);
    segarkan();
  } catch (err) {
    if (terjemahkanGalatDb(err)?.jenis !== "dipakai") throw err;
    status = "terpakai";
  }
  redirect(`/admin/barang?status=${status}&kode=${encodeURIComponent(barang.kode)}`);
}

const KOLOM_KATEGORI = ["kode", "nama", "keterangan"];

/**
 * Tambah atau ubah kategori. Kode atau nama ganda ditolak UNIQUE KEY; nama kunci menentukan kolom galat.
 */
export async function simpanKategori(keadaanLama, formData) {
  if (!(await ambilSesi())) redirect("/login");
  const isian = isianDari(formData, KOLOM_KATEGORI);
  const id = formData.get("id") ? Number(formData.get("id")) : null;
  const hasil = skemaKategori.safeParse(isian);
  if (!hasil.success) return { pesan: PERIKSA, galat: galatPerKolom(hasil), isian };

  let kategori;
  try {
    kategori = id === null ? await simpanKategoriBaru(hasil.data) : await perbaruiKategori(id, hasil.data);
  } catch (err) {
    const g = terjemahkanGalatDb(err);
    if (g?.kunci === "uk_kategori_kode") {
      return { pesan: PERIKSA, galat: { kode: "Kode sudah dipakai." }, isian };
    }
    if (g?.kunci === "uk_kategori_nama") {
      return { pesan: PERIKSA, galat: { nama: "Nama sudah dipakai." }, isian };
    }
    throw err;
  }
  if (!kategori) return { pesan: "Kategori sudah tidak ada.", galat: {}, isian };
  segarkan();
  redirect(`/admin/kategori?status=${id === null ? "ditambah" : "diubah"}&kode=${encodeURIComponent(kategori.kode)}`);
}

/**
 * Hapus kategori. Kategori yang masih punya barang ditolak foreign key.
 */
export async function hapusKategoriAksi(formData) {
  if (!(await ambilSesi())) redirect("/login");
  const kategori = await ambilKategori(formData.get("id"));
  if (!kategori) redirect("/admin/kategori?status=tidak-ada");

  let status = "dihapus";
  try {
    await hapusKategoriById(kategori.id);
    segarkan();
  } catch (err) {
    if (terjemahkanGalatDb(err)?.jenis !== "dipakai") throw err;
    status = "terpakai";
  }
  redirect(`/admin/kategori?status=${status}&kode=${encodeURIComponent(kategori.kode)}`);
}

/**
 * Masuk sebagai admin.
 */
export async function masuk(keadaanLama, formData) {
  const isian = isianDari(formData, ["nama", "sandi"]);
  const hasil = skemaMasuk.safeParse(isian);
  if (!hasil.success) return { pesan: "", galat: galatPerKolom(hasil), nama: isian.nama };
  if (!cocokKredensial(hasil.data.nama, hasil.data.sandi)) {
    return { pesan: "Nama pengguna atau kata sandi salah.", galat: {}, nama: isian.nama };
  }
  await simpanSesi(hasil.data.nama);
  const dari = String(formData.get("dari") ?? "");
  redirect(dari.startsWith("/admin") ? dari : "/admin");
}

/**
 * Keluar: hapus cookie sesi lalu kembali ke halaman masuk.
 */
export async function keluar() {
  await hapusSesi();
  redirect("/login");
}