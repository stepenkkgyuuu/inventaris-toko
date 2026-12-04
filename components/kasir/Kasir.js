"use client";

import { useState } from "react";
import { panggilApi } from "@/lib/klien-api";
import { useKeranjang } from "@/context/KeranjangContext";
import { kurangiStok } from "@/lib/keranjang";
import PilihBarang from "./PilihBarang";
import Keranjang from "./Keranjang";
import RingkasanBelanja from "./RingkasanBelanja";
import FormPembayaran from "./FormPembayaran";
import Struk from "./Struk";

export default function Kasir({ barangAwal }) {
  const [daftar, setDaftar] = useState(barangAwal);
  const [struk, setStruk] = useState(null);
  const [galat, setGalat] = useState("");
  const { item, ringkasan, kosongkan } = useKeranjang();

  async function bayar(isian) {
    setGalat("");
    const { ok, data } = await panggilApi("/api/transaksi", "POST", {
      item: item.map((i) => ({ id: i.id, jumlah: i.jumlah })),
      ...isian,
    });
    if (!ok) {
      setGalat(data?.pesan ?? "Transaksi gagal.");
      return false;
    }
    setDaftar((lama) => kurangiStok(lama, item));
    setStruk({ ...data, waktu: new Date(data.waktu).toLocaleString("id-ID") });
    kosongkan();
    return true;
  }

  if (struk) return <Struk data={struk} onSelesai={() => setStruk(null)} />;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <section className="lg:col-span-3" aria-labelledby="judul-pilih">
        <h2 id="judul-pilih" className="mb-3 text-lg font-bold">
          Pilih barang
        </h2>
        <PilihBarang daftar={daftar} />
      </section>
      <section
        className="space-y-4 lg:col-span-2"
        aria-labelledby="judul-keranjang"
      >
        <h2 id="judul-keranjang" className="text-lg font-bold">
          Keranjang ({ringkasan.jumlahUnit})
        </h2>
        <Keranjang />
        <RingkasanBelanja />
        {galat && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-4 py-2 text-red-800"
          >
            {galat}
          </p>
        )}
        <FormPembayaran
          total={ringkasan.total}
          nonaktif={item.length === 0}
          onBayar={bayar}
        />
      </section>
    </div>
  );
}
