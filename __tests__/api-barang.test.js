// @vitest-environment node
// Route Handler diuji langsung: panggil GET/POST/... dengan objek Request, periksa Response.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mkdtemp, mkdir, copyFile, readFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";

// revalidateTag hanya berjalan di dalam Next.js; di test diganti fungsi palsu
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  cacheTag: vi.fn(),
  cacheLife: vi.fn(),
}));

const sesi = vi.hoisted(() => ({ isi: { nama: "admin" } }));
vi.mock("@/lib/sesi", () => ({ ambilSesi: async () => sesi.isi }));

import { revalidateTag } from "next/cache";
import { GET as daftarGET, POST } from "@/app/api/barang/route";
import { GET, PUT, DELETE } from "@/app/api/barang/[id]/route";
import { POST as bayarPOST } from "@/app/api/transaksi/route";

const AKAR_PROYEK = process.cwd();
let folderUji;

// Setiap test memakai salinan data awal di folder sementara (process.cwd() diarahkan ke sana)
beforeEach(async () => {
  folderUji = await mkdtemp(path.join(os.tmpdir(), "inventaris-"));
  sesi.isi = { nama: "admin" };
  await mkdir(path.join(folderUji, "data"));
  await copyFile(
    path.join(AKAR_PROYEK, "data/barang-awal.json"),
    path.join(folderUji, "data/barang-awal.json"),
  );
  vi.spyOn(process, "cwd").mockReturnValue(folderUji);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(folderUji, { recursive: true, force: true });
});

const minta = (url, method = "GET", body) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body:
      body === undefined
        ? undefined
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
  });

const konteks = (id) => ({ params: Promise.resolve({ id: String(id) }) });

const BARU = {
  kode: "ATK-004",
  nama: "Penggaris 30 cm",
  kategori: "Alat Tulis",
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
    const res = await daftarGET(
      minta("/api/barang?kata=sabun&kategori=Kebersihan"),
    );
    expect((await res.json()).map((b) => b.nama)).toEqual([
      "Sabun Mandi",
      "Sabun Cuci Piring",
    ]);
  });
});

describe("POST /api/barang", () => {
  it("201, header Location, data tersimpan, cache direvalidasi", async () => {
    const res = await POST(minta("/api/barang", "POST", BARU));

    expect(res.status).toBe(201);
    expect(res.headers.get("Location")).toBe("/api/barang/13");
    expect(await res.json()).toMatchObject({ id: 13, harga: 7000, stok: 10 });

    const tersimpan = JSON.parse(
      await readFile(path.join(folderUji, "data/barang.json"), "utf8"),
    );
    expect(tersimpan).toHaveLength(13);
    expect(revalidateTag).toHaveBeenCalledWith("barang", { expire: 0 });
  });

  it("409 untuk kode yang sudah dipakai", async () => {
    const res = await POST(
      minta("/api/barang", "POST", { ...BARU, kode: "ATK-001" }),
    );
    expect(res.status).toBe(409);
    expect((await res.json()).galat.kode).toBe(
      "Kode sudah dipakai barang lain.",
    );
  });

  it("400 dengan galat per kolom untuk data tidak valid", async () => {
    const res = await POST(
      minta("/api/barang", "POST", { ...BARU, kode: "x", harga: "-1" }),
    );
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
    expect((await GET(minta("/api/barang/abc"), konteks("abc"))).status).toBe(
      404,
    );
  });

  it("PUT 200 mengubah data; boleh memakai kodenya sendiri", async () => {
    const res = await PUT(
      minta("/api/barang/12", "PUT", {
        ...BARU,
        kode: "KBR-003",
        nama: "Sabun Cuci Piring",
        stok: "5",
      }),
      konteks(12),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: 12, stok: 5 });
  });

  it("PUT 409 bila memakai kode barang lain, 404 bila id tidak ada", async () => {
    expect(
      (
        await PUT(
          minta("/api/barang/12", "PUT", { ...BARU, kode: "ATK-001" }),
          konteks(12),
        )
      ).status,
    ).toBe(409);

    expect(
      (await PUT(minta("/api/barang/99", "PUT", BARU), konteks(99))).status,
    ).toBe(404);
  });

  it("DELETE 204 tanpa isi, lalu 404", async () => {
    const res = await DELETE(minta("/api/barang/12", "DELETE"), konteks(12));
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect(
      (await DELETE(minta("/api/barang/12", "DELETE"), konteks(12))).status,
    ).toBe(404);
  });
});

describe("POST /api/transaksi", () => {
  const bayar = (body) => bayarPOST(minta("/api/transaksi", "POST", body));

  it("201: total dihitung dari harga server, stok berkurang", async () => {
    const res = await bayar({
      item: [
        { id: 12, jumlah: 14, harga: 1 }, // harga palsu diabaikan
        { id: 7, jumlah: 2 },
      ],
      pelanggan: "Budi",
      metode: "tunai",
      bayar: 200000,
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({
      subtotal: 218000,
      persen: 15,
      total: 185300,
      kembalian: 14700,
      pelanggan: "Budi",
    });
    const stok = (
      await (await GET(minta("/api/barang/12"), konteks(12))).json()
    ).stok;
    expect(stok).toBe(8);
  });

  it("409 bila stok tidak cukup", async () => {
    const res = await bayar({
      item: [{ id: 11, jumlah: 4 }],
      pelanggan: "",
      metode: "qris",
      bayar: "",
    });
    expect(res.status).toBe(409);
    expect((await res.json()).pesan).toBe(
      "Stok Pasta Gigi tidak cukup (sisa 3).",
    );
  });

  it("400 bila uang tunai kurang, dan stok tidak berubah", async () => {
    const res = await bayar({
      item: [{ id: 12, jumlah: 1 }],
      pelanggan: "",
      metode: "tunai",
      bayar: 1000,
    });
    expect(res.status).toBe(400);
    expect(
      (await (await GET(minta("/api/barang/12"), konteks(12))).json()).stok,
    ).toBe(22);
  });

  it("400 untuk keranjang kosong, 404 untuk barang yang tidak ada", async () => {
    expect((await bayar({ item: [] })).status).toBe(400);
    expect(
      (
        await bayar({
          item: [{ id: 99, jumlah: 1 }],
          metode: "qris",
          pelanggan: "",
          bayar: "",
        })
      ).status,
    ).toBe(404);
  });
});

describe("proteksi admin (401 tanpa sesi)", () => {
  beforeEach(() => {
    sesi.isi = null;
  });

  it("POST ditolak 401 dan data tidak berubah", async () => {
    const res = await POST(minta("/api/barang", "POST", BARU));
    expect(res.status).toBe(401);
    expect((await res.json()).pesan).toBe("Harus masuk sebagai admin.");
    expect(await (await daftarGET(minta("/api/barang"))).json()).toHaveLength(
      12,
    );
  });

  it("PUT dan DELETE ditolak 401", async () => {
    expect(
      (await PUT(minta("/api/barang/12", "PUT", BARU), konteks(12))).status,
    ).toBe(401);
    expect(
      (await DELETE(minta("/api/barang/12", "DELETE"), konteks(12))).status,
    ).toBe(401);
    expect((await GET(minta("/api/barang/12"), konteks(12))).status).toBe(200);
  });

  it("GET daftar tetap terbuka", async () => {
    expect((await daftarGET(minta("/api/barang"))).status).toBe(200);
  });
});
