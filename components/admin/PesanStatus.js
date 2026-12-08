import Link from "next/link";
import { CheckCircle2, AlertTriangle, X } from "lucide-react";

/** Teks per status. Teks dibuat di sini dari daftar tetap; URL hanya membawa kode status dan kode data. */
const TEKS = {
  barang: {
    ditambah: ["ok", (k) => `Barang ${k} berhasil ditambahkan.`],
    diubah: ["ok", (k) => `Barang ${k} berhasil diubah.`],
    dihapus: ["ok", (k) => `Barang ${k} berhasil dihapus.`],
    terpakai: [
      "gagal",
      (k) =>
        `Barang ${k} tidak bisa dihapus karena sudah pernah terjual. Ubah stoknya menjadi 0 bila tidak dijual lagi.`,
    ],
    "tidak-ada": ["gagal", () => "Barang sudah tidak ada."],
  },
  kategori: {
    ditambah: ["ok", (k) => `Kategori ${k} berhasil ditambahkan.`],
    diubah: ["ok", (k) => `Kategori ${k} berhasil diubah.`],
    dihapus: ["ok", (k) => `Kategori ${k} berhasil dihapus.`],
    terpakai: [
      "gagal",
      (k) => `Kategori ${k} tidak bisa dihapus karena masih dipakai barang. Pindahkan barangnya dulu.`,
    ],
    "tidak-ada": ["gagal", () => "Kategori sudah tidak ada."],
  },
};

/**
 * Pesan berhasil/gagal setelah Server Action redirect ke /admin/barang?status=...&kode=...
 * @param {{jenis: "barang" | "kategori", status?: string, kode?: string, tutup: string}} props tutup = URL tanpa status
 */
export default function PesanStatus({ jenis, status, kode = "", tutup }) {
  const isi = TEKS[jenis]?.[status];
  if (!isi) return null;
  const [nada, teks] = isi;
  const ok = nada === "ok";
  const Ikon = ok ? CheckCircle2 : AlertTriangle;

  return (
    <div
      role={ok ? "status" : "alert"}
      className={`flex items-start gap-3 rounded-lg px-4 py-3 ${
        ok ? "bg-green-50 text-green-900" : "bg-amber-50 text-amber-900"
      }`}
    >
      <Ikon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p className="flex-1">{teks(kode)}</p>
      <Link href={tutup} aria-label="Tutup pesan" className="rounded p-1 hover:bg-black/5">
        <X size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}