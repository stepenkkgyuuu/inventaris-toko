import { revalidateTag } from "next/cache";
import { ambilSemuaBarang, simpanSemuaBarang } from "@/lib/repo-barang";
import { TAG_BARANG } from "@/lib/data-barang-server";
import { tambahBarang } from "@/lib/barang";
import { skemaBarang, galatPerKolom } from "@/lib/skema";
import { gagal, bacaJson, wajibAdmin } from "@/lib/respons";
import { ambilSesi } from "@/lib/sesi";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const kata = (searchParams.get("kata") ?? "").trim().toLowerCase();
  const kategori = searchParams.get("kategori") ?? "";

  const daftar = await ambilSemuaBarang();
  const hasil = daftar
    .filter(
      (b) =>
        !kata ||
        b.nama.toLowerCase().includes(kata) ||
        b.kode.toLowerCase().includes(kata),
    )
    .filter((b) => !kategori || b.kategori === kategori);

  return Response.json(hasil);
}

export async function POST(request) {
  const tolak = await wajibAdmin(ambilSesi);
  if (tolak) return tolak;

  const isian = await bacaJson(request);
  if (!isian) return gagal(400, "Body harus berupa JSON.");

  const hasil = skemaBarang.safeParse(isian);
  if (!hasil.success)
    return gagal(400, "Data barang tidak valid.", galatPerKolom(hasil));

  const daftar = await ambilSemuaBarang();
  if (daftar.some((b) => b.kode === hasil.data.kode)) {
    return gagal(409, `Kode ${hasil.data.kode} sudah dipakai barang lain.`, {
      kode: "Kode sudah dipakai barang lain.",
    });
  }

  const baru = tambahBarang(daftar, hasil.data);
  await simpanSemuaBarang(baru);
  revalidateTag(TAG_BARANG, { expire: 0 });

  const barang = baru.at(-1);
  return Response.json(barang, {
    status: 201,
    headers: { Location: `/api/barang/${barang.id}` },
  });
}
