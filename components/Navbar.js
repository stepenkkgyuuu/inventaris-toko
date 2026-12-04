import { Suspense } from "react";
import Link from "next/link";
import { Store } from "lucide-react";
import { MENU } from "@/lib/toko";
import NavLink from "./NavLink";

const KELAS_TAUTAN = "rounded px-2 py-1 hover:text-teal-300";

function DaftarMenu({ Tautan }) {
  return (
    <ul className="flex gap-2 text-sm">
      {MENU.map((m) => (
        <li key={m.href}>
          <Tautan href={m.href}>{m.label}</Tautan>
        </li>
      ))}
    </ul>
  );
}

function TautanPolos({ href, children }) {
  return (
    <Link href={href} className={KELAS_TAUTAN}>
      {children}
    </Link>
  );
}

export default function Navbar({ namaToko }) {
  return (
    <header className="bg-slate-900 text-white">
      <nav
        className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4"
        aria-label="Menu utama"
      >
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <Store aria-hidden="true" /> {namaToko}
        </Link>
        <Suspense fallback={<DaftarMenu Tautan={TautanPolos} />}>
          <DaftarMenu Tautan={NavLink} />
        </Suspense>
      </nav>
    </header>
  );
}
