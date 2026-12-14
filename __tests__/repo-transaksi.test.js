// @vitest-environment node
// Transaksi database: semua langkah penjualan berhasil bersama atau batal bersama.
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { resetDatabase } from "@/scripts/db-reset.mjs";
import { pool } from "@/lib/db";
import { simpanPenjualan, GalatPenjualan } from "@/lib/repo-transaksi";

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

const stok = async (id) => (await pool.execute("SELECT stok FROM barang WHERE id = ?", [id]))[0][0].stok;
const jumlah = async (tabel) => (await pool.query(`SELECT COUNT(*) AS n FROM ${tabel}`))[0][0].n;

describe("simpanPenjualan", () => {
  it("berhasil: kepala, rincian, dan stok tersimpan bersama", async () => {
    const struk = await simpanPenjualan({
      item: [
        { id: 8, jumlah: 2 },
        { id: 9, jumlah: 3 },
      ],
      pelanggan_id: "7",
      metode: "qris",
      bayar: "",
    });
    expect(struk).toMatchObject({ pelanggan: "Maya Sari", subtotal: 18000, persen: 0, total: 18000, kembalian: 0 });
    expect(struk.nomor).toMatch(/^TRX-\d{8}-011$/);
    expect(await jumlah("transaksi")).toBe(11);
    expect(await jumlah("detail_transaksi")).toBe(29);
    expect([await stok(8), await stok(9)]).toEqual([3, 87]);
  });

  it("nomor struk dari id: berurutan, dan ROLLBACK meninggalkan celah id", async () => {
    const satu = { item: [{ id: 1, jumlah: 1 }], pelanggan_id: "", metode: "qris" };
    const a = await simpanPenjualan(satu);
    await simpanPenjualan({ item: [{ id: 11, jumlah: 99 }], metode: "qris" }).catch(() => {});
    const b = await simpanPenjualan(satu);
    expect([a.nomor.slice(-3), b.nomor.slice(-3)]).toEqual(["011", "013"]);
  });

  it("dua kasir membayar barang BERBEDA bersamaan → keduanya berhasil, tanpa deadlock", async () => {
    const hasil = await Promise.all([
      simpanPenjualan({ item: [{ id: 1, jumlah: 1 }], metode: "qris" }),
      simpanPenjualan({ item: [{ id: 7, jumlah: 1 }], metode: "qris" }),
    ]);
    expect(new Set(hasil.map((h) => h.nomor)).size).toBe(2);
    expect(await jumlah("transaksi")).toBe(12);
  });

  it("gagal DI TENGAH (barang ke-2 stoknya kurang): kepala dan rincian barang ke-1 ikut dibatalkan", async () => {
    const galat = await simpanPenjualan({
      item: [
        { id: 1, jumlah: 5 },
        { id: 11, jumlah: 10 },
      ],
      pelanggan_id: "",
      metode: "qris",
    }).catch((e) => e);
    expect(galat).toBeInstanceOf(GalatPenjualan);
    expect(galat).toMatchObject({ status: 409, message: "Stok Pasta Gigi tidak cukup (sisa 3)." });
    expect(await jumlah("transaksi")).toBe(10);
    expect(await jumlah("detail_transaksi")).toBe(27);
    expect(await stok(1)).toBe(120);
  });

  it("batas: stok tepat habis boleh; stok 0 ditolak", async () => {
    await simpanPenjualan({ item: [{ id: 11, jumlah: 3 }], pelanggan_id: "", metode: "qris" });
    expect(await stok(11)).toBe(0);
    await expect(simpanPenjualan({ item: [{ id: 11, jumlah: 1 }], metode: "qris" })).rejects.toMatchObject({
      status: 409,
    });
  });

  it("batas: jumlah 0, negatif, pecahan, dan keranjang kosong ditolak sebelum menyentuh database", async () => {
    for (const j of [0, -1, 1.5]) {
      await expect(simpanPenjualan({ item: [{ id: 1, jumlah: j }], metode: "qris" })).rejects.toMatchObject({
        status: 400,
      });
    }
    await expect(simpanPenjualan({ item: [] })).rejects.toMatchObject({ status: 400 });
    expect(await jumlah("transaksi")).toBe(10);
  });

  it("item ganda digabung: 2 + 1 Teh Botol = 3", async () => {
    const struk = await simpanPenjualan({
      item: [
        { id: 8, jumlah: 2 },
        { id: 8, jumlah: 1 },
      ],
      metode: "qris",
    });
    expect(struk.item).toEqual([{ id: 8, kode: "MNM-002", nama: "Teh Botol", harga: 6000, jumlah: 3 }]);
    expect(await stok(8)).toBe(2);
  });

  it("pelanggan yang tidak ada → 400 dan dibatalkan", async () => {
    await expect(
      simpanPenjualan({ item: [{ id: 1, jumlah: 1 }], pelanggan_id: "99", metode: "qris" }),
    ).rejects.toMatchObject({ status: 400, galat: { pelanggan_id: "Pelanggan tidak ada." } });
    expect(await stok(1)).toBe(120);
  });

  it("race condition: dua kasir membeli 2 dari 3 Pasta Gigi BERSAMAAN → satu berhasil, stok tidak negatif", async () => {
    const beli = () => simpanPenjualan({ item: [{ id: 11, jumlah: 2 }], pelanggan_id: "", metode: "qris" });
    const hasil = await Promise.allSettled([beli(), beli()]);
    expect(hasil.map((h) => h.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(hasil.find((h) => h.status === "rejected").reason).toMatchObject({
      status: 409,
      message: "Stok Pasta Gigi tidak cukup (sisa 1).",
    });
    expect(await stok(11)).toBe(1);
  });
});