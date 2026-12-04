"use client";

import { useState } from "react";
import Link from "next/link";
import KontrolDaftar from "./KontrolDaftar";
import Paginasi from "./Paginasi";
import TabelData from "./TabelData";
import LabelStok from "./LabelStok";
import { terapkanKueri } from "@/lib/kueri";
import { formatRupiah } from "@/lib/format";
import { useDebounce } from "@/hooks/useDebounce";

const KUERI_AWAL = { kata: "", kategori: "", urut: "nama-naik", halaman: 1 };

export default function KatalogBarang({ daftar }) {
  const [kueri, setKueri] = useState(KUERI_AWAL);
  const kataTunda = useDebounce(kueri.kata, 300);
  const hasil = terapkanKueri(daftar, { ...kueri, kata: kataTunda });

  const ubahKueri = (perubahan) =>
    setKueri((lama) => ({ ...lama, ...perubahan, halaman: 1 }));
  const pindahHalaman = (h) => setKueri((lama) => ({ ...lama, halaman: h }));

  const kolom = [
    { kunci: "kode", judul: "Kode" },
    {
      kunci: "nama",
      judul: "Nama barang",
      tampil: (b) => (
        <Link
          href={`/barang/${b.id}`}
          className="font-medium text-teal-700 hover:underline"
        >
          {b.nama}
        </Link>
      ),
    },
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
  ];

  return (
    <div className="space-y-4">
      <KontrolDaftar kueri={kueri} onUbah={ubahKueri} />
      <p className="text-sm text-slate-600" aria-live="polite">
        {hasil.total === daftar.length
          ? `${hasil.total} barang`
          : `${hasil.total} dari ${daftar.length} barang cocok`}
      </p>
      <TabelData
        kolom={kolom}
        data={hasil.data}
        pesanKosong="Tidak ada barang yang cocok dengan pencarian."
      />
      <Paginasi
        halaman={hasil.halaman}
        totalHalaman={hasil.totalHalaman}
        onPindah={pindahHalaman}
      />
    </div>
  );
}
