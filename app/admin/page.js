import { Suspense } from "react";
import Link from "next/link";
import { ambilRingkasan } from "@/lib/repo-laporan";
import { formatRupiah } from "@/lib/format";

export const metadata = { title: "Dasbor" };

async function RingkasanDasbor() {
  const r = await ambilRingkasan();
  return (
    <>
      <p>
        {r.jenis_barang} jenis barang · nilai persediaan {formatRupiah(r.nilai_persediaan)} · {r.menipis} menipis ·{" "}
        {r.habis} habis
      </p>
      <p>
        {r.transaksi} transaksi · penjualan {formatRupiah(r.penjualan)}
      </p>
    </>
  );
}

// Sejak P16 angka dasbor dihitung MySQL (SUM, COUNT), bukan dari daftar barang di JavaScript
export default function DasborAdmin() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dasbor admin</h1>
      <Suspense fallback={<p className="text-slate-500">Memuat ringkasan dasbor…</p>}>
        <RingkasanDasbor />
      </Suspense>
      <div className="flex gap-3">
        <Link href="/admin/barang" className="inline-block rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">
          Kelola barang
        </Link>
        <Link
          href="/admin/laporan"
          className="inline-block rounded-lg border border-teal-700 px-4 py-2 font-semibold text-teal-700"
        >
          Laporan
        </Link>
      </div>
    </div>
  );
}