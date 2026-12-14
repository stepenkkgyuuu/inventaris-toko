import Link from "next/link";
import { notFound } from "next/navigation";
import { ambilStruk } from "@/lib/repo-laporan";
import { formatRupiah } from "@/lib/format";

export const metadata = { title: "Detail transaksi" };

// Struk lengkap (L12): kepala dari transaksi + pelanggan, rincian dari detail_transaksi + barang
export default async function DetailTransaksi({ params }) {
  const { nomor } = await params;
  const s = await ambilStruk(nomor);
  if (!s) notFound();

  return (
    <div className="space-y-4">
      <Link href="/admin/transaksi" className="text-sm text-teal-700 hover:underline">
        ← Riwayat transaksi
      </Link>
      <article className="max-w-md space-y-3 rounded-xl border border-slate-200 bg-white p-6 font-mono text-sm">
        <header className="text-center">
          <h1 className="text-base font-bold">{s.nomor}</h1>
          <p>{s.waktu}</p>
          <p>Pelanggan: {s.pelanggan}</p>
        </header>
        <ul className="space-y-1 border-y border-dashed border-slate-300 py-2">
          {s.item.map((i) => (
            <li key={i.id} className="flex justify-between gap-2">
              <span>
                {i.nama} x {i.jumlah} @ {formatRupiah(i.harga)}
              </span>
              <span>{formatRupiah(i.subtotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1">
          {[
            ["Subtotal", formatRupiah(s.subtotal)],
            [`Diskon ${s.persen}%`, formatRupiah(s.diskon)],
            ["Total", formatRupiah(s.total)],
            [`Bayar (${s.metode.toUpperCase()})`, formatRupiah(s.bayar)],
            ["Kembalian", formatRupiah(s.kembalian)],
          ].map(([k, v]) => (
            <div key={k} className={`flex justify-between ${k === "Total" ? "font-bold" : ""}`}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </article>
    </div>
  );
}