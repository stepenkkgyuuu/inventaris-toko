import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  // Komponen proyek ini berekstensi .js tetapi berisi JSX: minta Vite membacanya sebagai JSX
  oxc: { lang: "jsx", include: /\.(js|jsx)$/, exclude: /node_modules/ },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)), // sama dengan jsconfig.json
      // "server-only" melempar galat di luar Next.js; di test diganti modul kosong bawaan paketnya
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.js"],
    // Beberapa berkas test membuat ulang database test yang SAMA: jalankan berkas satu per satu
    fileParallelism: false,
    coverage: { provider: "v8", include: ["lib/**", "components/**", "context/**", "hooks/**"] },
  },
});