// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { resetDatabase } from "@/scripts/db-reset.mjs";
import { pool } from "@/lib/db";

vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));

const sesi = vi.hoisted(() => ({ isi: { nama: "admin" } }));
vi.mock("@/lib/sesi", () => ({ ambilSesi: async () => sesi.isi }));

import { revalidateTag } from "next/cache";
import { GET as daftarGET, POST } from "@/app/api/barang/route";
import { GET, PUT, DELETE } from "@/app/api/barang/[id]/route";
import { POST as bayarPOST } from "@/app/api/transaksi/route";

beforeEach(async () => {
  await resetDatabase();
  vi.clearAllMocks();
  sesi.isi = { nama: "admin" };
});
afterAll(() => pool.end());

const minta = (url, method = "GET", body) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
const konteks = (id) => ({ params: Promise.resolve({ id: String(id) }) });

const BARU = {
  kode: "ATK-004",
  nama: "Penggaris 30 cm",
  kategori_id: "1",
  harga: "7000",
  stok: "10",
  satuan: "pcs",
};

describe("GET /api/barang", () => {
  it("200 dengan 12 barang awal", async () => {
    const res = await daftarGET(minta("/api/barang"));
    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(12);
  });

  it("menyaring dengan ?kata dan ?kategori", async () => {
    const res = await daftarGET(minta("/api/barang?kata=sabun&kategori=Kebersihan"));
    expect((await res.json()).map((b) => b.nama)).toEqual(["Sabun Mandi", "Sabun Cuci Piring"]);
  });
});

