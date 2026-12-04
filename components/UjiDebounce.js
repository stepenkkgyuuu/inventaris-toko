"use client";

import { useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";

export default function UjiDebounce() {
  const [kata, setKata] = useState("");
  const tunda = useDebounce(kata, 500);

  return (
    <div>
      <input
        value={kata}
        onChange={(e) => setKata(e.target.value)}
        aria-label="Uji debounce"
        className="rounded border px-2"
      />
      <p>Langsung: {kata}</p>
      <p>Tertunda: {tunda}</p>
    </div>
  );
}
