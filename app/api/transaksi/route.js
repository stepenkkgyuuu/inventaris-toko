import { revalidateTag } from "next/cache";
import { ambilSemuaBarang, kurangiStokBarang } from "@/lib/repo-barang";
import { TAG_BARANG } from "@/lib/data-barang-server";
import { hitungRingkasan } from "@/lib/keranjang";
import { buatSkemaPembayaran, galatPerKolom } from "@/lib/skema";
import { gagal, bacaJson } from "@/lib/respons";

// POST /api/transaksi
// body: { item: [{ id, jumlah }], pelanggan, metode, bayar } → 201 struk | 400 | 404 | 409
export async function POST(request) {
  const isian = await bacaJson(request);
  if (!isian || !Array.isArray(isian.item) || isian.item.length === 0) {
    return gagal(400, "Keranjang kosong atau format tidak sah.");
  }

  const daftar = await ambilSemuaBarang();
  const item = [];
  for (const { id, jumlah } of isian.item) {
    const barang = daftar.find((b) => b.id === Number(id));
    if (!barang) return gagal(404, `Barang dengan id ${id} tidak ditemukan.`);
    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      return gagal(400, `Jumlah ${barang.nama} tidak valid.`);
    }
    if (jumlah > barang.stok) {
      return gagal(409, `Stok ${barang.nama} tidak cukup (sisa ${barang.stok}).`);
    }
    // Harga diambil dari data server, BUKAN dari browser: harga kiriman klien bisa dipalsukan
    item.push({ id: barang.id, kode: barang.kode, nama: barang.nama, harga: barang.harga, jumlah });
  }

  const ringkasan = hitungRingkasan(item);
  const bayar = buatSkemaPembayaran(ringkasan.total).safeParse(isian);
  if (!bayar.success) return gagal(400, "Data pembayaran tidak valid.", galatPerKolom(bayar));

  await kurangiStokBarang(item); // SEMENTARA: P16 memakai transaksi database dan menyimpan struk
  revalidateTag(TAG_BARANG, { expire: 0 });

  const { pelanggan, metode } = bayar.data;
  const dibayar = metode === "tunai" ? bayar.data.bayar : ringkasan.total;
  return Response.json(
    {
      nomor: `TRX-${Date.now().toString().slice(-6)}`,
      waktu: new Date().toISOString(),
      pelanggan: pelanggan || "Umum",
      metode,
      item,
      ...ringkasan,
      bayar: dibayar,
      kembalian: dibayar - ringkasan.total,
    },
    { status: 201 },
  );
}