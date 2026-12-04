import { formatRupiah } from "@/lib/format";

export default function RingkasanKategori({ data }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {data.map((k) => (
        <li
          key={k.kategori}
          className="rounded-xl border border-slate-200 bg-white p-4"
        >
          <p className="font-semibold text-slate-700">{k.kategori}</p>
          <p className="text-sm text-slate-500">{k.jumlah} barang</p>
          <p className="mt-2 text-lg font-bold">{formatRupiah(k.nilai)}</p>
        </li>
      ))}
    </ul>
  );
}
