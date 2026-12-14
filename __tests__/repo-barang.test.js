// @vitest-environment node
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { resetDatabase } from "@/scripts/db-reset.mjs";
import { pool } from "@/lib/db";
import {
  ambilSemuaBarang,
  ambilBarang,
  simpanBarangBaru,
  perbaruiBarang,
  hapusBarangById,
  cariBarangAdmin,
} from "@/lib/repo-barang";

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

describe("membaca", () => {
  it("12 barang, bentuk data JSON lama + kategori_id; harga berupa number", async () => {
    const daftar = await ambilSemuaBarang();
    expect(daftar).toHaveLength(12);
    expect(daftar[0]).toMatchObject({
      id: 1,
      kode: "ATK-001",
      nama: "Buku Tulis 58 Lembar",
      kategori_id: 1,
      kategori: "Alat Tulis",
      harga: 5000,
      stok: 120,
      satuan: "pcs",
    });
    expect(typeof daftar[0].harga).toBe("number");
  });

  it("ambilBarang: id sah, tidak ada, dan bukan angka", async () => {
    expect((await ambilBarang(1))?.kode).toBe("ATK-001");
    expect(await ambilBarang(999)).toBeNull();
    expect(await ambilBarang("abc")).toBeNull();
  });
});

describe("query berparameter menolak SQL injection", () => {
  it("id '1 OR 1=1' tidak mengembalikan barang", async () => {
    expect(await ambilBarang("1 OR 1=1")).toBeNull();
  });

  it("kata pencarian berisi kutip diperlakukan sebagai teks biasa", async () => {
    const hasil = await cariBarangAdmin({ kata: "' OR '1'='1" });
    expect(hasil.daftar).toEqual([]);
  });

  it("nama berisi perintah SQL tersimpan apa adanya, tabel tetap utuh", async () => {
    const baru = await simpanBarangBaru({
      kode: "ATK-099",
      nama: "Buku'); DROP TABLE barang;--",
      kategori_id: 1,
      harga: 5000,
      stok: 1,
      satuan: "pcs",
    });
    expect(baru.nama).toBe("Buku'); DROP TABLE barang;--");
    expect(await ambilSemuaBarang()).toHaveLength(13);
  });
});

describe("mengubah", () => {
  it("simpanBarangBaru mengembalikan barang dengan id 13 dan nama kategori", async () => {
    const baru = await simpanBarangBaru({
      kode: "ATK-004",
      nama: "Penggaris 30 cm",
      kategori_id: 1,
      harga: 7000,
      stok: 10,
      satuan: "pcs",
    });
    expect(baru).toMatchObject({
      id: 13,
      kode: "ATK-004",
      kategori: "Alat Tulis",
      harga: 7000,
      stok: 10,
    });
  });

  it("database menolak kode ganda (1062) dan kategori yang tidak ada (1452)", async () => {
    await expect(
      simpanBarangBaru({
        kode: "ATK-001",
        nama: "Duplikat",
        kategori_id: 1,
        harga: 5000,
        stok: 1,
        satuan: "pcs",
      }),
    ).rejects.toMatchObject({ code: "ER_DUP_ENTRY" });

    await expect(
      simpanBarangBaru({
        kode: "ATK-099",
        nama: "Kategori Salah",
        kategori_id: 99,
        harga: 5000,
        stok: 1,
        satuan: "pcs",
      }),
    ).rejects.toMatchObject({ code: "ER_NO_REFERENCED_ROW_2" });
  });

  it("edit boleh memakai kodenya sendiri; kode barang lain ditolak", async () => {
    const ubah = await perbaruiBarang(1, {
      kode: "ATK-001",
      nama: "Buku Tulis Baru",
      kategori_id: 1,
      harga: 6000,
      stok: 100,
      satuan: "pcs",
    });
    expect(ubah.nama).toBe("Buku Tulis Baru");

    await expect(
      perbaruiBarang(1, {
        kode: "ATK-002",
        nama: "Bentrok Kode",
        kategori_id: 1,
        harga: 6000,
        stok: 100,
        satuan: "pcs",
      }),
    ).rejects.toMatchObject({ code: "ER_DUP_ENTRY" });
  });

  it("perbaruiBarang memindahkan kategori; null untuk id yang tidak ada", async () => {
    const pindah = await perbaruiBarang(1, {
      kode: "ATK-001",
      nama: "Buku Tulis 58 Lembar",
      kategori_id: 2,
      harga: 5000,
      stok: 120,
      satuan: "pcs",
    });
    expect(pindah.kategori).toBe("Makanan");
    expect(await perbaruiBarang(999, pindah)).toBeNull();
  });

  it("hapusBarangById: true untuk barang baru, false bila tidak ada", async () => {
    const baru = await simpanBarangBaru({
      kode: "ATK-004",
      nama: "Penggaris",
      kategori_id: 1,
      harga: 5000,
      stok: 5,
      satuan: "pcs",
    });
    expect(await hapusBarangById(baru.id)).toBe(true);
    expect(await hapusBarangById(baru.id)).toBe(false);
  });

  it("barang yang pernah terjual tidak bisa dihapus (1451)", async () => {
    await expect(hapusBarangById(12)).rejects.toMatchObject({ code: "ER_ROW_IS_REFERENCED_2" });
  });
});

describe("cariBarangAdmin: pencarian dan pagination di database", () => {
  it("tanpa kriteria: 12 barang, 3 halaman berisi 5, urut kode", async () => {
    const h1 = await cariBarangAdmin();
    expect(h1).toMatchObject({ total: 12, halaman: 1, jumlahHalaman: 3 });
    expect(h1.daftar).toHaveLength(5);
    expect(h1.daftar[0].kode).toBe("ATK-001");
  });

  it("kata dicari di nama ATAU kode, tanpa peduli huruf besar/kecil", async () => {
    const hasil = await cariBarangAdmin({ kata: "sabun" });
    expect(hasil.daftar.map((b) => b.nama)).toEqual(["Sabun Mandi", "Sabun Cuci Piring"]);
  });

  it("filter kategori digabung dengan kata (AND)", async () => {
    const hasil = await cariBarangAdmin({ kata: "teh", kategoriId: 3 });
    expect(hasil.daftar.map((b) => b.nama)).toEqual(["Teh Botol"]);
  });

  it("halaman di luar jangkauan dijepit ke halaman yang ada", async () => {
    const hasil = await cariBarangAdmin({ halaman: 99 });
    expect(hasil.halaman).toBe(3);
  });
});