import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/server/errors";
import { bacaSesi } from "@/lib/session";
import type { SessionPayload } from "@/server/services/auth";

type Ctx<P> = { req: NextRequest; session: SessionPayload; params: P };
type Opsi = { publik?: boolean };

export const jsonError = (code: string, message: string, status: number, details?: unknown) =>
  NextResponse.json({ error: { code, message, ...(details !== undefined ? { details } : {}) } }, { status });

/** Proteksi CSRF untuk mutasi: tolak permintaan lintas-situs (Origin / Sec-Fetch-Site). */
export function asalDiizinkan(req: NextRequest): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return true;
  if (req.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = req.headers.get("origin");
  if (!origin) return true; // klien non-browser (mis. sidecar desktop)
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    const diizinkan = (process.env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    return new URL(origin).host === host || diizinkan.includes(origin);
  } catch {
    return false;
  }
}

/** Pembungkus Route Handler: sesi, CSRF, dan bentuk error konsisten `{ error: { code, message } }`. */
export function route<P = Record<string, never>>(fn: (c: Ctx<P>) => Promise<Response | object>, opsi: Opsi = {}) {
  return async (req: NextRequest, ctx?: { params: Promise<P> }): Promise<Response> => {
    try {
      if (!asalDiizinkan(req)) return jsonError("ASAL_DITOLAK", "Permintaan ditolak (asal tidak valid).", 403);
      const session = await bacaSesi(req);
      if (!opsi.publik && !session) return jsonError("TIDAK_TERAUTENTIKASI", "Sesi berakhir. Silakan masuk kembali.", 401);
      const params = ((await ctx?.params) ?? {}) as P;
      const hasil = await fn({ req, session: session as SessionPayload, params });
      return hasil instanceof Response ? hasil : NextResponse.json(hasil);
    } catch (e) {
      if (e instanceof AppError) return jsonError(e.code, e.message, e.status, e.details);
      if (e instanceof ZodError) {
        const fields: Record<string, string> = {};
        for (const i of e.issues) fields[i.path.join(".") || "_"] ??= i.message;
        return jsonError("VALIDASI", e.issues[0]?.message ?? "Input tidak valid.", 400, { fields });
      }
      console.error("[api]", req.method, req.nextUrl.pathname, e instanceof Error ? e.message : e); // tanpa data sensitif
      return jsonError("KESALAHAN_SERVER", "Terjadi kesalahan pada server.", 500);
    }
  };
}

export const query = (req: NextRequest) => Object.fromEntries(req.nextUrl.searchParams.entries());

export const xlsxResponse = (buf: Buffer, nama: string) =>
  new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nama}"`,
      "Cache-Control": "no-store",
    },
  });
