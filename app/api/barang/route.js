import { revalidateTag } from "next/cache";
import { ambilSemuaBarang, kodeDipakai, simpanBarangBaru } from "@/lib/repo-barang";
import { TAG_BARANG } from "@/lib/data-barang-server";
import { skemaBarang, galatPerKolom } from "@/lib/skema";
import { gagal, bacaJson, wajibAdmin } from "@/lib/respons";
import { ambilSesi } from "@/lib/sesi";

// GET /api/barang?kata=sabun&kategori=Kebersihan → 200 [barang, ...]
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const kata = (searchParams.get("kata") ?? "").trim().toLowerCase();
  const kategori = searchParams.get("kategori") ?? "";

  const daftar = await ambilSemuaBarang();
  const hasil = daftar
    .filter(
      (b) => !kata || b.nama.toLowerCase().includes(kata) || b.kode.toLowerCase().includes(kata),
    )
    .filter((b) => !kategori || b.kategori === kategori);

  return Response.json(hasil);
}

// POST /api/barang     body: { kode, nama, kategori, harga, stok, satuan } → 201 barang baru
export async function POST(request) {
  const tolak = await wajibAdmin(ambilSesi); // 401 bila belum masuk
  if (tolak) return tolak;

  const isian = await bacaJson(request);
  if (!isian) return gagal(400, "Body harus berupa JSON.");

  const hasil = skemaBarang.safeParse(isian);
  if (!hasil.success) return gagal(400, "Data barang tidak valid.", galatPerKolom(hasil));

  if (await kodeDipakai(hasil.data.kode)) {
    return gagal(409, `Kode ${hasil.data.kode} sudah dipakai barang lain.`, {
      kode: "Kode sudah dipakai barang lain.",
    });
  }

  const barang = await simpanBarangBaru(hasil.data);
  revalidateTag(TAG_BARANG, { expire: 0 }); // Beranda dan Detail langsung memakai data baru
  return Response.json(barang, { status: 201, headers: { Location: `/api/barang/${barang.id}` } });
}