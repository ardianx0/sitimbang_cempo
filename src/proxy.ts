import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

// Next.js 16: "middleware" kini bernama "proxy". Hanya pemeriksaan optimistis;
// otorisasi sebenarnya tetap diperiksa di setiap Route Handler (lib/api-handler.ts).
const PUBLIK = ["/", "/robots.txt", "/sitemap.xml", "/analitik", "/login", "/api/auth/login"]; // "/" = landing page publik

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIK.includes(pathname) || /^\/publikasi(?:\/\d+)?$/.test(pathname) || /^\/aset\/cempo-(diagram|kajian)\.pdf$/.test(pathname)) {
    // Sudah login → tidak perlu melihat halaman login
    if (pathname === "/login" && (await sesiValid(request))) return NextResponse.redirect(new URL("/dashboard", request.url));
    return NextResponse.next();
  }
  if (await sesiValid(request)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: { code: "TIDAK_TERAUTENTIKASI", message: "Sesi berakhir. Silakan masuk kembali." } }, { status: 401 });
  }
  const baruMasuk = pathname === "/dashboard" && request.nextUrl.searchParams.get("masuk") === "1";
  const res = NextResponse.redirect(new URL(baruMasuk ? "/login?galat=sesi" : "/login", request.url));
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}

async function sesiValid(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET ?? ""));
    return true;
  } catch {
    return false;
  }
}

export const config = {
  // Lewati aset statis (berekstensi) dan internal Next.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|woff2?)$).*)"],
};
