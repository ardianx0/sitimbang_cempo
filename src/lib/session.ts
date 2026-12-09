import type { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { verifikasiToken, type SessionPayload } from "@/server/services/auth";

/** Pembungkus khusus Next untuk cookie sesi (service auth tetap murni TS). */
export async function bacaSesi(req: NextRequest): Promise<SessionPayload | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return token ? verifikasiToken(token) : null;
}

export function pasangCookieSesi(res: NextResponse, token: string, ingat: boolean, maxAge: number) {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(ingat ? { maxAge } : {}),
  });
}

export function hapusCookieSesi(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
}
