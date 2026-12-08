import Link from "next/link";
import KatalogBarang from "@/components/KatalogBarang";
import { ambilBarangTercache, ambilKategoriTercache } from "@/lib/data-barang-server";

export const metadata = { title: "Barang", description: "Katalog barang Toko Maju Jaya." };

// Server Component membaca data; KatalogBarang (Client) menerima data lewat props
export default async function HalamanDaftarBarang() {
  const [daftar, kategori] = await Promise.all([ambilBarangTercache(), ambilKategoriTercache()]);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Katalog Barang</h1>
        <Link href="/admin/barang" className="text-sm font-semibold text-teal-700 hover:underline">
          Kelola barang (admin) →
        </Link>
      </div>
      <KatalogBarang daftar={daftar} daftarKategori={kategori.map((k) => k.nama)} />
    </>
  );
}