"use client";
import { KATEGORI } from "@/lib/data-barang";

export default function KontrolDaftar({ kueri, onUbah, daftarKategori = KATEGORI }) {
  const adaFilter = Boolean(kueri.kata || kueri.kategori);

  return (
    <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <label className="flex flex-1 flex-col text-sm">
        Cari nama atau kode
        <input
          type="search"
          value={kueri.kata}
          onChange={(e) => onUbah({ kata: e.target.value, halaman: 1 })}
          placeholder="Buku, ATK-001..."
          className="mt-1 rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <label className="flex flex-col text-sm">
        Kategori
        <select
          value={kueri.kategori}
          onChange={(e) => onUbah({ kategori: e.target.value, halaman: 1 })}
          className="mt-1 rounded-lg border border-slate-300 px-3 py-2"
        >
          <option value="">Semua kategori</option>
          {daftarKategori.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col text-sm">
        Urutkan
        <select
          value={kueri.urut}
          onChange={(e) => onUbah({ urut: e.target.value, halaman: 1 })}
          className="mt-1 rounded-lg border border-slate-300 px-3 py-2"
        >
          <option value="kode">Kode (A-Z)</option>
          <option value="nama">Nama (A-Z)</option>
          <option value="harga-naik">Harga terendah</option>
          <option value="harga-turun">Harga tertinggi</option>
          <option value="stok-sedikit">Stok tersedikit</option>
        </select>
      </label>

      <label className="flex flex-col text-sm">
        Per halaman
        <select
          value={kueri.perHalaman ?? 5}
          onChange={(e) => onUbah({ perHalaman: Number(e.target.value), halaman: 1 })}
          className="mt-1 rounded-lg border border-slate-300 px-3 py-2"
        >
          {[5, 10, 20].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      {adaFilter && (
        <button
          type="button"
          onClick={() => onUbah({ kata: "", kategori: "", halaman: 1 })}
          className="rounded-lg px-3 py-2 text-sm font-medium text-teal-700 hover:bg-teal-50"
        >
          Reset
        </button>
      )}
    </div>
  );
}