import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Navbar from "@/components/Navbar";

// usePathname hanya ada di dalam Next.js. Di test, kita ganti dengan nilai tetap.
const lokasi = vi.hoisted(() => ({ path: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => lokasi.path }));

describe("Navbar + NavLink: menu aktif", () => {
  it.each([
    ["/", "Beranda"],
    ["/barang", "Barang"],
    ["/barang/12", "Barang"],
    ["/kasir", "Kasir"],
  ])("di %s menu aktif adalah %s", (path, menu) => {
    lokasi.path = path;
    render(<Navbar namaToko="Toko Maju Jaya" />);
    expect(screen.getByRole("link", { current: "page" })).toHaveTextContent(
      menu,
    );
  });

  it("halaman yang tidak ada di menu tidak mengaktifkan apa pun", () => {
    lokasi.path = "/kasirr";
    render(<Navbar namaToko="Toko Maju Jaya" />);
    expect(
      screen.queryByRole("link", { current: "page" }),
    ).not.toBeInTheDocument();
  });
});
