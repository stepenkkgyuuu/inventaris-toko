"use client";
import { useActionState } from "react";
import Link from "next/link";
import { simpanKategori } from "@/app/admin/aksi";
import { formatRupiah } from "@/lib/format";
import TombolKirim from "./TombolKirim";

const KOSONG = { kode: "", nama: "", keterangan: "" };

/** Pesan galat di bawah kolom. Didefinisikan DI LUAR komponen form (aturan react-hooks/static-components). */
function Galat({ id, teks }) {
  if (!teks) return null;
  return (
    <p id={`${id}-galat`} className="text-sm text-red-700">
      {teks}
    </p>
  );
}

/** Form tambah/ubah kategori lewat Server Action simpanKategori. */
export default function FormKategori({ kategori }) {
  const awal = kategori ? { ...kategori, keterangan: kategori.keterangan ?? "" } : KOSONG;
  const [keadaan, aksi] = useActionState(simpanKategori, { pesan: "", galat: {}, isian: awal });
  const { galat, isian } = keadaan;

  const kelas = (k) => `rounded-lg border px-3 py-2 ${galat[k] ? "border-red-500" : "border-slate-300"}`; const aria = (k) => ({ "aria-invalid": Boolean(galat[k]), "aria-describedby": galat[k] ? `${k}-galat` : undefined,
  });

  return (
    <form action={aksi} noValidate className="grid max-w-xl gap-4 rounded-xl border border-slate-200 bg-white p-5">
      {kategori && <input type="hidden" name="id" value={kategori.id} />}
      {keadaan.pesan && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-red-800">
          {keadaan.pesan}
        </p>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor="kode" className="text-sm font-medium">
          Kode (3 huruf)
        </label>
        <input
          id="kode"
          name="kode"
          defaultValue={isian.kode}
          placeholder="BMB"
          className={kelas("kode")}
          {...aria("kode")}
        />
        <Galat id="kode" teks={galat.kode} />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="nama" className="text-sm font-medium">
          Nama kategori
        </label>
        <input id="nama" name="nama" defaultValue={isian.nama} className={kelas("nama")} {...aria("nama")} />
        <Galat id="nama" teks={galat.nama} />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="keterangan" className="text-sm font-medium">
          Keterangan (boleh kosong)
        </label>
        <textarea
          id="keterangan"
          name="keterangan"
          rows={2}
          defaultValue={isian.keterangan}
          className={kelas("keterangan")}
          {...aria("keterangan")}
        />
        <Galat id="keterangan" teks={galat.keterangan} />
      </div>

      {kategori && (
        <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-slate-500">Jumlah barang</p>
            <p className="font-semibold text-slate-900">{kategori.jumlah_barang ?? 0} jenis</p>
          </div>
          <div>
            <p className="text-slate-500">Total sisa stok</p>
            <p className="font-semibold text-slate-900">
              {Number(kategori.total_stok ?? 0).toLocaleString("id-ID")}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Total harga</p>
            <p className="font-semibold text-slate-900">
              {formatRupiah(Number(kategori.total_harga ?? 0))}
            </p>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <TombolKirim>{kategori ? "Simpan perubahan" : "Tambah kategori"}</TombolKirim>
        <Link
          href="/admin/kategori"
          className="rounded-lg px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50"
        >
          Batal
        </Link>
      </div>
    </form>
  );
}