import { it, expect } from "vitest";
import { persenDiskon } from "@/lib/keranjang";
it("Vitest sudah berjalan", () => {
  expect(persenDiskon(50000)).toBe(5);
});
