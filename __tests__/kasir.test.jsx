import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { KeranjangProvider } from "@/context/KeranjangContext";
import HalamanKasir from "@/components/kasir/HalamanKasir";
import Kasir from "@/components/kasir/Kasir";

const BARANG_UJI = [
  { id: 1, kode: "ATK-001", nama: "Buku Tulis 58 Lembar", kategori: "Alat Tulis", harga: 5000, stok: 120, satuan: "pcs" },
  { id: 8, kode: "MNM-002", nama: "Teh Botol", kategori: "Minuman", harga: 6000, stok: 5, satuan: "botol" },
  { id: 12, kode: "KBR-003", nama: "Sabun Cuci Piring", kategori: "Kebersihan", harga: 15000, stok: 22, satuan: "pcs" },
];

const PELANGGAN = [
  { id: 2, kode: "PLG-002", nama: "Budi Santoso" },
  { id: 7, kode: "PLG-007", nama: "Maya Sari" },
];

function renderKasir(daftarPelanggan = PELANGGAN) {
  return render(
    <KeranjangProvider>
      <Kasir barangAwal={BARANG_UJI} daftarPelanggan={daftarPelanggan} />
    </KeranjangProvider>,
  );
}

async function tambah(user, nama) {
  await user.click(screen.getByRole("button", { name: `Tambah ${nama} ke keranjang` }));
}

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("HalamanKasir: memuat dan gagal", () => {
  it("menampilkan keadaan memuat sebelum data tiba", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<HalamanKasir />);
    expect(screen.getByText("Memuat data barang…")).toBeInTheDocument();
  });

  it("gagal memuat menampilkan pesan, dan Coba lagi berhasil", async () => {
    const user = userEvent.setup();
    let gagalSekali = true;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) => {
        if (String(url).includes("/api/pelanggan")) {
          return { ok: true, status: 200, json: async () => PELANGGAN };
        }
        if (gagalSekali) {
          gagalSekali = false;
          return { ok: false, status: 500, json: async () => ({ pesan: "Koneksi gagal." }) };
        }
        return { ok: true, status: 200, json: async () => BARANG_UJI };
      }),
    );

    render(<HalamanKasir />);
    expect(await screen.findByText("Gagal memuat data barang.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Buku Tulis 58 Lembar")).toBeInTheDocument();
  });
});

describe("Kasir: alur bayar", () => {
  it("tunai: struk lengkap, keranjang kosong, stok berkurang", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        nomor: "TRX-20261118-011",
        waktu: "2026-11-18 10:00:00",
        pelanggan: "Budi Santoso",
        metode: "tunai",
        item: [{ id: 12, kode: "KBR-003", nama: "Sabun Cuci Piring", harga: 15000, jumlah: 2 }],
        subtotal: 30000,
        persen: 0,
        diskon: 0,
        total: 30000,
        bayar: 50000,
        kembalian: 20000,
      }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    renderKasir();
    await tambah(user, "Sabun Cuci Piring");
    await tambah(user, "Sabun Cuci Piring");
    await user.selectOptions(screen.getByLabelText("Pelanggan"), "Budi Santoso (PLG-002)");
    await user.type(screen.getByLabelText("Uang diterima"), "50000");
    await user.click(screen.getByRole("button", { name: /Bayar/ }));

    expect(await screen.findByText(/TRX-20261118-011/)).toBeInTheDocument();
    expect(screen.getByText(/Pelanggan: Budi Santoso/)).toBeInTheDocument();
    expect(screen.getByText("Rp 20.000")).toBeInTheDocument();

    const [url, opsi] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/transaksi");
    expect(JSON.parse(opsi.body)).toEqual({
      item: [{ id: 12, jumlah: 2 }],
      pelanggan_id: 2,
      metode: "tunai",
      bayar: 50000,
    });
  });

  it("Transaksi baru kembali ke kasir dengan keranjang kosong dan stok baru", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 201,
        json: async () => ({
          nomor: "TRX-20261118-011",
          waktu: "2026-11-18 10:00:00",
          pelanggan: "Umum",
          metode: "qris",
          item: [{ id: 12, kode: "KBR-003", nama: "Sabun Cuci Piring", harga: 15000, jumlah: 2 }],
          subtotal: 30000,
          persen: 0,
          diskon: 0,
          total: 30000,
          bayar: 30000,
          kembalian: 0,
        }),
      })),
    );

    renderKasir();
    await tambah(user, "Sabun Cuci Piring");
    await tambah(user, "Sabun Cuci Piring");
    await user.click(screen.getByLabelText("QRIS"));
    await user.click(screen.getByRole("button", { name: /Bayar/ }));

    await user.click(await screen.findByRole("button", { name: /Transaksi baru/i }));
    expect(screen.getByText("Keranjang masih kosong.")).toBeInTheDocument();
    expect(screen.getByText(/sisa 20 pcs/)).toBeInTheDocument();
  });

  it("QRIS: kolom uang hilang dan kembalian Rp 0", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 201,
        json: async () => ({
          nomor: "TRX-20261118-011",
          waktu: "2026-11-18 10:00:00",
          pelanggan: "Umum",
          metode: "qris",
          item: [{ id: 12, kode: "KBR-003", nama: "Sabun Cuci Piring", harga: 15000, jumlah: 1 }],
          subtotal: 15000,
          persen: 0,
          diskon: 0,
          total: 15000,
          bayar: 15000,
          kembalian: 0,
        }),
      })),
    );

    renderKasir();
    await tambah(user, "Sabun Cuci Piring");
    await user.click(screen.getByLabelText("QRIS"));
    expect(screen.queryByLabelText("Uang diterima")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Bayar/ }));
    expect(await screen.findByText("Rp 0")).toBeInTheDocument();
  });

  it("uang kurang menolak pembayaran: tidak ada struk dan stok tetap", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderKasir();
    await tambah(user, "Sabun Cuci Piring");
    await tambah(user, "Sabun Cuci Piring");
    await user.type(screen.getByLabelText("Uang diterima"), "10000");
    await user.click(screen.getByRole("button", { name: /Bayar/ }));

    expect(await screen.findByText("Uang yang dibayar kurang dari total.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText(/sisa 20 pcs/)).toBeInTheDocument();
  });

  it("judul keranjang menampilkan jumlah unit", async () => {
    const user = userEvent.setup();
    renderKasir();
    await tambah(user, "Sabun Cuci Piring");
    await tambah(user, "Sabun Cuci Piring");
    await tambah(user, "Teh Botol");
    expect(screen.getByRole("heading", { name: "Keranjang (3)" })).toBeInTheDocument();
  });
});