describe("POST /api/barang", () => {
  it("201, header Location, data tersimpan, cache direvalidasi", async () => {
    const res = await POST(minta("/api/barang", "POST", BARU));
    expect(res.status).toBe(201);
    expect(res.headers.get("Location")).toBe("/api/barang/13");
    expect(await res.json()).toMatchObject({ id: 13, harga: 7000, stok: 10 });
    const [[{ jumlah }]] = await pool.query("SELECT COUNT(*) AS jumlah FROM barang");
    expect(jumlah).toBe(13);
    expect(revalidateTag).toHaveBeenCalledWith("barang", { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledWith("kategori", { expire: 0 });
  });

  it("409 untuk kode yang sudah dipakai", async () => {
    const res = await POST(minta("/api/barang", "POST", { ...BARU, kode: "ATK-001" }));
    expect(res.status).toBe(409);
    expect((await res.json()).galat.kode).toBe("Kode sudah dipakai barang lain.");
  });

  it("400 untuk kategori yang tidak ada (foreign key)", async () => {
    const res = await POST(minta("/api/barang", "POST", { ...BARU, kategori_id: "99" }));
    expect(res.status).toBe(400);
    expect((await res.json()).galat).toEqual({ kategori_id: "Kategori tidak ada." });
  });

  it("400 dengan galat per kolom untuk data tidak valid", async () => {
    const res = await POST(minta("/api/barang", "POST", { ...BARU, kode: "x", harga: "-1" }));
    expect(res.status).toBe(400);
    expect(Object.keys((await res.json()).galat)).toEqual(["kode", "harga"]);
  });

  it("400 untuk body yang bukan JSON", async () => {
    const res = await POST(minta("/api/barang", "POST", "halo"));
    expect(res.status).toBe(400);
  });
});

describe("/api/barang/[id]", () => {
  it("GET 200 dan 404", async () => {
    expect((await GET(minta("/api/barang/12"), konteks(12))).status).toBe(200);
    expect((await GET(minta("/api/barang/99"), konteks(99))).status).toBe(404);
    expect((await GET(minta("/api/barang/abc"), konteks("abc"))).status).toBe(404);
  });

  it("PUT 200 mengubah data; boleh memakai kodenya sendiri", async () => {
    const res = await PUT(
      minta("/api/barang/12", "PUT", {
        ...BARU,
        kode: "KBR-003",
        nama: "Sabun Cuci Piring",
        kategori_id: "4",
        stok: "5",
      }),
      konteks(12),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: 12, stok: 5 });
  });

  it("PUT 409 bila memakai kode barang lain, 404 bila id tidak ada", async () => {
    expect((await PUT(minta("/api/barang/12", "PUT", { ...BARU, kode: "ATK-001" }), konteks(12))).status).toBe(409);
    expect((await PUT(minta("/api/barang/99", "PUT", BARU), konteks(99))).status).toBe(404);
  });

  it("DELETE 204 tanpa isi untuk barang yang belum pernah terjual, lalu 404", async () => {
    const baru = await (await POST(minta("/api/barang", "POST", BARU))).json();
    const res = await DELETE(minta(`/api/barang/${baru.id}`, "DELETE"), konteks(baru.id));
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect((await DELETE(minta(`/api/barang/${baru.id}`, "DELETE"), konteks(baru.id))).status).toBe(404);
  });

  it("DELETE barang yang pernah terjual → 409, bukan 500", async () => {
    const res = await DELETE(minta("/api/barang/12", "DELETE"), konteks(12));
    expect(res.status).toBe(409);
    expect((await res.json()).pesan).toBe("Data masih dipakai data lain (sudah pernah terjual).");
  });
});

describe("POST /api/transaksi (transaksi database, P16)", () => {
  const bayar = (body) => bayarPOST(minta("/api/transaksi", "POST", body));

  it("201: total dari harga server, struk dan stok tersimpan", async () => {
    const res = await bayar({
      item: [
        { id: 12, jumlah: 14, harga: 1 },
        { id: 7, jumlah: 2 },
      ],
      pelanggan_id: "2",
      metode: "tunai",
      bayar: 200000,
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({
      nomor: expect.stringMatching(/^TRX-\d{8}-011$/),
      subtotal: 218000,
      persen: 15,
      total: 185300,
      kembalian: 14700,
      pelanggan: "Budi Santoso",
    });
    expect((await (await GET(minta("/api/barang/12"), konteks(12))).json()).stok).toBe(8);
    expect(revalidateTag).toHaveBeenCalledWith("barang", { expire: 0 });
  });

  it("409 bila stok tidak cukup; tidak ada yang tersimpan", async () => {
    const res = await bayar({ item: [{ id: 11, jumlah: 4 }], pelanggan_id: "", metode: "qris", bayar: "" });
    expect(res.status).toBe(409);
    expect((await res.json()).pesan).toBe("Stok Pasta Gigi tidak cukup (sisa 3).");
    const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM transaksi");
    expect(n).toBe(10);
  });

  it("400 bila uang tunai kurang, dan stok tidak berubah", async () => {
    const res = await bayar({ item: [{ id: 12, jumlah: 1 }], pelanggan_id: "", metode: "tunai", bayar: 1000 });
    expect(res.status).toBe(400);
    expect((await res.json()).galat).toEqual({ bayar: "Uang yang dibayar kurang dari total." });
    expect((await (await GET(minta("/api/barang/12"), konteks(12))).json()).stok).toBe(22);
  });

  it("400 untuk keranjang kosong, jumlah 0, dan pelanggan yang tidak ada; 404 untuk barang yang tidak ada", async () => {
    expect((await bayar({ item: [] })).status).toBe(400);
    expect((await bayar({ item: [{ id: 1, jumlah: 0 }], metode: "qris" })).status).toBe(400);
    const tanpaPelanggan = await bayar({ item: [{ id: 1, jumlah: 1 }], pelanggan_id: "99", metode: "qris" });
    expect(tanpaPelanggan.status).toBe(400);
    expect((await tanpaPelanggan.json()).galat).toEqual({ pelanggan_id: "Pelanggan tidak ada." });
    expect((await bayar({ item: [{ id: 99, jumlah: 1 }], metode: "qris", pelanggan_id: "" })).status).toBe(404);
  });
});

describe("perlindungan API: wajib admin untuk mengubah data", () => {
  it("POST, PUT, DELETE tanpa sesi → 401; GET tetap boleh", async () => {
    sesi.isi = null;
    expect((await POST(minta("/api/barang", "POST", BARU))).status).toBe(401);
    expect((await PUT(minta("/api/barang/12", "PUT", BARU), konteks(12))).status).toBe(401);
    const hapus = await DELETE(minta("/api/barang/12", "DELETE"), konteks(12));
    expect(hapus.status).toBe(401);
    expect(await hapus.json()).toEqual({ pesan: "Harus masuk sebagai admin." });
    expect((await GET(minta("/api/barang/12"), konteks(12))).status).toBe(200);
  });
});