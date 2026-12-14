import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import * as laporan from "@/lib/repo-laporan";
import { formatRupiah } from "@/lib/format";
import TabelData from "@/components/TabelData";
import LabelStok from "@/components/LabelStok";

export const metadata = { title: "Laporan" };

/** Satu kartu angka. */
function Kartu({ judul, nilai, catatan }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-500">{judul}</p>
      <p className="text-2xl font-bold">{nilai}</p>
      {catatan && <p className="text-sm text-slate-500">{catatan}</p>}
    </div>
  );
}

async function KontenLaporan() {
  await connection();

  const [ringkas, menipis, harian, bulanan, terlaris, perKategori] = await Promise.all([
    laporan.ambilRingkasan(),
    laporan.ambilStokMenipis(),
    laporan.ambilPenjualanHarian(),
    laporan.ambilPenjualanBulanan(),
    laporan.ambilTerlaris(),
    laporan.ambilPendapatanKategori(),
  ]);

  const puncak = Math.max(1, ...harian.map((h) => h.penjualan));

  return (
    <>
      <section aria-label="Ringkasan" className="grid gap-3 sm:grid-cols-4">
        <Kartu
          judul="Penjualan"
          nilai={formatRupiah(ringkas.penjualan)}
          catatan={`${ringkas.transaksi} transaksi`}
        />
        <Kartu
          judul="Nilai persediaan"
          nilai={formatRupiah(ringkas.nilai_persediaan)}
          catatan={`${ringkas.total_unit} unit`}
        />
        <Kartu judul="Jenis barang" nilai={ringkas.jenis_barang} />
        <Kartu
          judul="Stok perlu perhatian"
          nilai={`${ringkas.habis} habis · ${ringkas.menipis} menipis`}
        />
      </section>

      <section aria-labelledby="judul-menipis" className="space-y-2">
        <h2 id="judul-menipis" className="text-lg font-bold">
          Stok habis dan menipis (L01)
        </h2>
        <TabelData
          kolom={[
            { kunci: "kode", judul: "Kode" },
            { kunci: "nama", judul: "Nama barang" },
            { kunci: "stok", judul: "Stok", tampil: (b) => <LabelStok stok={b.stok} /> },
          ]}
          data={menipis}
          pesanKosong="Semua stok aman."
        />
      </section>

      <section aria-labelledby="judul-harian" className="space-y-2">
        <h2 id="judul-harian" className="text-lg font-bold">
          Penjualan per hari (L08)
        </h2>
        <ul className="space-y-1">
          {harian.map((h) => (
            <li key={h.tanggal} className="grid grid-cols-[7rem_1fr_9rem] items-center gap-3 text-sm">
              <span>{h.tanggal}</span>
              <span
                className="h-4 rounded bg-teal-600"
                style={{ width: `${(h.penjualan / puncak) * 100}%` }}
              />
              <span className="text-right">
                {formatRupiah(h.penjualan)} ({h.transaksi})
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="judul-terlaris" className="space-y-2">
          <h2 id="judul-terlaris" className="text-lg font-bold">
            Lima barang terlaris (L14)
          </h2>
          <TabelData
            kolom={[
              { kunci: "nama", judul: "Barang" },
              { kunci: "unit_terjual", judul: "Unit", rataKanan: true },
              {
                kunci: "pendapatan",
                judul: "Pendapatan",
                rataKanan: true,
                tampil: (b) => formatRupiah(b.pendapatan),
              },
            ]}
            data={terlaris}
            kunciBaris="kode"
            pesanKosong="Belum ada penjualan."
          />
        </section>

        <section aria-labelledby="judul-kategori" className="space-y-2">
          <h2 id="judul-kategori" className="text-lg font-bold">
            Pendapatan kotor per kategori (L15)
          </h2>
          <TabelData
            kolom={[
              { kunci: "kategori", judul: "Kategori" },
              { kunci: "unit", judul: "Unit", rataKanan: true },
              {
                kunci: "pendapatan_kotor",
                judul: "Pendapatan",
                rataKanan: true,
                tampil: (k) => formatRupiah(k.pendapatan_kotor),
              },
            ]}
            data={perKategori}
            kunciBaris="kategori"
            pesanKosong="Belum ada penjualan."
          />
        </section>
      </div>

      <section aria-labelledby="judul-bulanan" className="space-y-2">
        <h2 id="judul-bulanan" className="text-lg font-bold">
          Penjualan per bulan dan metode (L09)
        </h2>
        <TabelData
          kolom={[
            { kunci: "bulan", judul: "Bulan" },
            { kunci: "metode", judul: "Metode" },
            { kunci: "transaksi", judul: "Transaksi", rataKanan: true },
            {
              kunci: "penjualan",
              judul: "Penjualan",
              rataKanan: true,
              tampil: (b) => formatRupiah(b.penjualan),
            },
          ]}
          data={bulanan.map((b) => ({ ...b, id: `${b.bulan}-${b.metode}` }))}
          pesanKosong="Belum ada penjualan."
        />
      </section>

      <Link href="/admin/transaksi" className="inline-block font-semibold text-teal-700 hover:underline">
        Lihat riwayat transaksi →
      </Link>
    </>
  );
}

// Laporan dari query P13 (database/laporan.sql). Dibaca langsung tanpa cache: angka selalu terbaru.
export default function HalamanLaporan() {
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Laporan</h1>
      <Suspense fallback={<p className="text-slate-500">Memuat laporan…</p>}>
        <KontenLaporan />
      </Suspense>
    </div>
  );
}