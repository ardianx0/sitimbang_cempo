import { NextResponse, type NextRequest } from "next/server";
import { route } from "@/lib/api-handler";
import { loginSchema } from "@/server/validators";
import { login } from "@/server/services/auth";
import { pasangCookieSesi } from "@/lib/session";

function isForm(req: NextRequest) {
  return req.headers.get("content-type")?.split(";")[0] === "application/x-www-form-urlencoded";
}

async function bacaInput(req: NextRequest) {
  if (!isForm(req)) return req.json().catch(() => ({}));
  const form = await req.formData();
  return { username: form.get("username"), password: form.get("password"), ingat: form.has("ingat") };
}

const prosesLogin = route(
  async ({ req }) => {
    const body = loginSchema.parse(await bacaInput(req));
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "lokal";
    const { token, maxAge, payload } = await login(body.username, body.password, ip, body.ingat);
    const res = NextResponse.json({ ok: true, user: { nama: payload.nama, username: payload.username } });
    pasangCookieSesi(res, token, body.ingat, maxAge);
    return res;
  },
  { publik: true }
);

// Formulir HTML tetap bekerja sebelum React siap. Klien API tetap mendapat JSON.
export async function POST(req: NextRequest) {
  const res = await prosesLogin(req, { params: Promise.resolve({}) });
  if (!isForm(req)) return res;
  const lokasi = res.ok ? "/dashboard?masuk=1" : `/login?galat=${res.status}`;
  const headers = new Headers({ Location: lokasi, "Cache-Control": "no-store" });
  const cookie = res.headers.get("set-cookie");
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
