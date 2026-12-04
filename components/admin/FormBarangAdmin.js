"use client";

import { useActionState } from "react";
import Link from "next/link";
import { simpanBarang } from "@/app/admin/aksi";
import { KATEGORI } from "@/lib/data-barang";
import TombolKirim from "./TombolKirim";

const KOSONG = {
  kode: "",
  nama: "",
  kategori: "",
  harga: "",
  stok: "",
  satuan: "pcs",
};

function Kolom({ id, label, galat, children }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {galat && (
        <p id={`${id}-galat`} className="text-sm text-red-700">
          {galat}
        </p>
      )}
    </div>
  );
}

export default function FormBarangAdmin({ barang }) {
  const awal = barang
    ? { ...barang, harga: String(barang.harga), stok: String(barang.stok) }
    : KOSONG;
  const [keadaan, aksi] = useActionState(simpanBarang, {
    pesan: "",
    galat: {},
    isian: awal,
  });
  const { galat, isian } = keadaan;

  const kelas = (k) =>
    `rounded-lg border px-3 py-2 ${galat[k] ? "border-red-500" : "border-slate-300"}`;
  const aria = (k) => ({
    "aria-invalid": Boolean(galat[k]),
    "aria-describedby": galat[k] ? `${k}-galat` : undefined,
  });

  return (
    <form
      action={aksi}
      noValidate
      className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2"
    >
      {barang && <input type="hidden" name="id" value={barang.id} />}

      {keadaan.pesan && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-2 text-red-800 sm:col-span-2"
        >
          {keadaan.pesan}
        </p>
      )}

      <Kolom id="kode" label="Kode" galat={galat.kode}>
        <input
          id="kode"
          name="kode"
          defaultValue={isian.kode}
          placeholder="ATK-004"
          className={kelas("kode")}
          {...aria("kode")}
        />
      </Kolom>
      <Kolom id="nama" label="Nama barang" galat={galat.nama}>
        <input
          id="nama"
          name="nama"
          defaultValue={isian.nama}
          className={kelas("nama")}
          {...aria("nama")}
        />
      </Kolom>
      <Kolom id="kategori" label="Kategori" galat={galat.kategori}>
        <select
          key={isian.kategori}
          id="kategori"
          name="kategori"
          defaultValue={isian.kategori}
          className={kelas("kategori")}
          {...aria("kategori")}
        >
          <option value="">Pilih kategori</option>
          {KATEGORI.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </Kolom>
      <Kolom id="satuan" label="Satuan" galat={galat.satuan}>
        <input
          id="satuan"
          name="satuan"
          defaultValue={isian.satuan}
          className={kelas("satuan")}
          {...aria("satuan")}
        />
      </Kolom>
      <Kolom id="harga" label="Harga (Rp)" galat={galat.harga}>
        <input
          id="harga"
          name="harga"
          type="number"
          defaultValue={isian.harga}
          className={kelas("harga")}
          {...aria("harga")}
        />
      </Kolom>
      <Kolom id="stok" label="Stok" galat={galat.stok}>
        <input
          id="stok"
          name="stok"
          type="number"
          defaultValue={isian.stok}
          className={kelas("stok")}
          {...aria("stok")}
        />
      </Kolom>

      <div className="flex gap-3 sm:col-span-2">
        <TombolKirim>
          {barang ? "Simpan perubahan" : "Tambah barang"}
        </TombolKirim>
        <Link
          href="/admin/barang"
          className="rounded-lg border border-slate-300 px-4 py-2 font-semibold hover:bg-slate-50"
        >
          Batal
        </Link>
      </div>
    </form>
  );
}
