import { ambilPelangganRingkas } from "@/lib/repo-laporan";

// GET /api/pelanggan — 200 [{ id, kode, nama }] untuk pilihan pelanggan di kasir
export async function GET() {
  return Response.json(await ambilPelangganRingkas());
}