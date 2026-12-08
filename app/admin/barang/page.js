import { Suspense } from "react";
import Link from "next/link";
import Form from "next/form";
import { Pencil, Plus, Search } from "lucide-react";
import { cariBarangAdmin, UKURAN_HALAMAN } from "@/lib/repo-barang";
import { ambilKategoriTercache } from "@/lib/data-barang-server";
import { formatRupiah } from "@/lib/format";
import LabelStok from "@/components/LabelStok";
import TabelData from "@/components/TabelData";
import TombolHapus from "@/components/admin/TombolHapus";
import PesanStatus from "@/components/admin/PesanStatus";
import PaginasiTautan from "@/components/admin/PaginasiTautan";
import { hapusBarangAksi } from "../aksi";

export const metadata = { title: "Kelola barang" };

/**
 * Buat URL /admin/barang dengan kueri yang sama, mengganti sebagian nilainya.
 * @param {{q?: string, kategori?: string, hal?: number}} kueri Nilai kueri
 * @returns {string} URL
 */
function urlDaftar({ q = "", kategori = "", hal = 1 }) {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (kategori) p.set("kategori", kategori);
  if (hal > 1) p.set("hal", String(hal));
  const s = p.toString();
  return s ? `/admin/barang?${s}` : "/admin/barang";
}

export default function KelolaBarang({ searchParams }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Memuat daftar barang...</p>}>
      <IsiKelolaBarang searchParams={searchParams} />
    </Suspense>
  );
}

// Server Component dinamis: pencarian, filter, dan pagination dikerjakan MySQL (LIMIT/OFFSET).
// Halaman admin TIDAK memakai cache: admin selalu melihat data terbaru.
async function IsiKelolaBarang({ searchParams }) {
  const { q = "", kategori = "", hal = "1", status, kode } = await searchParams;
  const [hasil, daftarKategori] = await Promise.all([
    cariBarangAdmin({ kata: q, kategoriId: Number(kategori) || 0, halaman: Number(hal) || 1 }),
    ambilKategoriTercache(),
  ]);

  const kolom = [
    { kunci: "kode", judul: "Kode" },
    { kunci: "nama", judul: "Nama barang" },
    { kunci: "kategori", judul: "Kategori" },
    { kunci: "harga", judul: "Harga", rataKanan: true, tampil: (b) => formatRupiah(b.harga) },
    { kunci: "stok", judul: "Stok", tampil: (b) => <LabelStok stok={b.stok} /> },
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
          <TombolHapus
            aksi={hapusBarangAksi}
            id={b.id}
            nama={b.nama}
            judul="Hapus barang?"
            pesan={`${b.nama} (${b.kode}) akan dihapus dari daftar.`}
          />
        </div>
      ),
    },
  ];

  const dari = hasil.total === 0 ? 0 : (hasil.halaman - 1) * UKURAN_HALAMAN + 1;
  const sampai = dari === 0 ? 0 : dari + hasil.daftar.length - 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Kelola barang ({hasil.total})</h1>
        <Link
          href="/admin/barang/baru"
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus size={16} aria-hidden="true" /> Tambah barang
        </Link>
      </div>

      <PesanStatus jenis="barang" status={status} kode={kode} tutup={urlDaftar({ q, kategori, hal: hasil.halaman })} />

      {/* next/form: form GET yang berpindah halaman tanpa memuat ulang; nilainya menjadi ?q=...&kategori=... */}
      <Form action="/admin/barang" className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col text-sm">
          Cari nama atau kode
          <input
            name="q"
            type="search"
            defaultValue={q}
            className="mt-1 rounded-lg border border-slate-300 px-3 py-2"
            placeholder="sabun, ATK..."
          />
        </label>
        <label className="flex flex-col text-sm">
          Kategori
          <select name="kategori" defaultValue={kategori} className="mt-1 rounded-lg border border-slate-300 px-3 py-2">
            <option value="">Semua kategori</option>
            {daftarKategori.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        </label>
        <button className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white">
          <Search size={16} aria-hidden="true" /> Terapkan
        </button>
        {(q || kategori) && (
          <Link href="/admin/barang" className="px-2 py-2 text-sm text-teal-700 hover:underline">
            Hapus filter
          </Link>
        )}
      </Form>

      <p className="text-sm text-slate-600">
        {hasil.total === 0
          ? "Tidak ada barang yang cocok."
          : `Menampilkan ${dari}-${sampai} dari ${hasil.total} barang halaman ${hasil.halaman} dari ${hasil.jumlahHalaman}`}
      </p>

      <TabelData kolom={kolom} data={hasil.daftar} pesanKosong="Tidak ada barang yang cocok." />

      <PaginasiTautan
        halaman={hasil.halaman}
        jumlahHalaman={hasil.jumlahHalaman}
        buatHref={(h) => urlDaftar({ q, kategori, hal: h })}
      />
    </div>
  );
}