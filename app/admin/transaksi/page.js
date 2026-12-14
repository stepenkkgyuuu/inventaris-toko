import { Suspense } from "react";
import Link from "next/link";
import { ambilRiwayat } from "@/lib/repo-laporan";
import { formatRupiah } from "@/lib/format";
import TabelData from "@/components/TabelData";
import PaginasiTautan from "@/components/admin/PaginasiTautan";

export const metadata = { title: "Riwayat transaksi" };

const kolom = [
  {
    kunci: "nomor",
    judul: "Nomor",
    tampil: (t) => (
      <Link href={`/admin/transaksi/${t.nomor}`} className="font-medium text-teal-700 hover:underline">
        {t.nomor}
      </Link>
    ),
  },
  { kunci: "waktu", judul: "Waktu" },
  { kunci: "pelanggan", judul: "Pelanggan" },
  { kunci: "metode", judul: "Metode", tampil: (t) => t.metode.toUpperCase() },
  { kunci: "total", judul: "Total", rataKanan: true, tampil: (t) => formatRupiah(t.total) },
];

async function KontenRiwayat({ searchParams }) {
  const { hal = "1" } = await searchParams;
  const r = await ambilRiwayat({ halaman: Number(hal) || 1 });

  return (
    <>
      <h1 className="text-2xl font-bold">Riwayat transaksi ({r.total})</h1>
      <TabelData kolom={kolom} data={r.daftar} pesanKosong="Belum ada transaksi." />
      <PaginasiTautan
        halaman={r.halaman}
        jumlahHalaman={r.jumlahHalaman}
        buatHref={(h) => (h > 1 ? `/admin/transaksi?hal=${h}` : "/admin/transaksi")}
      />
    </>
  );
}

// Riwayat (L13): terbaru di atas, 10 per halaman, pelanggan umum tampil "Umum"
export default function RiwayatTransaksi({ searchParams }) {
  return (
    <div className="space-y-4">
      <Suspense fallback={<p className="text-slate-500">Memuat riwayat transaksi…</p>}>
        <KontenRiwayat searchParams={searchParams} />
      </Suspense>
    </div>
  );
}