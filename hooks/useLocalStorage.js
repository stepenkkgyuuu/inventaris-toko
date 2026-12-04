"use client";

import { useEffect, useState } from "react";

export function useLocalStorage(kunci, nilaiAwal) {
  const [nilai, setNilai] = useState(() => {
    try {
      const tersimpan = window.localStorage.getItem(kunci);
      return tersimpan !== null ? JSON.parse(tersimpan) : nilaiAwal;
    } catch {
      return nilaiAwal;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(kunci, JSON.stringify(nilai));
    } catch {}
  }, [kunci, nilai]);

  return [nilai, setNilai];
}
