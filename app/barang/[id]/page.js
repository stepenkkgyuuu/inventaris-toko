import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import LabelStok from "@/components/LabelStok";
import TombolKembali from "@/components/TombolKembali";
import { ambilBarangTercache, ambilBarangTercacheById } from "@/lib/data-barang-server";
import { barangSekategori } from "@/lib/barang";
import { formatRupiah } from "@/lib/format";

const GAMBAR_KATEGORI = {
  "Alat Tulis": "/gambar/kategori/alat-tulis-indo.png",
  Makanan: "/gambar/kategori/makanan-indo.png",
  Minuman: "/gambar/kategori/minuman-indo.png",
  Kebersihan: "/gambar/kategori/kebersihan-indo.png",
};

export async function generateStaticParams() {
  const daftarBarang = await ambilBarangTercache();
  return daftarBarang.map((b) => ({ id: String(b.id) }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const barang = await ambilBarangTercacheById(id);
  if (!barang) return { title: "Barang tidak ditemukan" };
  return {
    title: barang.nama,
    description: `${barang.nama} (${barang.kode}), kategori ${barang.kategori}, stok ${barang.stok} ${barang.satuan}.`,
  };
}

async function KontenDetailBarang({ params }) {
  const { id } = await params;
  const barang = await ambilBarangTercacheById(id); // SELECT … WHERE b.id = ?
  if (!barang) notFound();

  const daftarBarang = await ambilBarangTercache();
  const serupa = barangSekategori(daftarBarang, barang);
  const baris = [
    ["Kode", barang.kode],
    ["Kategori", barang.kategori],
    ["Harga", `${formatRupiah(barang.harga)} / ${barang.satuan}`],
    ["Stok", <LabelStok key="stok" stok={barang.stok} />],
    ["Nilai persediaan", formatRupiah(barang.harga * barang.stok)],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-5">
        <Image
          src={GAMBAR_KATEGORI[barang.kategori]}
          alt={`Ilustrasi kategori ${barang.kategori}`}
          width={160}
          height={120}
          className="rounded-xl border border-slate-200"
        />
        <div>
          <p className="text-sm text-slate-500">Barang #{barang.id}</p>
          <h1 className="text-2xl font-bold">{barang.nama}</h1>
        </div>
      </div>

      <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-[12rem_1fr]">
        {baris.map(([label, isi]) => (
          <div key={label} className="contents">
            <dt className="text-slate-500">{label}</dt>
            <dd className="font-medium">{isi}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="judul-serupa">
        <h2 id="judul-serupa" className="mb-2 text-lg font-bold">
          Barang lain di kategori {barang.kategori}
        </h2>
        <ul className="flex flex-wrap gap-2">
          {serupa.map((b) => (
            <li key={b.id}>
              <Link
                href={`/barang/${b.id}`}
                className="inline-block rounded-full border border-slate-300 bg-white px-3 py-1 text-sm hover:border-teal-700"
              >
                {b.nama}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default function DetailBarang({ params }) {
  return (
    <article className="space-y-6">
      <TombolKembali />
      <Suspense fallback={<p className="text-slate-500">Memuat detail barang...</p>}>
        <KontenDetailBarang params={params} />
      </Suspense>
    </article>
  );
}