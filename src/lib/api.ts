"use client";
/**
 * Klien API. UI hanya berbicara ke /api/* lewat base URL yang dapat dikonfigurasi
 * (NEXT_PUBLIC_API_BASE_URL) — bukan Server Action — agar aplikasi desktop nanti
 * dapat memakai API yang sama. Jangan mengandalkan window.location.origin.
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number, public details?: { fields?: Record<string, string>; field?: string; peringatan?: string }) {
    super(message);
  }
}

export async function apiFetch<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(API_BASE_URL + path, {
    credentials: "include",
    ...rest,
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (res.status === 401 && !path.startsWith("/api/auth/login")) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- reload penuh agar state klien bersih
    window.location.href = "/login";
    throw new ApiError("TIDAK_TERAUTENTIKASI", "Sesi berakhir.", 401);
  }
  const ct = res.headers.get("content-type") ?? "";
  const body = ct.includes("application/json") ? await res.json() : null;
  if (!res.ok) {
    const e = body?.error;
    throw new ApiError(e?.code ?? "KESALAHAN", e?.message ?? "Terjadi kesalahan. Coba lagi.", res.status, e?.details);
  }
  return body as T;
}

export function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "" && v !== false) u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : "";
}

/** Unduh berkas (xlsx) dari endpoint export. */
export function urlUnduh(path: string): string {
  return API_BASE_URL + path;
}
