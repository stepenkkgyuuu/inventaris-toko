import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HalamanKasir from "@/components/kasir/HalamanKasir";
import { daftarBarang } from "@/lib/data-barang";

const respons = (isi, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  json: () => Promise.resolve(isi),
});

let stokUji;

beforeEach(() => {
  stokUji = daftarBarang.map((b) => ({ ...b }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, init = {}) => {
      const method = (init.method ?? "GET").toUpperCase();
      if (method === "GET") {
        return respons(stokUji.map((b) => ({ ...b })));
      }
      if (method === "POST" && String(url).includes("/api/transaksi")) {
        const body = JSON.parse(init.body ?? "{}");
        const items = Array.isArray(body.item) ? body.item : [];
        let subtotal = 0;

        for (const reqItem of items) {
          const brg = stokUji.find((b) => b.id === Number(reqItem.id));
          if (brg) {
            subtotal += brg.harga * reqItem.jumlah;
          }
        }

        const total = subtotal;
        const metode = body.metode ?? "tunai";
        const bayarAngka = metode === "qris" ? total : Number(body.bayar ?? 0);

        if (metode === "tunai" && bayarAngka < total) {
          return respons(
            { pesan: "Uang yang dibayar kurang dari total." },
            { ok: false, status: 400 },
          );
        }

        const itemStruk = items.map((reqItem) => {
          const brg = stokUji.find((b) => b.id === Number(reqItem.id));
          if (brg) {
            brg.stok -= reqItem.jumlah;
          }
          return {
            id: brg?.id ?? reqItem.id,
            nama: brg?.nama ?? "Barang",
            harga: brg?.harga ?? 0,
            jumlah: reqItem.jumlah,
          };
        });

        return respons(
          {
            nomor: "TRX-001",
            waktu: "01/12/2026 11:00",
            pelanggan: body.pelanggan?.trim() ? body.pelanggan.trim() : "Umum",
            metode,
            item: itemStruk,
            subtotal,
            persen: 0,
            diskon: 0,
            total,
            bayar: bayarAngka,
            kembalian: Math.max(0, bayarAngka - total),
          },
          { ok: true, status: 201 },
        );
      }
      return respons(stokUji);
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

/** Tampilkan halaman kasir lengkap dan tunggu data barang selesai dimuat. */
async function tampil() {
  render(<HalamanKasir />);
  await screen.findByRole("heading", { name: "Pilih barang" });
}

const tambah = (user, nama) =>
  user.click(
    screen.getByRole("button", { name: `Tambah ${nama} ke keranjang` }),
  );

describe("HalamanKasir: memuat dan gagal", () => {
  it("menampilkan keadaan memuat sebelum data tiba", () => {
    render(<HalamanKasir />);
    expect(screen.getByText("Memuat data barang…")).toBeInTheDocument();
  });

  it("gagal memuat menampilkan pesan, dan Coba lagi berhasil", async () => {
    const user = userEvent.setup();
    fetch.mockReset();
    fetch
      .mockResolvedValueOnce(respons(null, { ok: false, status: 500 }))
      .mockResolvedValueOnce(respons(daftarBarang));
    render(<HalamanKasir />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Server menjawab 500",
    );
    await user.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(
      await screen.findByRole("heading", { name: "Pilih barang" }),
    ).toBeInTheDocument();
  });
});

describe("Kasir: alur bayar", () => {
  it("tunai: struk lengkap, keranjang kosong, stok berkurang", async () => {
    const user = userEvent.setup();
    await tampil();
    await tambah(user, "Sabun Cuci Piring");
    await tambah(user, "Sabun Cuci Piring");
    await user.type(screen.getByLabelText("Nama pelanggan (opsional)"), "Budi");
    await user.type(screen.getByLabelText("Uang diterima"), "50000");
    await user.click(screen.getByRole("button", { name: /Bayar/ }));

    const struk = await screen.findByRole("status");
    expect(struk).toHaveTextContent("Transaksi berhasil");
    expect(struk).toHaveTextContent("Pelanggan: Budi");
    expect(
      within(struk).getByText("Sabun Cuci Piring × 2"),
    ).toBeInTheDocument();
    expect(struk).toHaveTextContent("Total");
    expect(struk).toHaveTextContent("Bayar (TUNAI)");
    expect(struk).toHaveTextContent("Rp 20.000");
    expect(stokUji.find((b) => b.id === 12).stok).toBe(20);
  });

  it("Transaksi baru kembali ke kasir dengan keranjang kosong dan stok baru", async () => {
    const user = userEvent.setup();
    await tampil();
    await tambah(user, "Sabun Cuci Piring");
    await user.type(screen.getByLabelText("Uang diterima"), "15000");
    await user.click(screen.getByRole("button", { name: /Bayar/ }));
    await user.click(
      await screen.findByRole("button", { name: "Transaksi baru" }),
    );

    expect(screen.getByText("Keranjang masih kosong.")).toBeInTheDocument();
    expect(screen.getByText(/sisa 21 botol/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Bayar/ })).toBeDisabled();
  });

  it("QRIS: kolom uang hilang dan kembalian Rp 0", async () => {
    const user = userEvent.setup();
    await tampil();
    await tambah(user, "Teh Botol");
    await user.click(screen.getByLabelText("QRIS"));
    await user.click(screen.getByRole("button", { name: /Bayar/ }));

    const struk = await screen.findByRole("status");
    expect(struk).toHaveTextContent("Bayar (QRIS)");
    expect(struk).toHaveTextContent("Pelanggan: Umum");
    expect(within(struk).getByText("Kembalian").nextSibling).toHaveTextContent(
      "Rp 0",
    );
  });

  it("uang kurang menolak pembayaran: tidak ada struk dan stok tetap", async () => {
    const user = userEvent.setup();
    await tampil();
    await tambah(user, "Sabun Cuci Piring");
    await user.type(screen.getByLabelText("Uang diterima"), "10000");
    await user.click(screen.getByRole("button", { name: /Bayar/ }));

    expect(
      await screen.findByText("Uang yang dibayar kurang dari total."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(stokUji.find((b) => b.id === 12).stok).toBe(22);
  });

  it("judul keranjang menampilkan jumlah unit", async () => {
    const user = userEvent.setup();
    await tampil();
    await tambah(user, "Sabun Cuci Piring");
    await tambah(user, "Teh Botol");
    expect(
      screen.getByRole("heading", { name: "Keranjang (2)" }),
    ).toBeInTheDocument();
  });
});
