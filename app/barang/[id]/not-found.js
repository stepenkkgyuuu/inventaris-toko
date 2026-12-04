import Link from "next/link";
import { PackageX } from "lucide-react";

export default function BarangTidakDitemukan() {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-8 text-center">
      <PackageX
        className="mx-auto text-slate-400"
        size={40}
        aria-hidden="true"
      />
      <h1 className="text-xl font-bold">Barang tidak ditemukan</h1>
      <p className="text-slate-600">
        Barang dengan nomor tersebut tidak ada atau sudah dihapus.
      </p>
      <Link
        href="/barang"
        className="inline-block font-semibold text-teal-700 hover:underline"
      >
        Lihat semua barang
      </Link>
    </div>
  );
}
