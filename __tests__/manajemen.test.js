import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ManajemenBarang from "@/components/ManajemenBarang";
import { daftarBarang } from "@/lib/data-barang";
import { NAMA_TOKO } from "@/lib/toko";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(""),
}));

const respons = (isi, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  json: () => Promise.resolve(isi),
});

let dataUji;
let nextId;

beforeEach(() => {
  dataUji = daftarBarang.map((b) => ({ ...b }));
  nextId = Math.max(...dataUji.map((b) => b.id), 0) + 1;

  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, init = {}) => {
      const method = (init.method ?? "GET").toUpperCase();
      const target = String(url);

      if (method === "GET") {
        return respons(dataUji.map((b) => ({ ...b })));
      }

      if (method === "POST") {
        const body = JSON.parse(init.body ?? "{}");
        if (dataUji.some((b) => b.kode === body.kode)) {
          return respons(
            {
              pesan: `Kode ${body.kode} sudah dipakai barang lain.`,
              galat: { kode: "Kode sudah dipakai barang lain." },
            },
            { ok: false, status: 409 },
          );
        }
        const itemBaru = {
          id: nextId++,
          kode: body.kode,
          nama: body.nama,
          kategori: body.kategori,
          harga: Number(body.harga),
          stok: Number(body.stok),
          satuan: body.satuan ?? "pcs",
        };
        dataUji.push(itemBaru);
        return respons(itemBaru, { ok: true, status: 201 });
      }

      if (method === "PUT") {
        const id = Number(target.split("/").pop());
        const body = JSON.parse(init.body ?? "{}");
        if (dataUji.some((b) => b.id !== id && b.kode === body.kode)) {
          return respons(
            {
              pesan: `Kode ${body.kode} sudah dipakai barang lain.`,
              galat: { kode: "Kode sudah dipakai barang lain." },
            },
            { ok: false, status: 409 },
          );
        }
        dataUji = dataUji.map((b) =>
          b.id === id
            ? {
                ...b,
                ...body,
                harga: Number(body.harga ?? b.harga),
                stok: Number(body.stok ?? b.stok),
              }
            : b,
        );
        const diperbarui = dataUji.find((b) => b.id === id);
        return respons(diperbarui);
      }

      if (method === "DELETE") {
        const id = Number(target.split("/").pop());
        dataUji = dataUji.filter((b) => b.id !== id);
        return { ok: true, status: 204, json: async () => null };
      }

      return respons(dataUji);
    }),
  );
});

afterEach(() => {
  replace.mockClear();
  vi.unstubAllGlobals();
});

const tampil = () => render(<ManajemenBarang barangAwal={daftarBarang} />);

/** Ada dua kolom berlabel "Kategori": [0] = form tambah barang, [1] = filter daftar. */
const pilihanKategori = (urutan) =>
  screen.getAllByLabelText("Kategori")[urutan];

describe("ManajemenBarang: tambah barang lewat form", () => {
  it("menambah barang, huruf kode otomatis besar, jumlah jadi 13", async () => {
    const user = userEvent.setup();
    tampil();
    expect(screen.getByText("12 barang")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Kode"), "atk-004");
    expect(screen.getByLabelText("Kode")).toHaveValue("ATK-004");
    await user.type(screen.getByLabelText("Nama barang"), "Penggaris");
    await user.selectOptions(pilihanKategori(0), "Alat Tulis");
    await user.type(screen.getByLabelText("Harga (Rp)"), "7000");
    await user.type(screen.getByLabelText("Stok"), "10");
    await user.click(screen.getByRole("button", { name: "Tambah barang" }));

    expect(
      await screen.findByText("Penggaris berhasil ditambahkan."),
    ).toBeInTheDocument();
    expect(screen.getByText("13 barang")).toBeInTheDocument();
    expect(dataUji).toHaveLength(13);
  });

  it("form kosong menampilkan galat dan tidak menambah barang", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "Tambah barang" }));
    expect(await screen.findByText("Kode wajib diisi.")).toBeInTheDocument();
    expect(screen.getByText("Pilih kategori.")).toBeInTheDocument();
    expect(screen.getByText("12 barang")).toBeInTheDocument();
  });

  it("kode yang sudah dipakai ditolak", async () => {
    const user = userEvent.setup();
    tampil();
    await user.type(screen.getByLabelText("Kode"), "ATK-001");
    await user.type(screen.getByLabelText("Nama barang"), "Penggaris");
    await user.selectOptions(pilihanKategori(0), "Alat Tulis");
    await user.type(screen.getByLabelText("Harga (Rp)"), "7000");
    await user.type(screen.getByLabelText("Stok"), "10");
    await user.click(screen.getByRole("button", { name: "Tambah barang" }));
    expect(
      await screen.findByText("Kode sudah dipakai barang lain."),
    ).toBeInTheDocument();
    expect(screen.getByText("12 barang")).toBeInTheDocument();
  });
});

