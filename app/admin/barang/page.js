import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { ambilBarangTercache } from "@/lib/data-barang-server";
import { formatRupiah } from "@/lib/format";
import LabelStok from "@/components/LabelStok";
import TabelData from "@/components/TabelData";
import TombolHapus from "@/components/admin/TombolHapus";

export const metadata = { title: "Kelola barang" };

export default async function KelolaBarang() {
  const daftar = [...(await ambilBarangTercache())].sort((a, b) =>
    a.kode.localeCompare(b.kode),
  );

  const kolom = [
    { kunci: "kode", judul: "Kode" },
    { kunci: "nama", judul: "Nama barang" },
    { kunci: "kategori", judul: "Kategori" },
    {
      kunci: "harga",
      judul: "Harga",
      rataKanan: true,
      tampil: (b) => formatRupiah(b.harga),
    },
    {
      kunci: "stok",
      judul: "Stok",
      tampil: (b) => <LabelStok stok={b.stok} />,
    },
    {
      kunci: "aksi",
      judul: "Aksi",
      tampil: (b) => (
        <div className="flex gap-1">
          <Link
            href={`/admin/barang/${b.id}/edit`}
            className="rounded p-2 text-teal-700 hover:bg-teal-50"
            aria-label={`Edit ${b.nama}`}
          >
            <Pencil size={16} aria-hidden="true" />
          </Link>
          <TombolHapus barang={b} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Kelola barang ({daftar.length})</h1>
        <Link
          href="/admin/barang/baru"
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus size={16} aria-hidden="true" /> Tambah barang
        </Link>
      </div>
      <TabelData kolom={kolom} data={daftar} pesanKosong="Belum ada barang." />
    </div>
  );
}
