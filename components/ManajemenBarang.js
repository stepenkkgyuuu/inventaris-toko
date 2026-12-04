"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Boxes,
  Minus,
  PackageX,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import FormBarang from "./FormBarang";
import KontrolDaftar from "./KontrolDaftar";
import Paginasi from "./Paginasi";
import DialogKonfirmasi from "./DialogKonfirmasi";
import KartuStatistik from "./KartuStatistik";
import LabelStok from "./LabelStok";
import TabelData from "./TabelData";
import { KATEGORI } from "@/lib/data-barang";
import { ringkasanStok } from "@/lib/barang";
import { formatRupiah } from "@/lib/format";
import { PILIHAN_URUT, terapkanKueri } from "@/lib/kueri";
import { panggilApi } from "@/lib/klien-api";
import { useDebounce } from "@/hooks/useDebounce";
import { NAMA_TOKO } from "@/lib/toko";

const KUERI_AWAL = { kata: "", kategori: "", urut: "nama-naik", halaman: 1 };
const JEDA_CARI = 300; // ms

function kueriDariUrl(params) {
  const kategori = params.get("kategori");
  const urut = params.get("urut");
  const halaman = Number(params.get("halaman"));
  return {
    kata: params.get("kata") ?? "",
    kategori: KATEGORI.includes(kategori) ? kategori : "",
    urut: PILIHAN_URUT[urut] ? urut : KUERI_AWAL.urut,
    halaman: Number.isInteger(halaman) && halaman > 0 ? halaman : 1,
  };
}

