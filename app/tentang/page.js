import { NAMA_TOKO } from "@/lib/toko";

export const metadata = { title: "Tentang" };

const TEKNOLOGI = [
  ["Next.js 16", "Kerangka React: routing berbasis folder, render di server"],
  ["React 19", "Membangun antarmuka dari komponen"],
  ["Tailwind CSS 4", "Gaya tampilan dengan class utilitas"],
  ["React Hook Form + Zod", "Form dan validasi data"],
  ["Vitest + Testing Library", "Pengujian otomatis"],
  ["MySQL (mulai Pertemuan 12)", "Penyimpanan data permanen"],
];

// Halaman statis: tanpa data dinamis, dibuat sekali saat build
export default function Tentang() {
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Tentang {NAMA_TOKO}</h1>
      <p>
        Aplikasi inventaris dan kasir ini dibangun selama pelatihan persiapan
        sertifikasi BNSP Junior Programmer. Setiap pertemuan menambah satu
        kemampuan, dari komponen React sampai database MySQL.
      </p>
      <table className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white text-left text-sm">
        <caption className="sr-only">Teknologi yang dipakai</caption>
        <thead className="bg-slate-100">
          <tr>
            <th scope="col" className="px-4 py-2">
              Teknologi
            </th>
            <th scope="col" className="px-4 py-2">
              Kegunaan
            </th>
          </tr>
        </thead>
        <tbody>
          {TEKNOLOGI.map(([nama, guna]) => (
            <tr key={nama} className="border-t border-slate-200">
              <td className="px-4 py-2 font-medium">{nama}</td>
              <td className="px-4 py-2">{guna}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
