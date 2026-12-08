import Link from "next/link";

/**
 * Pagination berupa tautan (?hal=2) untuk halaman yang datanya dibaca di server.
 * Berbeda dengan Paginasi (P6) yang memakai tombol dan state di browser.
 * @param {{halaman: number, jumlahHalaman: number, buatHref: (hal: number) => string}} props Halaman aktif dan pembuat URL
 */
export default function PaginasiTautan({ halaman, jumlahHalaman, buatHref }) {
  if (jumlahHalaman <= 1) return null;
  const nomor = Array.from({ length: jumlahHalaman }, (_, i) => i + 1);
  const kelas = "rounded-lg border px-3 py-1";

  return (
    <nav aria-label="Halaman" className="flex flex-wrap items-center gap-1">
      {halaman > 1 ? (
        <Link href={buatHref(halaman - 1)} className={`${kelas} border-slate-300`}>
          ‹ Sebelumnya
        </Link>
      ) : (
        <span className={`${kelas} border-slate-200 text-slate-400`}>‹ Sebelumnya</span>
      )}
      {nomor.map((n) => (
        <Link
          key={n}
          href={buatHref(n)}
          aria-current={n === halaman ? "page" : undefined}
          className={`grid h-9 w-9 place-items-center rounded-lg border ${
            n === halaman ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300"
          }`}
        >
          {n}
        </Link>
      ))}
      {halaman < jumlahHalaman ? (
        <Link href={buatHref(halaman + 1)} className={`${kelas} border-slate-300`}>
          Berikutnya ›
        </Link>
      ) : (
        <span className={`${kelas} border-slate-200 text-slate-400`}>Berikutnya ›</span>
      )}
    </nav>
  );
}