describe("ManajemenBarang: cari, filter, dan pindah halaman", () => {
  it('mencari "sabun" setelah jeda debounce menyisakan 2 barang', async () => {
    const user = userEvent.setup();
    tampil();
    await user.type(
      screen.getByRole("searchbox", { name: "Cari nama atau kode" }),
      "sabun",
    );
    expect(
      await screen.findByText("2 dari 12 barang cocok"),
    ).toBeInTheDocument();
    expect(screen.getByText("Sabun Cuci Piring")).toBeInTheDocument();
    expect(screen.getByText("Sabun Mandi")).toBeInTheDocument();
    expect(screen.queryByText("Air Mineral 600 ml")).not.toBeInTheDocument();
  });

  it("kata yang tidak cocok menampilkan pesan tabel kosong", async () => {
    const user = userEvent.setup();
    tampil();
    await user.type(
      screen.getByRole("searchbox", { name: "Cari nama atau kode" }),
      "zzz",
    );
    expect(
      await screen.findByText("Tidak ada barang yang cocok dengan pencarian."),
    ).toBeInTheDocument();
  });

  it("pindah ke halaman 2 menampilkan 5 barang berikutnya", async () => {
    const user = userEvent.setup();
    tampil();
    expect(screen.getByText("Air Mineral 600 ml")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "2" }));
    expect(screen.getByText("Pasta Gigi")).toBeInTheDocument();
    expect(screen.queryByText("Air Mineral 600 ml")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("mengubah filter kategori mengembalikan ke halaman 1", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "3" }));
    await user.selectOptions(pilihanKategori(1), "Minuman");
    expect(screen.getByText("3 dari 12 barang cocok")).toBeInTheDocument();
    expect(screen.getByText("Teh Botol")).toBeInTheDocument();
  });

  it("mengganti urutan menjadi harga termahal", async () => {
    const user = userEvent.setup();
    tampil();
    await user.selectOptions(screen.getByLabelText("Urutkan"), "harga-turun");
    const baris = screen.getAllByRole("row");
    expect(baris[1]).toHaveTextContent("Sabun Cuci Piring");
  });
});

describe("ManajemenBarang: ubah stok, edit, dan hapus", () => {
  it("tombol + menambah stok barang", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(
      screen.getByRole("button", { name: "Tambah stok Kopi Sachet" }),
    );
    expect(screen.getByText("Stok 91")).toBeInTheDocument();
  });

  it("tombol kurang menurunkan stok", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(
      screen.getByRole("button", { name: "Kurangi stok Kopi Sachet" }),
    );
    expect(screen.getByText("Stok 89")).toBeInTheDocument();
  });

  it("edit mengisi form dan menyimpan perubahan", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "Edit Kopi Sachet" }));
    expect(
      screen.getByRole("heading", { name: "Edit Kopi Sachet" }),
    ).toBeInTheDocument();
    const stok = screen.getByLabelText("Stok");
    await user.clear(stok);
    await user.type(stok, "40");
    await user.click(screen.getByRole("button", { name: "Simpan perubahan" }));
    expect(
      await screen.findByText("Kopi Sachet berhasil diperbarui."),
    ).toBeInTheDocument();
    expect(screen.getByText("Stok 40")).toBeInTheDocument();
  });

  it("tombol Batal menutup mode edit", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "Edit Kopi Sachet" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(
      screen.getByRole("heading", { name: "Tambah barang" }),
    ).toBeInTheDocument();
  });

  it("hapus meminta konfirmasi, lalu menghapus barang", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "Hapus Kopi Sachet" }));
    expect(
      screen.getByText("Kopi Sachet (MNM-003) akan dihapus dari daftar."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ya, hapus" }));
    expect(screen.getByText("Kopi Sachet dihapus.")).toBeInTheDocument();
    expect(screen.getByText("11 barang")).toBeInTheDocument();
  });

  it("hapus lalu Batal tidak mengubah apa pun", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "Hapus Kopi Sachet" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByText("12 barang")).toBeInTheDocument();
  });

  it("judul tab mengikuti jumlah barang", async () => {
    tampil();
    expect(document.title).toBe(`Barang (12) · ${NAMA_TOKO}`);
  });
});
