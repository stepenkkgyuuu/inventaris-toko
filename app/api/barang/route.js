import { revalidateTag } from "next/cache";
import { ambilSemuaBarang, simpanBarangBaru } from "@/lib/repo-barang";
import { TAG_BARANG, TAG_KATEGORI } from "@/lib/data-barang-server";
import { skemaBarang, galatPerKolom } from "@/lib/skema";
import { gagal, bacaJson, wajibAdmin, gagalDariDb } from "@/lib/respons";
import { ambilSesi } from "@/lib/sesi";

// GET /api/barang?kata=sabun&kategori=Kebersihan -> 200 [barang, ...]
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const kata = (searchParams.get("kata") ?? "").trim().toLowerCase();
  const kategori = searchParams.get("kategori") ?? "";
  const daftar = await ambilSemuaBarang();
  const hasil = daftar
    .filter((b) => !kata || b.nama.toLowerCase().includes(kata) || b.kode.toLowerCase().includes(kata))
    .filter((b) => !kategori || b.kategori === kategori);
  return Response.json(hasil);
}

// POST /api/barang body: { kode, nama, kategori_id, harga, stok, satuan } -> 201 | 400 | 409
export async function POST(request) {
  const tolak = await wajibAdmin(ambilSesi);
  if (tolak) return tolak;

  const isian = await bacaJson(request);
  if (!isian) return gagal(400, "Body harus berupa JSON.");

  const hasil = skemaBarang.safeParse(isian);
  if (!hasil.success) return gagal(400, "Data barang tidak valid.", galatPerKolom(hasil));

  let barang;
  try {
    barang = await simpanBarangBaru(hasil.data);
  } catch (err) {
    return gagalDariDb(err);
  }

  revalidateTag(TAG_BARANG, { expire: 0 });
  revalidateTag(TAG_KATEGORI, { expire: 0 });
  return Response.json(barang, { status: 201, headers: { Location: `/api/barang/${barang.id}` } });
}