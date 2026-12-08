import FormBarangAdmin from "@/components/admin/FormBarangAdmin";
import { ambilKategoriTercache } from "@/lib/data-barang-server";

export const metadata = { title: "Tambah barang" };

export default async function TambahBarang() {
  const daftarKategori = await ambilKategoriTercache(); // pilihan kategori dari database
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Tambah barang</h1>
      <FormBarangAdmin daftarKategori={daftarKategori} />
    </div>
  );
}