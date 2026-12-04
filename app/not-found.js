import Link from "next/link";

// Untuk URL yang tidak cocok dengan rute mana pun, misalnya /kasirr
export default function HalamanTidakAda() {
  return (
    <div className="space-y-3 py-12 text-center">
      <p className="text-5xl font-bold text-slate-300">404</p>
      <h1 className="text-xl font-bold">Halaman tidak ditemukan</h1>
      <Link href="/" className="font-semibold text-teal-700 hover:underline">
        Kembali ke beranda
      </Link>
    </div>
  );
}
