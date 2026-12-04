import Link from "next/link";

// Layout bersarang: membungkus /barang dan /barang/[id], di dalam layout utama.
export default function LayoutBarang({ children }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Inventaris
        </p>
      </div>
      {children}
    </div>
  );
}
