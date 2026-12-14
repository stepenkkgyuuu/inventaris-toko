// @vitest-environment node
// Laporan admin memakai query P13; angka harus sama dengan hasil acuan laporan.sql.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { resetDatabase } from "@/scripts/db-reset.mjs";
import { pool } from "@/lib/db";
import * as laporan from "@/lib/repo-laporan";

beforeAll(() => resetDatabase());
afterAll(() => pool.end());

describe("repo-laporan (data contoh P12)", () => {
  it("ringkasan persediaan dan penjualan", async () => {
    expect(await laporan.ambilRingkasan()).toEqual({
      jenis_barang: 12,
      total_unit: 547,
      nilai_persediaan: 2425000,
      habis: 2,
      menipis: 3,
      transaksi: 10,
      penjualan: 744075,
    });
  });

  it("stok menipis: habis dulu, lalu urut stok", async () => {
    expect((await laporan.ambilStokMenipis()).map((b) => `${b.kode}:${b.stok}`)).toEqual([
      "ATK-002:0",
      "MKN-002:0",
      "KBR-002:3",
      "MNM-002:5",
      "MKN-003:8",
    ]);
  });

  it("penjualan per hari dan per bulan (L08, L09)", async () => {
    const harian = await laporan.ambilPenjualanHarian();
    expect(harian).toHaveLength(9);
    expect(harian[0]).toEqual({ tanggal: "2026-11-02", transaksi: 2, penjualan: 53000 });

    expect(await laporan.ambilPenjualanBulanan()).toEqual([
      { bulan: "2026-11", metode: "tunai", transaksi: 6, penjualan: 430025 },
      { bulan: "2026-11", metode: "qris", transaksi: 4, penjualan: 314050 },
    ]);
  });

  it("terlaris dan pendapatan per kategori (L14, L15)", async () => {
    expect((await laporan.ambilTerlaris()).map((b) => [b.kode, b.unit_terjual])).toEqual([
      ["MKN-001", 54],
      ["MNM-001", 24],
      ["MNM-003", 24],
      ["ATK-001", 23],
      ["KBR-001", 10],
    ]);

    expect((await laporan.ambilPendapatanKategori())[0]).toEqual({
      kategori: "Makanan",
      unit: 63,
      pendapatan_kotor: 257500,
    });
  });

  it("riwayat terbaru dan struk lengkap (L12, L13)", async () => {
    const r = await laporan.ambilRiwayat({ ukuran: 5 });
    expect(r).toMatchObject({ total: 10, halaman: 1, jumlahHalaman: 2 });
    expect(r.daftar.map((t) => t.nomor)[0]).toBe("TRX-20261114-001");
    expect(r.daftar.find((t) => t.nomor === "TRX-20261110-001").pelanggan).toBe("Umum");

    const s = await laporan.ambilStruk("TRX-20261103-001");
    expect(s).toMatchObject({ pelanggan: "Budi Santoso", subtotal: 111000, persen: 10, total: 99900 });
    expect(s.item.map((i) => i.kode)).toEqual(["KBR-002", "KBR-003", "KBR-001"]);
    expect(await laporan.ambilStruk("TRX-TIDAK-ADA")).toBeNull();
  });
});