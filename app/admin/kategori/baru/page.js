import FormKategori from "@/components/admin/FormKategori";

export const metadata = { title: "Tambah kategori" };

export default function TambahKategori() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Tambah kategori</h1>
      <FormKategori />
    </div>
  );
}