import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ambilSesi } from "@/lib/sesi";
import { keluar } from "./aksi";
import TombolKirim from "@/components/admin/TombolKirim";

export const metadata = { title: { template: "%s — Admin", default: "Admin" } };

// Layout bersarang: membungkus semua halaman di /admin/...
export default function LayoutAdmin({ children }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Memeriksa sesi...</p>}>
      <PenjagaAdmin>{children}</PenjagaAdmin>
    </Suspense>
  );
}

// Membaca cookie = data waktu-permintaan harus di dalam Suspense (Cache Components)
async function PenjagaAdmin({ children }) {
  const sesi = await ambilSesi();
  if (!sesi) redirect("/login");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-teal-50 px-4 py-3">
        <p className="flex items-center gap-2 text-sm text-teal-900">
          <ShieldCheck size={18} aria-hidden="true" /> Masuk sebagai <strong>{sesi.nama}</strong>
        </p>
        <nav aria-label="Menu admin" className="flex gap-4 text-sm font-semibold text-teal-800">
          <Link href="/admin">Dasbor</Link>
          <Link href="/admin/barang">Barang</Link>
          <Link href="/admin/kategori">Kategori</Link>
          <Link href="/admin/transaksi">Transaksi</Link>
          <Link href="/admin/laporan">Laporan</Link>
        </nav>
        <form action={keluar}>
          <TombolKirim varian="garis" teksProses="Keluar...">
            Keluar
          </TombolKirim>
        </form>
      </div>
      {children}
    </div>
  );
}