// lib/toko.js — identitas toko dan menu, dipakai layout dan halaman.

/** Nama toko yang tampil di navbar, footer, dan judul tab. */
export const NAMA_TOKO = "Toko Maju Jaya";

/** Menu utama: urutan sama dengan tampilan di navbar. */
export const MENU = [
  { href: "/", label: "Beranda" },
  { href: "/barang", label: "Barang" },
  { href: "/kasir", label: "Kasir" },
  { href: "/tentang", label: "Tentang" },
  { href: "/admin", label: "Admin" },
];
