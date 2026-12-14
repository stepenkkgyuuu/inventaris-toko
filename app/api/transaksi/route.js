import { revalidateTag } from "next/cache";
import { simpanPenjualan, GalatPenjualan } from "@/lib/repo-transaksi";
import { TAG_BARANG } from "@/lib/data-barang-server";
import { gagal, bacaJson } from "@/lib/respons";

// POST /api/transaksi — body: { item: [{ id, jumlah }], pelanggan_id, metode, bayar } → 201 struk | 400 | 404 | 409
export async function POST(request) {
  const isian = await bacaJson(request);
  if (!isian) return gagal(400, "Body harus berupa JSON.");

  let struk;
  try {
    struk = await simpanPenjualan(isian);
  } catch (err) {
    if (err instanceof GalatPenjualan) return gagal(err.status, err.message, err.galat);
    throw err;
  }

  revalidateTag(TAG_BARANG, { expire: 0 });
  return Response.json(struk, { status: 201 });
}