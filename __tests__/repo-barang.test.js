// @vitest-environment node
// Test lapisan data langsung ke database test. Fokus: query berparameter dan bentuk data.
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { resetDatabase } from "@/scripts/db-reset.mjs";
import { pool } from "@/lib/db";
import {
  ambilSemuaBarang,
  ambilBarang,
  kodeDipakai,
  simpanBarangBaru,
  perbaruiBarang,
  hapusBarangById,
  kurangiStokBarang,
} from "@/lib/repo-barang";

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

const BARU = {
  kode: "ATK-004",
  nama: "Penggaris 30 cm",
  kategori: "Alat Tulis",
  harga: 7000,
  stok: 10,
  satuan: "pcs",
};

describe("membaca", () => {
  it("12 barang, bentuk sama dengan data JSON lama; harga berupa number", async () => {
    const daftar = await ambilSemuaBarang();
    expect(daftar).toHaveLength(12);
    expect(daftar[0]).toEqual({
      id: 1,
      kode: "ATK-001",
      nama: "Buku Tulis 58 Lembar",
      kategori: "Alat Tulis",
      harga: 5000,
      stok: 120,
      satuan: "pcs",
    });
  });

  it("ambilBarang: id sah, tidak ada, dan bukan angka", async () => {
    expect((await ambilBarang("7")).nama).toBe("Air Mineral 600 ml");
    expect(await ambilBarang(99)).toBeNull();
    expect(await ambilBarang("abc")).toBeNull();
  });
});

describe("query berparameter menolak SQL injection", () => {
  it("id '1 OR 1=1' tidak mengembalikan barang", async () => {
    expect(await ambilBarang("1 OR 1=1")).toBeNull();
  });

  it("kode berisi kutip diperlakukan sebagai teks biasa", async () => {
    expect(await kodeDipakai("' OR '1'='1")).toBe(false);
    expect(await kodeDipakai("ATK-001")).toBe(true);
    expect(await kodeDipakai("ATK-001", 1)).toBe(false); // kodenya sendiri saat edit
  });

  it("nama berisi perintah SQL tersimpan apa adanya, tabel tetap utuh", async () => {
    const jahat = "Sabun'); DROP TABLE barang; --";
    const barang = await simpanBarangBaru({ ...BARU, nama: jahat });
    expect(barang.nama).toBe(jahat);
    expect(await ambilSemuaBarang()).toHaveLength(13);
  });
});

describe("mengubah", () => {
  it("simpanBarangBaru mengembalikan barang dengan id 13 dan nama kategori", async () => {
    expect(await simpanBarangBaru(BARU)).toMatchObject({ id: 13, kategori: "Alat Tulis", harga: 7000 });
  });

  it("simpanBarangBaru menolak kategori yang tidak ada", async () => {
    await expect(simpanBarangBaru({ ...BARU, kategori: "Elektronik" })).rejects.toThrow(
      'Kategori "Elektronik" tidak ada di database.',
    );
  });

  it("perbaruiBarang memindahkan kategori; null untuk id yang tidak ada", async () => {
    expect(
      await perbaruiBarang(9, { ...BARU, kode: "MNM-003", kategori: "Minuman", stok: 1 }),
    ).toMatchObject({ id: 9, stok: 1 });
    expect(await perbaruiBarang(99, BARU)).toBeNull();
  });

  it("hapusBarangById: true untuk barang baru, false bila tidak ada", async () => {
    const { id } = await simpanBarangBaru(BARU);
    expect(await hapusBarangById(id)).toBe(true);
    expect(await hapusBarangById(id)).toBe(false);
  });

  it("kurangiStokBarang tidak membuat stok negatif", async () => {
    await kurangiStokBarang([
      { id: 8, jumlah: 2 },
      { id: 11, jumlah: 10 },
    ]);
    expect((await ambilBarang(8)).stok).toBe(3);
    expect((await ambilBarang(11)).stok).toBe(3); // stok 3 < 10: tidak diubah
  });
});