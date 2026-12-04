/**
 * Kirim permintaan ke API dan kembalikan hasil yang seragam (tidak pernah melempar).
 * @param {string} url Alamat API, misalnya "/api/barang"
 * @param {"GET"|"POST"|"PUT"|"DELETE"} [method="GET"] Metode HTTP
 * @param {object} [body] Data yang dikirim sebagai JSON
 * @returns {Promise<{ok:boolean, status:number, data:any}>} status 0 berarti server tidak terjangkau
 */
export async function panggilApi(url, method = "GET", body) {
  try {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { pesan: "Tidak dapat terhubung ke server." } };
  }
}