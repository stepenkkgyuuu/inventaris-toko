"use client";
import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import DialogKonfirmasi from "@/components/DialogKonfirmasi";

/**
 * Tombol hapus dengan konfirmasi. Dipakai untuk barang dan kategori:
 * aksi = Server Action penghapus (hapusBarangAksi / hapusKategoriAksi).
 */
export default function TombolHapus({ aksi, id, nama, judul = "Hapus data?", pesan }) {
  const [tanya, setTanya] = useState(false);
  const form = useRef(null);

  return (
    <form ref={form} action={aksi}>
      <input type="hidden" name="id" value={id} />
      <button
        type="button"
        onClick={() => setTanya(true)}
        className="rounded p-2 text-red-600 hover:bg-red-50"
        aria-label={`Hapus ${nama}`}
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
      {tanya && (
        <DialogKonfirmasi
          judul={judul}
          pesan={pesan ?? `${nama} akan dihapus.`}
          onYa={() => {
            setTanya(false);
            form.current.requestSubmit(); // kirim form -> Server Action
          }}
          onBatal={() => setTanya(false)}
        />
      )}
    </form>
  );
}