export default function ManajemenBarang({ barangAwal }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [daftar, setDaftar] = useState(barangAwal); // sumber kebenaran ada di server
  const [diedit, setDiedit] = useState(null);
  const [akanDihapus, setAkanDihapus] = useState(null);
  const [pesan, setPesan] = useState(null); // { jenis, teks }
  const [sibuk, setSibuk] = useState(false); // mencegah klik ganda pada tombol stok
  const [kueri, setKueri] = useState(() => kueriDariUrl(params));

  const kataTunda = useDebounce(kueri.kata, JEDA_CARI);
  const ringkas = ringkasanStok(daftar);
  const hasil = terapkanKueri(daftar, { ...kueri, kata: kataTunda });

  useEffect(() => {
    document.title = `Barang (${daftar.length}) · ${NAMA_TOKO}`;
  }, [daftar.length]);

  useEffect(() => {
    const p = new URLSearchParams();
    if (kataTunda) p.set("kata", kataTunda);
    if (kueri.kategori) p.set("kategori", kueri.kategori);
    if (kueri.urut !== KUERI_AWAL.urut) p.set("urut", kueri.urut);
    if (hasil.halaman > 1) p.set("halaman", String(hasil.halaman));
    const teks = p.toString();
    router.replace(teks ? `${pathname}?${teks}` : pathname, { scroll: false });
  }, [kataTunda, kueri.kategori, kueri.urut, hasil.halaman, pathname, router]);

  const ubahKueri = (perubahan) =>
    setKueri((lama) => ({ ...lama, ...perubahan, halaman: 1 }));
  const pindahHalaman = (h) => setKueri((lama) => ({ ...lama, halaman: h }));
  const galatkan = (data, cadangan) =>
    setPesan({ jenis: "galat", teks: data?.pesan ?? cadangan });
  const ganti = (barang) =>
    setDaftar((lama) => lama.map((b) => (b.id === barang.id ? barang : b)));

  async function simpan(isian) {
    const { ok, data } = diedit
      ? await panggilApi(`/api/barang/${diedit.id}`, "PUT", isian)
      : await panggilApi("/api/barang", "POST", isian);
    if (!ok) {
      galatkan(data, "Gagal menyimpan barang.");
      return { ok: false, galat: data?.galat };
    }
    if (diedit) {
      ganti(data);
      setPesan({ jenis: "sukses", teks: `${data.nama} berhasil diperbarui.` });
      setDiedit(null);
    } else {
      setDaftar((lama) => [...lama, data]);
      setPesan({ jenis: "sukses", teks: `${data.nama} berhasil ditambahkan.` });
    }
    return { ok: true };
  }

  async function konfirmasiHapus() {
    const target = akanDihapus;
    setAkanDihapus(null);
    const { ok, data } = await panggilApi(`/api/barang/${target.id}`, "DELETE");
    if (!ok) return galatkan(data, "Gagal menghapus barang.");
    setDaftar((lama) => lama.filter((b) => b.id !== target.id));
    setPesan({ jenis: "sukses", teks: `${target.nama} dihapus.` });
    if (diedit?.id === target.id) setDiedit(null);
  }

  async function ubahStok(barang, selisih) {
    setSibuk(true);
    const { ok, data } = await panggilApi(`/api/barang/${barang.id}`, "PUT", {
      ...barang,
      harga: String(barang.harga),
      stok: String(barang.stok + selisih),
    });
    setSibuk(false);
    if (!ok) return galatkan(data, "Gagal mengubah stok.");
    ganti(data);
  }

  const tombolStok =
    "rounded bg-slate-200 p-1 text-slate-800 hover:bg-slate-300 disabled:opacity-40";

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
      tampil: (b) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => ubahStok(b, -1)}
            disabled={sibuk || b.stok === 0 || diedit?.id === b.id}
            className={tombolStok}
            aria-label={`Kurangi stok ${b.nama}`}
          >
            <Minus size={14} aria-hidden="true" />
          </button>
          <LabelStok stok={b.stok} />
          <button
            type="button"
            onClick={() => ubahStok(b, 1)}
            disabled={sibuk || diedit?.id === b.id}
            className={tombolStok}
            aria-label={`Tambah stok ${b.nama}`}
          >
            <Plus size={14} aria-hidden="true" />
          </button>
        </div>
      ),
    },
    {
      kunci: "aksi",
      judul: "Aksi",
      tampil: (b) => (
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setDiedit(b)}
            className="rounded p-2 text-teal-700 hover:bg-teal-50"
            aria-label={`Edit ${b.nama}`}
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setAkanDihapus(b)}
            className="rounded p-2 text-red-600 hover:bg-red-50"
            aria-label={`Hapus ${b.nama}`}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KartuStatistik
          label="Jenis barang"
          nilai={ringkas.jumlahJenis}
          ikon={Boxes}
        />
        <KartuStatistik
          label="Nilai persediaan"
          nilai={formatRupiah(ringkas.nilaiPersediaan)}
          ikon={Wallet}
        />
        <KartuStatistik
          label="Stok menipis"
          nilai={ringkas.menipis}
          ikon={TriangleAlert}
          peringatan={ringkas.menipis > 0}
        />
        <KartuStatistik
          label="Stok habis"
          nilai={ringkas.habis}
          ikon={PackageX}
          peringatan={ringkas.habis > 0}
        />
      </div>

      <div id="tambah-barang">
        <FormBarang
          key={diedit?.id ?? "baru"}
          nilaiAwal={diedit}
          daftar={daftar}
          onSimpan={simpan}
          onBatal={() => setDiedit(null)}
        />
      </div>

      {pesan && (
        <p
          role={pesan.jenis === "galat" ? "alert" : "status"}
          className={`rounded-lg px-4 py-2 ${pesan.jenis === "galat" ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}
        >
          {pesan.teks}
        </p>
      )}

      <KontrolDaftar kueri={kueri} onUbah={ubahKueri} />

      <p className="text-sm text-slate-600" aria-live="polite">
        {hasil.total === daftar.length
          ? `${hasil.total} barang`
          : `${hasil.total} dari ${daftar.length} barang cocok`}
      </p>

      <TabelData
        kolom={kolom}
        data={hasil.data}
        pesanKosong={
          daftar.length === 0
            ? "Belum ada barang. Tambahkan lewat form di atas."
            : "Tidak ada barang yang cocok dengan pencarian."
        }
      />

      <Paginasi
        halaman={hasil.halaman}
        totalHalaman={hasil.totalHalaman}
        onPindah={pindahHalaman}
      />

      {akanDihapus && (
        <DialogKonfirmasi
          judul="Hapus barang?"
          pesan={`${akanDihapus.nama} (${akanDihapus.kode}) akan dihapus dari daftar.`}
          onYa={konfirmasiHapus}
          onBatal={() => setAkanDihapus(null)}
        />
      )}
    </div>
  );
}
