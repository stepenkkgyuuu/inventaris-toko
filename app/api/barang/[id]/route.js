import { revalidateTag } from "next/cache";
import { ambilBarang, perbaruiBarang, hapusBarangById } from "@/lib/repo-barang";
import { TAG_BARANG, TAG_KATEGORI } from "@/lib/data-barang-server";
import { skemaBarang, galatPerKolom } from "@/lib/skema";
import { gagal, bacaJson, wajibAdmin, gagalDariDb } from "@/lib/respons";
import { ambilSesi } from "@/lib/sesi";

// GET /api/barang/12 -> 200 barang | 404
export async function GET(request, { params }) {
  const { id } = await params;
  const barang = await ambilBarang(id);
  if (!barang) return gagal(404, `Barang dengan id ${id} tidak ditemukan.`);
  return Response.json(barang);
}

// PUT /api/barang/12 body: data lengkap barang -> 200 barang | 400 | 404 | 409
export async function PUT(request, { params }) {
  const tolak = await wajibAdmin(ambilSesi);
  if (tolak) return tolak;

  const { id } = await params;
  const lama = await ambilBarang(id);
  if (!lama) return gagal(404, `Barang dengan id ${id} tidak ditemukan.`);

  const isian = await bacaJson(request);
  if (!isian) return gagal(400, "Body harus berupa JSON.");

  const hasil = skemaBarang.safeParse(isian);
  if (!hasil.success) return gagal(400, "Data barang tidak valid.", galatPerKolom(hasil));

  let barang;
  try {
    barang = await perbaruiBarang(lama.id, hasil.data);
  } catch (err) {
    return gagalDariDb(err);
  }

  revalidateTag(TAG_BARANG, { expire: 0 });
  revalidateTag(TAG_KATEGORI, { expire: 0 });
  return Response.json(barang);
}

// DELETE /api/barang/12 -> 204 tanpa isi | 404 | 409 (pernah terjual)
export async function DELETE(request, { params }) {
  const tolak = await wajibAdmin(ambilSesi);
  if (tolak) return tolak;

  const { id } = await params;
  try {
    if (!(await hapusBarangById(id))) return gagal(404, `Barang dengan id ${id} tidak ditemukan.`);
  } catch (err) {
    return gagalDariDb(err);
  }

  revalidateTag(TAG_BARANG, { expire: 0 });
  revalidateTag(TAG_KATEGORI, { expire: 0 });
  return new Response(null, { status: 204 });
}