import { Suspense } from "react";
import { notFound } from "next/navigation";
import FormKategori from "@/components/admin/FormKategori";
import { ambilKategori } from "@/lib/repo-kategori";

export const metadata = { title: "Edit kategori" };

export default function EditKategori({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Memuat data kategori...</p>}>
      <IsiEditKategori params={params} />
    </Suspense>
  );
}

async function IsiEditKategori({ params }) {
  const { id } = await params;
  const kategori = await ambilKategori(id);
  if (!kategori) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Edit kategori {kategori.nama}</h1>
      <FormKategori kategori={kategori} />
    </div>
  );
}