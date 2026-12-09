import { NextResponse } from "next/server";
import { route } from "@/lib/api-handler";
import { hapusCookieSesi } from "@/lib/session";

export const POST = route(async () => {
  const res = NextResponse.json({ ok: true });
  hapusCookieSesi(res);
  return res;
});
