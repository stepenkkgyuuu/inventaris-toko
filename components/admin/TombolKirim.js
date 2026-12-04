"use client";

import { useFormStatus } from "react-dom";
import Tombol from "../Tombol";

export default function TombolKirim({
  children,
  teksProses = "Menyimpan…",
  varian = "utama",
}) {
  const { pending } = useFormStatus();
  return (
    <Tombol
      type="submit"
      varian={varian}
      disabled={pending}
      aria-disabled={pending}
    >
      {pending ? teksProses : children}
    </Tombol>
  );
}
