import { NextResponse } from "next/server";
import { route } from "@/lib/api-handler";
import { loginSchema } from "@/server/validators";
import { login } from "@/server/services/auth";
import { pasangCookieSesi } from "@/lib/session";

export const POST = route(
  async ({ req }) => {
    const body = loginSchema.parse(await req.json().catch(() => ({})));
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "lokal";
    const { token, maxAge, payload } = await login(body.username, body.password, ip, body.ingat);
    const res = NextResponse.json({ ok: true, user: { nama: payload.nama, username: payload.username } });
    pasangCookieSesi(res, token, body.ingat, maxAge);
    return res;
  },
  { publik: true }
);
