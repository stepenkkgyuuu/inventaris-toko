import { Suspense } from "react";
import { notFound } from "next/navigation";
import FormBarangAdmin from "@/components/admin/FormBarangAdmin";
import { ambilBarang } from "@/lib/repo-barang";
import { ambilKategoriTercache } from "@/lib/data-barang-server";

export const metadata = { title: "Edit barang" };

export default function EditBarang({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Memuat data barang...</p>}>
      <IsiEditBarang params={params} />
    </Suspense>
  );
}

// Form edit membaca data TERBARU (tanpa cache) agar admin tidak menimpa perubahan dengan data lama
async function IsiEditBarang({ params }) {
  const { id } = await params;
  const [barang, daftarKategori] = await Promise.all([ambilBarang(id), ambilKategoriTercache()]);
  if (!barang) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Edit {barang.nama}</h1>
      <FormBarangAdmin barang={barang} daftarKategori={daftarKategori} />
    </div>
  );
}