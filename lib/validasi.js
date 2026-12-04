// lib/validasi.js — validasi data barang. Mengembalikan objek galat; kosong berarti valid.

/**
 * Periksa data barang dari form dan kembalikan galat per kolom.
 * @param {{kode:string,nama:string,kategori:string,harga:string|number,stok:string|number,satuan:string}} data Isian form
 * @param {Array} daftar Daftar barang yang sudah ada (untuk cek kode ganda)
 * @param {number|null} idSedangDiedit Id barang yang sedang diedit (boleh memakai kodenya sendiri)
 * @returns {Record<string, string>} Objek { namaKolom: pesan }; kosong berarti valid
 */
export function validasiBarang(data, daftar = [], idSedangDiedit = null) {
  const galat = {};
  const kode = String(data.kode ?? "").trim();
  const nama = String(data.nama ?? "").trim();

  if (!kode) galat.kode = "Kode wajib diisi.";
  else if (!/^[A-Z]{3}-\d{3}$/.test(kode))
    galat.kode =
      "Format kode: 3 huruf besar, tanda hubung, 3 angka. Contoh ATK-004.";
  else if (daftar.some((b) => b.kode === kode && b.id !== idSedangDiedit))
    galat.kode = "Kode sudah dipakai barang lain.";

  if (!nama) galat.nama = "Nama wajib diisi.";
  else if (nama.length < 3) galat.nama = "Nama minimal 3 karakter.";

  if (!data.kategori) galat.kategori = "Pilih kategori.";

  const harga = Number(data.harga);
  if (data.harga === "" || data.harga === null || data.harga === undefined)
    galat.harga = "Harga wajib diisi.";
  else if (!Number.isInteger(harga) || harga <= 0)
    galat.harga = "Harga harus bilangan bulat lebih dari 0.";

  const stok = Number(data.stok);
  if (data.stok === "" || data.stok === null || data.stok === undefined)
    galat.stok = "Stok wajib diisi.";
  else if (!Number.isInteger(stok) || stok < 0)
    galat.stok = "Stok harus bilangan bulat 0 atau lebih.";

  if (!String(data.satuan ?? "").trim()) galat.satuan = "Satuan wajib diisi.";

  return galat;
}

/**
 * Cek apakah hasil validasi berisi galat.
 * @param {Record<string, string>} galat Objek galat dari validasiBarang
 * @returns {boolean} true bila ada minimal satu galat
 */
export const adaGalat = (galat) => Object.keys(galat).length > 0;