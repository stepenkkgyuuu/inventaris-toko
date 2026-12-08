// @vitest-environment node
// Test lapisan data langsung ke database test. Fokus: query berparameter dan bentuk data.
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
  kurangiStokBarang,
} from "@/lib/repo-barang";
import { terjemahkanGalatDb } from "@/lib/galat-db";

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

const BARU = { kode: "ATK-004", nama: "Penggaris 30 cm", kategori_id: 1, harga: 7000, stok: 10, satuan: "pcs" };

describe("membaca", () => {
  it("12 barang, bentuk data JSON lama + kategori_id; harga berupa number", async () => {
    const daftar = await ambilSemuaBarang();
    expect(daftar).toHaveLength(12);
    expect(daftar[0]).toEqual({
      id: 1,
      kode: "ATK-001",
      nama: "Buku Tulis 58 Lembar",
      kategori_id: 1,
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

  it("kata pencarian berisi kutip diperlakukan sebagai teks biasa", async () => {
    expect((await cariBarangAdmin({ kata: "' OR '1'='1" })).total).toBe(0);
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

  it("database menolak kode ganda (1062) dan kategori yang tidak ada (1452)", async () => {
    const dup = await simpanBarangBaru({ ...BARU, kode: "ATK-001" }).catch((e) => e);
    expect(dup).toMatchObject({ code: "ER_DUP_ENTRY", errno: 1062 });
    expect(terjemahkanGalatDb(dup)).toEqual({ jenis: "duplikat", kunci: "uk_barang_kode" });

    const fk = await simpanBarangBaru({ ...BARU, kategori_id: 99 }).catch((e) => e);
    expect(terjemahkanGalatDb(fk)).toEqual({ jenis: "rujukan-hilang", kunci: null });
  });

  it("edit boleh memakai kodenya sendiri; kode barang lain ditolak", async () => {
    expect(await perbaruiBarang(1, { ...BARU, kode: "ATK-001" })).toMatchObject({ id: 1, nama: "Penggaris 30 cm" });
    const dup = await perbaruiBarang(2, { ...BARU, kode: "ATK-001" }).catch((e) => e);
    expect(terjemahkanGalatDb(dup)?.jenis).toBe("duplikat");
  });

  it("perbaruiBarang memindahkan kategori; null untuk id yang tidak ada", async () => {
    expect(await perbaruiBarang(9, { ...BARU, kode: "MNM-003", kategori_id: 4, stok: 1 })).toMatchObject({
      id: 9,
      kategori: "Kebersihan",
      stok: 1,
    });
    expect(await perbaruiBarang(99, BARU)).toBeNull();
  });

  it("hapusBarangById: true untuk barang baru, false bila tidak ada", async () => {
    const { id } = await simpanBarangBaru(BARU);
    expect(await hapusBarangById(id)).toBe(true);
    expect(await hapusBarangById(id)).toBe(false);
  });

  it("barang yang pernah terjual tidak bisa dihapus (1451)", async () => {
    const err = await hapusBarangById(12).catch((e) => e);
    expect(terjemahkanGalatDb(err)).toEqual({ jenis: "dipakai", kunci: null });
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

describe("cariBarangAdmin: pencarian dan pagination di database", () => {
  it("tanpa kriteria: 12 barang, 3 halaman berisi 5, urut kode", async () => {
    const h = await cariBarangAdmin();
    expect(h).toMatchObject({ total: 12, halaman: 1, jumlahHalaman: 3 });
    expect(h.daftar.map((b) => b.kode)).toEqual(["ATK-001", "ATK-002", "ATK-003", "KBR-001", "KBR-002"]);
    expect((await cariBarangAdmin({ halaman: 3 })).daftar.map((b) => b.kode)).toEqual(["MNM-002", "MNM-003"]);
  });

  it("kata dicari di nama ATAU kode, tanpa peduli huruf besar/kecil", async () => {
    expect((await cariBarangAdmin({ kata: "sabun" })).daftar.map((b) => b.nama)).toEqual([
      "Sabun Mandi",
      "Sabun Cuci Piring",
    ]);
    expect((await cariBarangAdmin({ kata: "mnm" })).total).toBe(3);
  });

  it("filter kategori digabung dengan kata (AND)", async () => {
    expect((await cariBarangAdmin({ kategoriId: 2 })).total).toBe(3);
    expect((await cariBarangAdmin({ kata: "roti", kategoriId: 2 })).total).toBe(1);
    expect((await cariBarangAdmin({ kata: "roti", kategoriId: 3 })).total).toBe(0);
  });

  it("halaman di luar jangkauan dijepit ke halaman yang ada", async () => {
    expect((await cariBarangAdmin({ halaman: 99 })).halaman).toBe(3);
    expect((await cariBarangAdmin({ halaman: -5 })).halaman).toBe(1);
    expect(await cariBarangAdmin({ kata: "tidak-ada" })).toMatchObject({ total: 0, halaman: 1, jumlahHalaman: 1 });
  });
});