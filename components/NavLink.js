"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Tautan menu yang tahu dirinya aktif. Perlu "use client" karena usePathname
 * membaca URL di browser. Komponen lain di Navbar tetap Server Component.
 */
export default function NavLink({ href, children }) {
  const pathname = usePathname();
  // "/barang" aktif di /barang dan /barang/12, tetapi "/kasir" TIDAK aktif di /kasirr
  const aktif =
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <Link
      href={href}
      aria-current={aktif ? "page" : undefined}
      className={`rounded px-2 py-1 ${aktif ? "bg-teal-700 text-white" : "hover:text-teal-300"}`}
    >
      {children}
    </Link>
  );
}
