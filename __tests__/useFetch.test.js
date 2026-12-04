import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useFetch } from "@/hooks/useFetch";

/** Tiruan respons fetch. */
const respons = (isi, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  json: () => Promise.resolve(isi),
});

afterEach(() => vi.unstubAllGlobals());

describe("useFetch", () => {
  it("awalnya memuat, lalu mengembalikan data saat berhasil", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respons([{ id: 1 }])));
    const { result } = renderHook(() => useFetch("/data/barang.json"));

    expect(result.current).toMatchObject({
      data: null,
      memuat: true,
      galat: null,
    });
    await waitFor(() => expect(result.current.memuat).toBe(false));
    expect(result.current).toMatchObject({ data: [{ id: 1 }], galat: null });
    expect(fetch).toHaveBeenCalledWith(
      "/data/barang.json",
      expect.objectContaining({ signal: expect.anything() }),
    );
  });

  it("status bukan 2xx menghasilkan galat 'Server menjawab 404'", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(respons(null, { ok: false, status: 404 })),
    );
    const { result } = renderHook(() => useFetch("/data/tidak-ada.json"));

    await waitFor(() => expect(result.current.memuat).toBe(false));
    expect(result.current).toMatchObject({
      data: null,
      galat: "Server menjawab 404",
    });
  });

  it("jaringan putus menghasilkan pesan galat dari fetch", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Failed to fetch")),
    );
    const { result } = renderHook(() => useFetch("/data/barang.json"));

    await waitFor(() => expect(result.current.galat).toBe("Failed to fetch"));
    expect(result.current.data).toBeNull();
  });

  it("muatUlang mengambil data lagi setelah gagal", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(respons(null, { ok: false, status: 500 }))
        .mockResolvedValueOnce(respons(["ok"])),
    );
    const { result } = renderHook(() => useFetch("/data/barang.json"));

    await waitFor(() =>
      expect(result.current.galat).toBe("Server menjawab 500"),
    );
    act(() => result.current.muatUlang());
    expect(result.current.memuat).toBe(true);

    await waitFor(() => expect(result.current.memuat).toBe(false));
    expect(result.current).toMatchObject({ data: ["ok"], galat: null });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("membatalkan permintaan saat komponen dilepas", async () => {
    let sinyal;
    vi.stubGlobal(
      "fetch",
      vi.fn((_url, opsi) => {
        sinyal = opsi.signal;
        return new Promise(() => {}); // tidak pernah selesai
      }),
    );
    const { unmount } = renderHook(() => useFetch("/data/barang.json"));
    expect(sinyal.aborted).toBe(false);
    unmount();
    expect(sinyal.aborted).toBe(true);
  });
});
