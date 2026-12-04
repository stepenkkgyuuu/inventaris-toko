import FormBarangAdmin from "@/components/admin/FormBarangAdmin";

export const metadata = { title: "Tambah barang" };

export default function TambahBarang() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Tambah barang</h1>
      <FormBarangAdmin />
    </div>
  );
}
