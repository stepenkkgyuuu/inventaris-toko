import { NextResponse } from "next/server";
import { bacaToken, NAMA_COOKIE } from "./lib/token.js";

export async function proxy(request) {
  const sesi = await bacaToken(request.cookies.get(NAMA_COOKIE)?.value);
  if (sesi) return NextResponse.next();

  const tujuan = new URL("/login", request.url);
  tujuan.searchParams.set("dari", request.nextUrl.pathname);
  return NextResponse.redirect(tujuan);
}

export const config = {
  matcher: ["/admin/:path*"],
};
