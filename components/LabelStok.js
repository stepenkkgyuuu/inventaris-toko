import Lencana from "./Lencana";
import { statusStok } from "@/lib/barang";

const WARNA_STATUS = {
  habis: "merah",
  menipis: "kuning",
  tersedia: "hijau",
};

export default function LabelStok({ stok }) {
  const status = statusStok(stok);
  return (
    <Lencana warna={WARNA_STATUS[status]}>
      {status === "habis"
        ? "Stok habis"
        : status === "menipis"
          ? `Menipis: ${stok}`
          : `Stok ${stok}`}
    </Lencana>
  );
}
