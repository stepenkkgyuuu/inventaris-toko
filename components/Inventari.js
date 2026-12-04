// "use client";

// import { useState } from "react";
// import { Boxes, PackageX, Plus, RotateCcw, TriangleAlert, Wallet } from "lucide-react";
// import Bagian from "./Bagian";
// import FormBarang from "./FormBarang";
// import KartuBarang from "./KartuBarang";
// import KartuStatistik from "./KartuStatistik";
// import LabelStok from "./LabelStok";
// import RingkasanKategori from "./RingkasanKategori";
// import TabelData from "./TabelData";
// import Tombol from "./Tombol";
// import { KATEGORI } from "@/lib/data-barang";
// import {
//   buatKode,
//   idBerikut,
//   kelompokkanPerKategori,
//   ringkasanPerKategori,
//   ringkasanStok,
// } from "@/lib/barang";
// import { formatRupiah } from "@/lib/format";

// const KOLOM = [
//   { kunci: "kode", judul: "Kode" },
//   { kunci: "nama", judul: "Nama barang" },
//   { kunci: "kategori", judul: "Kategori" },
//   { kunci: "harga", judul: "Harga", rataKanan: true, tampil: (b) => formatRupiah(b.harga) },
//   { kunci: "stok", judul: "Stok", tampil: (b) => <LabelStok stok={b.stok} /> },
// ];

// export default function Inventaris({ dataAwal }) {
//   const [barang, setBarang] = useState(dataAwal);
//   const [formTerbuka, setFormTerbuka] = useState(false);

//   const ringkas = ringkasanStok(barang);
//   const perKategori = kelompokkanPerKategori(barang);
//   const ringkasKategori = ringkasanPerKategori(barang, KATEGORI);

//   function tambahBarang(data) {
//     setBarang((lama) => [
//       ...lama,
//       { id: idBerikut(lama), kode: buatKode(data.kategori, lama), ...data },
//     ]);
//     setFormTerbuka(false);
//   }

//   function ubahStok(id, selisih) {
//     setBarang((lama) =>
//       lama.map((b) => (b.id === id ? { ...b, stok: Math.max(0, b.stok + selisih) } : b))
//     );
//   }

//   function hapusBarang(b) {
//     if (window.confirm(`Hapus "${b.nama}" dari inventaris?`)) {
//       setBarang((lama) => lama.filter((x) => x.id !== b.id));
//     }
//   }

//   function resetData() {
//     setBarang(dataAwal);
//     setFormTerbuka(false);
//   }

//   return (
//     <>
//       <div className="flex flex-wrap items-center justify-between gap-3">
//         <h1 className="text-2xl font-bold">Katalog Inventaris</h1>
//         <Tombol ikon={Plus} onClick={() => setFormTerbuka((terbuka) => !terbuka)}>
//           {formTerbuka ? "Tutup form" : "Tambah barang"}
//         </Tombol>
//       </div>

//       {formTerbuka && (
//         <FormBarang onSimpan={tambahBarang} onBatal={() => setFormTerbuka(false)} />
//       )}

//       <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
//         <KartuStatistik label="Jenis barang" nilai={ringkas.jumlahJenis} ikon={Boxes} />
//         <KartuStatistik label="Nilai persediaan" nilai={formatRupiah(ringkas.nilaiPersediaan)} ikon={Wallet} />
//         <KartuStatistik label="Stok menipis" nilai={ringkas.menipis} ikon={TriangleAlert} peringatan={ringkas.menipis > 0} />
//         <KartuStatistik label="Stok habis" nilai={ringkas.habis} ikon={PackageX} peringatan={ringkas.habis > 0} />
//       </div>

//       <Bagian id="ringkasan" judul="Ringkasan per kategori">
//         <RingkasanKategori data={ringkasKategori} />
//       </Bagian>

//       <Bagian
//         id="katalog"
//         judul="Katalog per kategori"
//         keterangan={`${KATEGORI.length} kategori, ${barang.length} barang`}
//       >
//         <div className="mb-4 flex justify-end">
//           <Tombol varian="garis" ikon={RotateCcw} onClick={resetData}>Reset data</Tombol>
//         </div>
//         {KATEGORI.map((kat) => (
//           <div key={kat} className="mb-8">
//             <h3 className="mb-3 font-semibold text-slate-700">
//               {kat}{" "}
//               <span className="text-sm font-normal text-slate-500">
//                 ({perKategori[kat]?.length ?? 0})
//               </span>
//             </h3>
//             <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
//               {(perKategori[kat] ?? []).map((b) => (
//                 <KartuBarang
//                   key={b.id}
//                   barang={b}
//                   onUbahStok={ubahStok}
//                   onHapus={hapusBarang}
//                 />
//               ))}
//             </div>
//           </div>
//         ))}
//       </Bagian>

//       <Bagian id="tabel" judul="Tabel barang">
//         <TabelData kolom={KOLOM} data={barang} pesanKosong="Belum ada barang. Klik Tambah barang." />
//       </Bagian>
//     </>
//   );
// }
