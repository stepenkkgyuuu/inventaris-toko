"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { masuk } from "@/app/admin/aksi";
import TombolKirim from "./TombolKirim";

export default function FormMasuk() {
  const dari = useSearchParams().get("dari") ?? "/admin";
  const [keadaan, aksi] = useActionState(masuk, {
    pesan: "",
    galat: {},
    nama: "",
  });

  return (
    <form
      action={aksi}
      noValidate
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
    >
      <input type="hidden" name="dari" value={dari} />
      {keadaan.pesan && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-red-800">
          {keadaan.pesan}
        </p>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor="nama" className="text-sm font-medium">
          Nama pengguna
        </label>
        <input
          id="nama"
          name="nama"
          autoComplete="username"
          defaultValue={keadaan.nama}
          aria-invalid={Boolean(keadaan.galat.nama)}
          className="rounded-lg border border-slate-300 px-3 py-2"
        />
        {keadaan.galat.nama && (
          <p className="text-sm text-red-700">{keadaan.galat.nama}</p>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="sandi" className="text-sm font-medium">
          Kata sandi
        </label>
        <input
          id="sandi"
          name="sandi"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(keadaan.galat.sandi)}
          className="rounded-lg border border-slate-300 px-3 py-2"
        />
        {keadaan.galat.sandi && (
          <p className="text-sm text-red-700">{keadaan.galat.sandi}</p>
        )}
      </div>
      <TombolKirim teksProses="Memeriksa…">Masuk</TombolKirim>
    </form>
  );
}
