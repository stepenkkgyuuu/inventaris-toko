"use client";

import { useFetch } from "@/hooks/useFetch";
import { KATEGORI } from "@/lib/data-barang";
import { ringkasanPerKategori } from "@/lib/barang";

export default function JumlahKategori() {
  const { data, memuat, galat } = useFetch("/data/barang.json");

  if (memuat)
    return <p className="text-slate-600">Memuat jumlah per kategori…</p>;
  if (galat)
    return (
      <p role="alert" className="text-red-700">
        {galat}
      </p>
    );

  const ringkas = ringkasanPerKategori(data, KATEGORI);

  return (
    <ul className="rounded-xl border border-slate-200 bg-white p-4">
      {ringkas.map((k) => (
        <li key={k.kategori} className="flex justify-between py-1">
          <span>{k.kategori}</span>
          <span className="font-semibold">{k.jumlah} barang</span>
        </li>
      ))}
    </ul>
  );
}
