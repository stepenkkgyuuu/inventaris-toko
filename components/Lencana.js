const WARNA = {
  merah: "bg-red-100 text-red-800",
  kuning: "bg-amber-100 text-amber-800",
  hijau: "bg-emerald-100 text-emerald-800",
  abu: "bg-slate-100 text-slate-700",
};

export default function Lencana({ warna = "abu", children }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${WARNA[warna] ?? WARNA.abu}`}
    >
      {children}
    </span>
  );
}
