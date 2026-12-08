import { describe, it, expect } from "vitest";
import { terjemahkanGalatDb } from "@/lib/galat-db";

// Objek galat meniru bentuk galat mysql2 (errno + sqlMessage), dengan pesan asli MySQL 8.0 dan MariaDB 10.11
describe("terjemahkanGalatDb", () => {
  it("duplikat: nama kunci dari MySQL ('barang.uk_…') dan MariaDB ('uk_…')", () => {
    const mysql = { errno: 1062, sqlMessage: "Duplicate entry 'ATK-001' for key 'barang.uk_barang_kode'" };
    const maria = { errno: 1062, sqlMessage: "Duplicate entry 'ATK-001' for key 'uk_barang_kode'" };
    expect(terjemahkanGalatDb(mysql)).toEqual({ jenis: "duplikat", kunci: "uk_barang_kode" });
    expect(terjemahkanGalatDb(maria)).toEqual({ jenis: "duplikat", kunci: "uk_barang_kode" });
  });

  it("foreign key: induk masih dipakai (1451) dan rujukan hilang (1452)", () => {
    expect(terjemahkanGalatDb({ errno: 1451 })?.jenis).toBe("dipakai");
    expect(terjemahkanGalatDb({ errno: 1452 })?.jenis).toBe("rujukan-hilang");
  });

  it("CHECK: 3819 di MySQL, 4025 di MariaDB (hanya bila pesannya tentang CONSTRAINT)", () => {
    expect(terjemahkanGalatDb({ errno: 3819 })?.jenis).toBe("aturan");
    const maria = { errno: 4025, sqlMessage: "CONSTRAINT `ck_barang_stok` failed for `inventaris_toko`.`barang`" };
    expect(terjemahkanGalatDb(maria)?.jenis).toBe("aturan");
    expect(terjemahkanGalatDb({ errno: 4025, sqlMessage: "lain" })).toBeNull();
  });

  it("galat lain (koneksi, sintaks, bukan galat) → null", () => {
    expect(terjemahkanGalatDb({ code: "ECONNREFUSED", errno: -111 })).toBeNull();
    expect(terjemahkanGalatDb({ errno: 1064 })).toBeNull();
    expect(terjemahkanGalatDb(new Error("x"))).toBeNull();
    expect(terjemahkanGalatDb(undefined)).toBeNull();
  });
});