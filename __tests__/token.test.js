// @vitest-environment node
import { describe, it, expect, beforeAll } from "vitest";
import { SignJWT } from "jose";
import { buatToken, bacaToken } from "@/lib/token";

beforeAll(() => {
  process.env.SESSION_SECRET =
    "rahasia-khusus-test-yang-panjangnya-lebih-dari-32";
});

describe("token sesi (jose, HS256)", () => {
  it("token yang dibuat bisa dibaca kembali", async () => {
    expect(await bacaToken(await buatToken({ nama: "admin" }))).toEqual({
      nama: "admin",
    });
  });

  it("token yang diubah satu huruf ditolak", async () => {
    const token = await buatToken({ nama: "admin" });
    const palsu =
      token.slice(0, -2) + (token.at(-2) === "A" ? "B" : "A") + token.at(-1);
    expect(await bacaToken(palsu)).toBeNull();
  });

  it("token yang ditandatangani rahasia lain ditolak", async () => {
    const asing = await new SignJWT({ nama: "admin" })
      .setProtectedHeader({ alg: "HS256" })
      .sign(
        new TextEncoder().encode(
          "rahasia-penyerang-yang-juga-panjangnya-32-karakter",
        ),
      );
    expect(await bacaToken(asing)).toBeNull();
  });

  it("token kedaluwarsa ditolak", async () => {
    const lama = await new SignJWT({ nama: "admin" })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(process.env.SESSION_SECRET));
    expect(await bacaToken(lama)).toBeNull();
  });

  it.each([undefined, "", "bukan-token"])(
    "isi cookie %j ditolak",
    async (isi) => {
      expect(await bacaToken(isi)).toBeNull();
    },
  );

  it("SESSION_SECRET pendek → galat yang jelas", async () => {
    const asli = process.env.SESSION_SECRET;
    process.env.SESSION_SECRET = "pendek";
    await expect(buatToken({ nama: "admin" })).rejects.toThrow(
      "SESSION_SECRET",
    );
    process.env.SESSION_SECRET = asli;
  });
});
