import Link from "next/link";
import { Boxes, PackageX, TriangleAlert, Wallet } from "lucide-react";
import KartuStatistik from "@/components/KartuStatistik";
import LabelStok from "@/components/LabelStok";
import { ambilBarangTercache } from "@/lib/data-barang-server";
import { ringkasanStok, statusStok } from "@/lib/barang";
import { formatRupiah } from "@/lib/format";
import { NAMA_TOKO } from "@/lib/toko";

export const metadata = {
  description:
    "Ringkasan persediaan Toko Maju Jaya: nilai persediaan, stok menipis, dan stok habis.",
};

export default async function Beranda() {
  const daftarBarang = await ambilBarangTercache();
  const ringkas = ringkasanStok(daftarBarang);
  const perluDiisi = daftarBarang
    .filter((b) => statusStok(b.stok) !== "tersedia")
    .sort((a, b) => a.stok - b.stok);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Selamat datang di {NAMA_TOKO}</h1>
        <p className="text-slate-600">
          Ringkasan persediaan dari data di server.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KartuStatistik
          label="Jenis barang"
          nilai={ringkas.jumlahJenis}
          ikon={Boxes}
        />
        <KartuStatistik
          label="Nilai persediaan"
          nilai={formatRupiah(ringkas.nilaiPersediaan)}
          ikon={Wallet}
        />
        <KartuStatistik
          label="Stok menipis"
          nilai={ringkas.menipis}
          ikon={TriangleAlert}
          peringatan={ringkas.menipis > 0}
        />
        <KartuStatistik
          label="Stok habis"
          nilai={ringkas.habis}
          ikon={PackageX}
          peringatan={ringkas.habis > 0}
        />
      </div>

      <section aria-labelledby="judul-perlu-diisi">
        <h2 id="judul-perlu-diisi" className="mb-3 text-lg font-bold">
          Perlu diisi ulang ({perluDiisi.length})
        </h2>
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {perluDiisi.map((b) => (
            <li
              key={b.id}
              className="flex items-center justify-between px-4 py-3"
            >
              <Link
                href={`/barang/${b.id}`}
                className="font-medium text-teal-700 hover:underline"
              >
                {b.nama}
              </Link>
              <LabelStok stok={b.stok} />
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/barang"
          className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800"
        >
          Kelola barang
        </Link>
        <Link
          href="/kasir"
          className="rounded-lg border border-teal-700 px-4 py-2 font-semibold text-teal-700 hover:bg-teal-50"
        >
          Buka kasir
        </Link>
      </div>
    </div>
  );
}
