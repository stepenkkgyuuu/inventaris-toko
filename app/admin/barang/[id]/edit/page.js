import { Suspense } from "react";
import { notFound } from "next/navigation";
import FormBarangAdmin from "@/components/admin/FormBarangAdmin";
import { ambilBarangTercache } from "@/lib/data-barang-server";
import { cariBarang } from "@/lib/barang";

export const metadata = { title: "Edit barang" };

async function KontenEdit({ params }) {
  const { id } = await params;
  const barang = cariBarang(await ambilBarangTercache(), id);
  if (!barang) notFound();

  return (
    <>
      <h1 className="text-2xl font-bold">Edit {barang.nama}</h1>
      <FormBarangAdmin barang={barang} />
    </>
  );
}

export default function EditBarang({ params }) {
  return (
    <div className="space-y-4">
      <Suspense fallback={<p className="text-slate-500">Memuat form…</p>}>
        <KontenEdit params={params} />
      </Suspense>
    </div>
  );
}