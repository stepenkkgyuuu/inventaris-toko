// lib/skema.js — skema validasi dengan Zod. Dipakai di form klien (P7) dan di server (P11, P14, P15, P16).
import { z } from "zod";

export const skemaBarang = z.object({
  kode: z
    .string()
    .trim()
    .min(1, "Kode wajib diisi.")
    .regex(/^[A-Z]{3}-\d{3}$/, "Format kode: 3 huruf besar, tanda hubung, 3 angka. Contoh ATK-004."),
  nama: z.string().trim().min(1, "Nama wajib diisi.").min(3, "Nama minimal 3 karakter."),
  kategori_id: z.coerce.number({ error: "Pilih kategori." }).int("Pilih kategori.").positive("Pilih kategori."),
  harga: z.coerce
    .number({ error: "Harga wajib diisi." })
    .int("Harga harus bilangan bulat.")
    .positive("Harga harus lebih dari 0."),
  stok: z.coerce
    .number({ error: "Stok wajib diisi." })
    .int("Stok harus bilangan bulat.")
    .min(0, "Stok tidak boleh negatif."),
  satuan: z.string().trim().min(1, "Satuan wajib diisi."),
});

export const skemaKategori = z.object({
  kode: z
    .string()
    .trim()
    .min(1, "Kode wajib diisi.")
    .regex(/^[A-Z]{3}$/, "Kode: 3 huruf besar, contoh BMB."),
  nama: z.string().trim().min(3, "Nama minimal 3 karakter.").max(50, "Nama maksimal 50 karakter."),
  keterangan: z.string().trim().max(200, "Keterangan maksimal 200 karakter."),
});

export const skemaMasuk = z.object({
  nama: z.string().trim().min(1, "Nama pengguna wajib diisi."),
  sandi: z.string().min(1, "Kata sandi wajib diisi."),
});

export const METODE_BAYAR = ["tunai", "qris"];

/**
 * Buat skema pembayaran. Bergantung pada total belanja, jadi dibuat lewat fungsi.
 * @param {number} total Total yang harus dibayar
 * @returns {import("zod").ZodType} Skema Zod untuk {pelanggan_id, metode, bayar}
 */
export function buatSkemaPembayaran(total) {
  return z
    .object({
      pelanggan_id: z.preprocess(
        (v) => (v === "" || v === undefined || v === null ? null : Number(v)),
        z
          .number({ error: "Pilih pelanggan." })
          .int("Pilih pelanggan.")
          .positive("Pilih pelanggan.")
          .nullable(),
      ),
      metode: z.enum(METODE_BAYAR, { error: "Pilih metode pembayaran." }),
      bayar: z.preprocess(
        (v) => (v === undefined || v === null ? 0 : v),
        z.coerce
          .number({ error: "Isi jumlah uang." })
          .int("Jumlah uang harus bilangan bulat.")
          .min(0, "Jumlah uang tidak boleh negatif."),
      ),
    })
    .refine((d) => d.metode !== "tunai" || d.bayar >= total, {
      message: "Uang yang dibayar kurang dari total.",
      path: ["bayar"],
    });
}

export function galatPerKolom(hasil) {
  if (hasil.success) return {};
  const galat = {};
  for (const issue of hasil.error.issues) {
    const kolom = issue.path[0];
    if (kolom && !galat[kolom]) galat[kolom] = issue.message;
  }
  return galat;
}