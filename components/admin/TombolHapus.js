"use client";

import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { hapusBarangAksi } from "@/app/admin/aksi";
import DialogKonfirmasi from "../DialogKonfirmasi";

export default function TombolHapus({ barang }) {
  const [tanya, setTanya] = useState(false);
  const form = useRef(null);

  return (
    <form ref={form} action={hapusBarangAksi}>
      <input type="hidden" name="id" value={barang.id} />
      <button
        type="button"
        onClick={() => setTanya(true)}
        className="rounded p-2 text-red-600 hover:bg-red-50"
        aria-label={`Hapus ${barang.nama}`}
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
      {tanya && (
        <DialogKonfirmasi
          judul="Hapus barang?"
          pesan={`${barang.nama} (${barang.kode}) akan dihapus dari daftar.`}
          onYa={() => {
            setTanya(false);
            form.current.requestSubmit();
          }}
          onBatal={() => setTanya(false)}
        />
      )}
    </form>
  );
}
