import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Server Action diganti fungsi palsu: selalu menolak kode dan mengembalikan isian
vi.mock("@/app/admin/aksi", () => ({
  simpanBarang: vi.fn(async (keadaan, formData) => ({
    pesan: "Periksa kembali isian yang ditandai.",
    galat: { kode: "Kode sudah dipakai barang lain." },
    isian: Object.fromEntries(formData),
  })),
}));

import FormBarangAdmin from "@/components/admin/FormBarangAdmin";
import { simpanBarang } from "@/app/admin/aksi";

// Sejak P15 pilihan kategori datang dari database lewat props
const KATEGORI = [
  { id: 1, nama: "Alat Tulis" },
  { id: 3, nama: "Minuman" },
  { id: 4, nama: "Kebersihan" },
];

describe("FormBarangAdmin (useActionState)", () => {
  it("mengirim FormData ke Server Action dan menampilkan galat per kolom", async () => {
    const user = userEvent.setup();
    render(<FormBarangAdmin daftarKategori={KATEGORI} />);

    await user.type(screen.getByLabelText("Kode"), "ATK-001");
    await user.type(screen.getByLabelText("Nama barang"), "Penggaris 30 cm");
    await user.selectOptions(screen.getByLabelText("Kategori"), "Alat Tulis");
    await user.click(screen.getByRole("button", { name: "Tambah barang" }));

    expect(await screen.findByText("Kode sudah dipakai barang lain.")).toBeInTheDocument();
    expect(screen.getByLabelText("Kode")).toHaveAttribute("aria-invalid", "true");

    const formData = simpanBarang.mock.calls[0][1];
    expect(formData.get("nama")).toBe("Penggaris 30 cm");
    expect(formData.get("kategori_id")).toBe("1"); // yang dikirim id, yang terlihat nama
  });

  it("regresi: kategori tetap terpilih setelah server menolak", async () => {
    const user = userEvent.setup();
    render(<FormBarangAdmin daftarKategori={KATEGORI} />);

    await user.selectOptions(screen.getByLabelText("Kategori"), "Minuman");
    await user.click(screen.getByRole("button", { name: "Tambah barang" }));

    await screen.findByText("Kode sudah dipakai barang lain.");
    expect(screen.getByLabelText("Kategori")).toHaveValue("3"); // Minuman
    expect(screen.getByLabelText("Satuan")).toHaveValue("pcs");
  });

  it("mode edit mengirim id barang", async () => {
    const user = userEvent.setup();
    const barang = {
      id: 12,
      kode: "KBR-003",
      nama: "Sabun Cuci Piring",
      kategori_id: 4,
      kategori: "Kebersihan",
      harga: 15000,
      stok: 22,
      satuan: "botol",
    };

    render(<FormBarangAdmin barang={barang} daftarKategori={KATEGORI} />);
    expect(screen.getByLabelText("Harga (Rp)")).toHaveValue(15000);
    expect(screen.getByLabelText("Kategori")).toHaveValue("4");

    await user.click(screen.getByRole("button", { name: "Simpan perubahan" }));
    expect(simpanBarang.mock.calls.at(-1)[1].get("id")).toBe("12");
  });
});