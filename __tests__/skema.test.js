import { describe, it, expect } from "vitest";
import { skemaBarang, skemaKategori, buatSkemaPembayaran, galatPerKolom } from "@/lib/skema";

const VALID = { kode: "ATK-004", nama: "Penggaris", kategori_id: "1", harga: "7000", stok: "10", satuan: "pcs" };

describe("skemaBarang", () => {
  it("menerima data valid dan mengubah harga/stok menjadi angka", () => {
    const hasil = skemaBarang.safeParse(VALID);
    expect(hasil.success).toBe(true);
    expect(hasil.data).toMatchObject({ harga: 7000, stok: 10, kategori_id: 1 });
  });

  it("membuang spasi di tepi teks", () => {
    expect(skemaBarang.parse({ ...VALID, nama: "  Penggaris  " }).nama).toBe("Penggaris");
  });

  it.each([
    ["kode", "atk-004", "Format kode"],
    ["kode", "ATK-4", "Format kode"],
    ["nama", "Pe", "minimal 3"],
    ["kategori_id", "", "Pilih kategori"],
    ["kategori_id", "abc", "Pilih kategori"],
    ["harga", "0", "lebih dari 0"],
    ["harga", "7500.5", "bilangan bulat"],
    ["stok", "-1", "tidak boleh negatif"],
    ["satuan", " ", "wajib diisi"],
  ])('menolak %s = %j dengan pesan "%s"', (kolom, nilai, pesan) => {
    const galat = galatPerKolom(skemaBarang.safeParse({ ...VALID, [kolom]: nilai }));
    expect(galat[kolom]).toContain(pesan);
  });

  it("stok 0 boleh (barang habis tetap tercatat)", () => {
    expect(skemaBarang.safeParse({ ...VALID, stok: "0" }).success).toBe(true);
  });
});

describe("skemaKategori", () => {
  const OK = { kode: "BMB", nama: "Bumbu Dapur", keterangan: "" };

  it("menerima kategori valid; keterangan boleh kosong", () => {
    expect(skemaKategori.safeParse(OK).success).toBe(true);
  });

  it.each([
    ["kode", "bmb", "3 huruf besar"],
    ["kode", "BMBU", "3 huruf besar"],
    ["nama", "Bu", "minimal 3"],
    ["keterangan", "x".repeat(201), "maksimal 200"],
  ])('menolak %s = %j dengan pesan "%s"', (kolom, nilai, pesan) => {
    expect(galatPerKolom(skemaKategori.safeParse({ ...OK, [kolom]: nilai }))[kolom]).toContain(pesan);
  });
});

describe("buatSkemaPembayaran", () => {
  const skema = buatSkemaPembayaran(58500);

  it("tunai: uang kurang ditolak di kolom bayar", () => {
    expect(galatPerKolom(skema.safeParse({ pelanggan_id: "", metode: "tunai", bayar: "58499" }))).toEqual({
      bayar: "Uang yang dibayar kurang dari total.",
    });
  });

  it("tunai: uang pas diterima", () => {
    expect(skema.safeParse({ pelanggan_id: "", metode: "tunai", bayar: "58500" }).success).toBe(true);
  });

  it("QRIS: kolom bayar boleh kosong", () => {
    expect(skema.safeParse({ pelanggan_id: "", metode: "qris", bayar: "" }).success).toBe(true);
  });

  it("pelanggan: kosong = umum (null), angka = id, teks lain ditolak", () => {
    expect(skema.parse({ pelanggan_id: "", metode: "qris", bayar: "" }).pelanggan_id).toBeNull();
    expect(skema.parse({ pelanggan_id: "2", metode: "qris", bayar: "" }).pelanggan_id).toBe(2);
    expect(galatPerKolom(skema.safeParse({ pelanggan_id: "abc", metode: "qris", bayar: "" })).pelanggan_id).toBe(
      "Pilih pelanggan.",
    );
  });
});