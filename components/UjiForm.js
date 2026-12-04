"use client";

import FormPembayaran from "@/components/kasir/FormPembayaran";

export default function UjiForm() {
  return (
    <FormPembayaran
      total={58500}
      nonaktif={false}
      onBayar={(d) => console.log("bayar", d)}
    />
  );
}
