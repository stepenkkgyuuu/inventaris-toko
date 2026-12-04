import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { ambilSesi } from "@/lib/sesi";
import { keluar } from "./aksi";
import TombolKirim from "@/components/admin/TombolKirim";

export const metadata = { title: { template: "%s · Admin", default: "Admin" } };

export default function LayoutAdmin({ children }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Memeriksa sesi…</p>}>
      <PenjagaAdmin>{children}</PenjagaAdmin>
    </Suspense>
  );
}

async function PenjagaAdmin({ children }) {
  const sesi = await ambilSesi();
  if (!sesi) redirect("/login");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-teal-50 px-4 py-3">
        <p className="flex items-center gap-2 text-sm text-teal-900">
          <ShieldCheck size={18} aria-hidden="true" /> Masuk sebagai{" "}
          <strong>{sesi.nama}</strong>
        </p>
        <form action={keluar}>
          <TombolKirim varian="garis" teksProses="Keluar…">
            Keluar
          </TombolKirim>
        </form>
      </div>
      {children}
    </div>
  );
}
