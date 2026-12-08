// @vitest-environment node
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { resetDatabase } from "@/scripts/db-reset.mjs";
import { pool } from "@/lib/db";
import {
  ambilSemuaKategori,
  ambilKategori,
  simpanKategoriBaru,
  perbaruiKategori,
  hapusKategoriById,
} from "@/lib/repo-kategori";
import { ambilBarang } from "@/lib/repo-barang";
import { terjemahkanGalatDb } from "@/lib/galat-db";

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

describe("repo-kategori", () => {
  it("5 kategori urut nama dengan jumlah barang; Bumbu Dapur 0", async () => {
    const daftar = await ambilSemuaKategori();
    expect(daftar.map((k) => [k.nama, k.jumlah_barang])).toEqual([
      ["Alat Tulis", 3],
      ["Bumbu Dapur", 0],
      ["Kebersihan", 3],
      ["Makanan", 3],
      ["Minuman", 3],
    ]);
  });

  it("tambah kategori; keterangan kosong disimpan NULL", async () => {
    const k = await simpanKategoriBaru({ kode: "SNK", nama: "Snack", keterangan: "" });
    expect(k).toMatchObject({ id: 6, kode: "SNK", keterangan: null, jumlah_barang: 0 });
  });

  it("kode dan nama ganda ditolak dengan nama kunci yang berbeda", async () => {
    const kode = await simpanKategoriBaru({ kode: "ATK", nama: "Lain", keterangan: "" }).catch((e) => e);
    const nama = await simpanKategoriBaru({ kode: "XYZ", nama: "Makanan", keterangan: "" }).catch((e) => e);
    expect(terjemahkanGalatDb(kode)?.kunci).toBe("uk_kategori_kode");
    expect(terjemahkanGalatDb(nama)?.kunci).toBe("uk_kategori_nama");
  });

  it("ganti nama kategori: barang ikut menampilkan nama baru (barang menyimpan id)", async () => {
    await perbaruiKategori(1, { kode: "ATK", nama: "Alat Sekolah", keterangan: "" });
    expect((await ambilBarang(1)).kategori).toBe("Alat Sekolah");
  });

  it("kategori kosong boleh dihapus; yang masih punya barang ditolak (1451)", async () => {
    expect(await hapusKategoriById(5)).toBe(true);
    expect(await ambilKategori(5)).toBeNull();
    const err = await hapusKategoriById(1).catch((e) => e);
    expect(terjemahkanGalatDb(err)?.jenis).toBe("dipakai");
  });
});