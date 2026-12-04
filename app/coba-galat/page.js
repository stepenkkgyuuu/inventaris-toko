"use client";

import { useState } from "react";

export default function CobaGalat() {
  const [rusak, setRusak] = useState(false);
  if (rusak) throw new Error("Galat percobaan");
  return <button onClick={() => setRusak(true)}>Lempar galat</button>;
}
