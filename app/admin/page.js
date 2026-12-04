import Link from "next/link";
import { ambilBarangTercache } from "@/lib/data-barang-server";
import { ringkasanStok } from "@/lib/barang";
import { formatRupiah } from "@/lib/format";

export const metadata = { title: "Dasbor" };

export default async function DasborAdmin() {
  const ringkas = ringkasanStok(await ambilBarangTercache());
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dasbor admin</h1>
      <p>
        {ringkas.jumlahJenis} jenis barang · nilai persediaan{" "}
        {formatRupiah(ringkas.nilaiPersediaan)} · {ringkas.menipis} menipis ·{" "}
        {ringkas.habis} habis
      </p>
      <Link
        href="/admin/barang"
        className="inline-block rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white"
      >
        Kelola barang
      </Link>
    </div>
  );
}
